"""JobPilot AI local same-origin API and static product UI."""
from collections import deque
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
from datetime import UTC, datetime
import hashlib
import hmac
import json
import logging
import os
import threading
import time

from fastapi import Depends, FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from starlette.exceptions import HTTPException
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import intake, model_ledger, public_demo, tasks, workspace
from adapters.openai_compatible import OpenAICompatible
from adapters.release_mock import ReleaseMockProvider
from core.salary import parse_salary
from .config import PUBLIC_MOCK_DB, PUBLIC_MOCK_ROOT, STATIC, Settings, build_id, public_volume_mounted
from .contracts import (
    CommitInput, DraftInput, DraftSave, FactInput, Id, PostingResult, PreviewInput,
    ProfileInput, StateInput, TaskInput, TaskResult, TutorialReset, View,
)
from .db import Database, Problem, digest, dump
from .policy import LEGACY_SPEC, POLICY_HASH, SPEC
from .secret_guard import SecretRedactingFilter

API = '/api/v1'
COOKIE = os.environ.get('JOBPILOT_SESSION_COOKIE', 'jobpilot_stage061_local')
BODY_LIMIT = 768 * 1024
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")


def content_security_policy(frame_ancestor=None):
    """Exact frame-ancestor allowlist; only public-mock may set one (validated in config)."""
    ancestors = frame_ancestor if frame_ancestor else "'none'"
    return ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; connect-src 'self'; base-uri 'none'; "
            f"frame-ancestors {ancestors}; form-action 'self'")
LOG = logging.getLogger('jobpilot')
PUBLIC_MOCK_API_LIMIT = 480
PUBLIC_MOCK_WRITE_LIMIT = 180
PUBLIC_MOCK_WINDOW_SECONDS = 60.0
PUBLIC_MOCK_MAX_ACTIVE_TASKS = 16


class _PublicMockLimiter:
    def __init__(self):
        self._lock = threading.Lock()
        self._all = deque()
        self._writes = deque()

    def allow(self, is_write):
        now = time.monotonic()
        cutoff = now - PUBLIC_MOCK_WINDOW_SECONDS
        with self._lock:
            while self._all and self._all[0] <= cutoff:
                self._all.popleft()
            while self._writes and self._writes[0] <= cutoff:
                self._writes.popleft()
            if len(self._all) >= PUBLIC_MOCK_API_LIMIT:
                return False
            if is_write and len(self._writes) >= PUBLIC_MOCK_WRITE_LIMIT:
                return False
            self._all.append(now)
            if is_write:
                self._writes.append(now)
            return True


def error(status, code, message):
    return JSONResponse({'error':{'code':code,'message':message}},status)


class Boundary:
    def __init__(self, app, cfg, limiter=None):
        self.app = app
        self.cfg = cfg
        self.limiter = limiter
        self.csp = content_security_policy(cfg.frame_ancestor)

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http':
            return await self.app(scope,receive,send)

        async def secure(message):
            if message['type'] == 'http.response.start':
                message['headers'] = [*message.get('headers',[]),
                                      (b'content-security-policy',self.csp.encode()),
                                      (b'x-content-type-options',b'nosniff'),
                                      (b'referrer-policy',b'no-referrer'),
                                      (b'cache-control',b'no-store')]
                if self.cfg.public_host:
                    message['headers'].append((b'strict-transport-security', b'max-age=31536000'))
            await send(message)

        if self.cfg.public_host:
            try:
                public_demo.secure_request(scope, self.cfg)
            except Problem as exc:
                return await error(exc.status, exc.code, exc.message)(scope, receive, secure)
        if self.limiter is not None and scope['path'].startswith(API + '/'):
            is_write = scope['method'] in {'POST', 'PUT', 'PATCH', 'DELETE'}
            if not self.limiter.allow(is_write):
                return await error(429, 'rate_limited', '当前在线体验访问频繁，请稍后再试。')(scope, receive, secure)

        if scope['path'].startswith(API + '/') and scope['method'] in {'POST','PUT','PATCH','DELETE'}:
            data = bytearray()
            headers = dict(scope['headers'])
            if headers.get(b'content-type',b'').split(b';')[0].strip().lower() != b'application/json':
                return await error(415,'json_required','请求须使用 JSON。')(scope,receive,secure)
            while True:
                item = await receive()
                if item['type'] == 'http.disconnect':
                    return
                data.extend(item.get('body',b''))
                if len(data) > BODY_LIMIT:
                    return await error(413,'request_too_large','请求超过大小上限。')(scope,receive,secure)
                if not item.get('more_body'):
                    break
            replayed = False

            async def buffered():
                nonlocal replayed
                if replayed:
                    return await receive()
                replayed = True
                return {'type':'http.request','body':bytes(data),'more_body':False}

            return await self.app(scope,buffered,secure)
        return await self.app(scope,receive,secure)


@contextmanager
def instance_lock(path):
    with path.with_suffix('.worker-lock').open('a+b') as lock:
        lock.seek(0)
        if os.name == 'nt':
            import msvcrt
            msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        else:
            import fcntl
            fcntl.flock(lock,fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def create_app(settings=None, *, worker=True, provider=None, test_host=False, model_transport=None):
    cfg = settings or Settings.local()
    cfg.validate_public()
    public = bool(cfg.public_host)
    public_mock = bool(cfg.public_mock)
    if public_mock:
        if cfg.mode != 'local-mock' or cfg.model is not None or model_transport is not None:
            raise ValueError('public-mock forbids live mode, model config, and test transport')
        if not test_host and (not worker or cfg.path != PUBLIC_MOCK_ROOT / PUBLIC_MOCK_DB):
            raise ValueError('public-mock requires a single worker on the isolated ephemeral database')
    elif public and not test_host and (not worker or cfg.path != Path('/data/jobpilot/product.sqlite3')):
        raise ValueError('public deployment requires a single worker on the fixed volume')
    if cfg.mode not in ('local-mock','live') or (cfg.mode == 'live') != bool(cfg.model):
        raise ValueError('invalid model mode configuration')
    if model_transport is not None and (not test_host or not cfg.model):
        raise ValueError('injectable transport is restricted to tests')
    model = None if public_mock else (OpenAICompatible(cfg.model) if cfg.model else None)
    if model_transport is not None:
        model = OpenAICompatible(cfg.model, model_transport)
        model.mode = 'simulated_transport'
    db = public_demo.PublicDatabase(cfg.path) if public else Database(cfg.path)
    consent = None if public_mock else (public_demo.Consent() if public else None)
    limiter = _PublicMockLimiter() if public_mock else None
    cookie = '__Secure-jobpilot_demo' if public else COOKIE
    if provider is not None and (not test_host or provider.mode != 'mock'):
        raise ValueError('injectable provider is restricted to Mock tests')
    runner = tasks.Runner(db, provider or ReleaseMockProvider(), model, settings=cfg, public_consent=consent)
    build = build_id()
    secret_filter = SecretRedactingFilter(lambda: cfg.model.api_key if cfg.model else None)
    for target_logger in (LOG, tasks.LOG):
        target_logger.filters = [f for f in target_logger.filters if not isinstance(f, SecretRedactingFilter)]
        target_logger.addFilter(secret_filter)

    @asynccontextmanager
    async def lifespan(_):
        if not public:
            cfg.path.parent.mkdir(parents=True,exist_ok=True)
        with instance_lock(cfg.path):
            if public_mock:
                if not test_host:
                    public_demo.verify_public_mock_dir(cfg.path.parent)
                db.pin(strict_permissions=not test_host)
                with db.transaction() as cx:
                    public_demo.verify_public_mock(cx, cfg)
            elif public:
                if not test_host and not public_volume_mounted(cfg.path.parent):
                    raise RuntimeError('the public data volume is not mounted')
                db.pin()
                with db.transaction() as cx:
                    model_ledger.verify_ledger_integrity(cx)
                    model_ledger.verify_public(cx, cfg)
            else:
                db.initialize()
            with db.transaction(True) as cx:
                tasks.initialize(cx)
                if public:
                    public_demo.cleanup(cx, int(datetime.now(UTC).timestamp()))
            if worker:
                runner.start()
            try:
                yield
            finally:
                if worker:
                    runner.stop()

    api = FastAPI(title='JobPilot AI Stage 05A',docs_url=None,redoc_url=None,openapi_url=None,lifespan=lifespan)
    if test_host:
        api.state.test_runner = runner
    api.add_middleware(TrustedHostMiddleware, allowed_hosts=(
        [cfg.public_host] if public else ['localhost','127.0.0.1']+(['testserver'] if test_host else [])))
    api.add_middleware(Boundary, cfg=cfg, limiter=limiter)

    @api.exception_handler(Problem)
    async def rejected(request, exc):
        return error(exc.status,exc.code,exc.message)

    @api.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        return error(422,'invalid_contract','输入不符合格式或长度要求。')

    @api.exception_handler(HTTPException)
    async def http_error(request, exc):
        return error(exc.status_code,'http_error','该请求无法完成。')

    @api.exception_handler(Exception)
    async def unexpected(request, exc):
        LOG.error('Unhandled application error (%s)', type(exc).__name__)
        return error(500,'internal_error','本地服务未能完成操作。')

    def verify_request(request, view: View = 'personal'):
        if request.headers.get('x-jobpilot-client') != 'stage05a':
            raise Problem(403,'client_required','请从产品界面发起请求。')
        expected = f'{request.url.scheme}://{request.headers.get("host")}'
        origin = request.headers.get('origin')
        if ((origin and origin != expected) or request.headers.get('sec-fetch-site') in {'cross-site','same-site'}
                or public and request.method not in {'GET', 'HEAD'} and origin != expected):
            raise Problem(403,'invalid_origin','只接受当前产品页面的请求。')
        if public and view == 'complex':
            raise Problem(404, 'not_found', '找不到该页面。')
        return view

    def ip_bucket(request):
        address = request.scope.get('jobpilot_client_ip')
        return hmac.new(bytes.fromhex(cfg.deployment_id), address.encode(), hashlib.sha256).hexdigest() if address else ''

    def scope(request: Request, view: View = 'personal'):
        verify_request(request,view)
        with db.transaction() as cx:
            ws = workspace.session(cx,request.cookies.get(cookie),view).ws
            if view == 'tutorial' and request.headers.get('x-jobpilot-workspace') != ws:
                raise Problem(409,'stale_tutorial','教程已开启新一轮，请刷新后继续。')
            return ws

    @api.get('/health')
    def health():
        with db.transaction() as cx:
            schema = cx.execute('PRAGMA user_version').fetchone()[0]
        return {'status':'ok','product':'jobpilot-ai','stage':'R2.1','mode':cfg.mode,'build':build,
                'model_transport':model.mode if model else None,
                'pid':os.getpid(),'schema':schema,'worker_ready':bool(runner.thread and runner.thread.is_alive())}

    @api.get(API+'/bootstrap')
    def bootstrap(request: Request,response: Response,view: View = 'personal'):
        verify_request(request,view)
        with db.transaction(True) as cx:
            stamp = int(datetime.now(UTC).timestamp())
            if public:
                public_demo.cleanup(cx, stamp)
                token = request.cookies.get(cookie, '')
                known = cx.execute('SELECT 1 FROM session WHERE digest=? AND expires>?', (digest(token), stamp)).fetchone()
                if not known and cx.execute('SELECT count(*) FROM session').fetchone()[0] >= 256:
                    raise Problem(429, 'public_capacity', '体验会话已满，请稍后再试。')
            access = workspace.session(cx,request.cookies.get(cookie),view,create=True)
            ws = access.ws
            if access.cookie:
                if public:
                    cx.execute('UPDATE session SET expires=? WHERE digest=?',
                               (stamp + public_demo.SESSION_SECONDS, digest(access.cookie)))
                response.set_cookie(cookie, access.cookie, max_age=public_demo.SESSION_SECONDS if public else 30*86400,
                                    httponly=True, secure=public,
                                    samesite='none' if cfg.frame_ancestor else 'strict', path=API+'/')
                if cfg.frame_ancestor:
                    # Python 3.12 SimpleCookie cannot emit CHIPS; append the standard attribute verbatim.
                    response.headers['set-cookie'] = response.headers['set-cookie'] + '; Partitioned'
            spec = SPEC if view == 'personal' else LEGACY_SPEC
            personal = view == 'personal'
            allowance = model_ledger.public_allowance(cx, cfg, ws) if public and personal and model else {}
            capability = (cfg.model.consent() | {'mode':model.mode,
                          'breaker':model_ledger.circuit(cx),
                          'cooldown_until':model_ledger.active_cooldown(cx),
                          'committed_micro':model_ledger.committed(cx)} | allowance
                          if model and personal else None)
            if public and capability:
                capability.pop('binding')
            options = {'public_demo': True, 'public_sample_id': public_demo.sample_ids(ws)[0]} if public and personal else {}
            return {'workspace_id':ws,'view':view,'mode':cfg.mode if personal else 'local-mock','build':build,
                    'profile':workspace.profile(cx,ws),'facts':workspace.facts(cx,ws),
                    'policy':{'version':spec['version'],'hash':digest(dump(spec)),'status':spec['status']},
                    'model_consent':capability, **options,
                    'budget':tasks.budget(cx,cfg,ws),'tasks':tasks.list_tasks(cx,ws),
                    'imports':[json.loads(row['receipt']) for row in cx.execute(
                        'SELECT receipt FROM intake WHERE ws=? AND receipt IS NOT NULL ORDER BY created',(ws,))]}

    @api.post(API+'/public-sample')
    def public_sample(view: View = 'personal', ws=Depends(scope)):
        if not public or view != 'personal':
            raise Problem(404, 'not_found', '找不到该页面。')
        with db.transaction(True) as cx:
            return posting_pay(public_demo.admit_sample(cx, ws))

    @api.get(API+'/public-sample/{id}/consent')
    def issue_public_consent(id:Id, request: Request, ws=Depends(scope)):
        if not public or not model:
            raise Problem(404, 'not_found', '找不到该页面。')
        with db.transaction() as cx:
            job = public_demo.approved(cx, ws, id)
            return consent.issue(ws, job, model.settings.binding())

    @api.post(API+'/tutorial/reset')
    def tutorial_reset(request: Request, body: TutorialReset):
        verify_request(request, 'tutorial')
        if not request.headers.get('origin') or request.query_params:
            raise Problem(403,'invalid_origin','请从当前教程页面开启新一轮。')
        with db.transaction(True) as cx:
            ws = workspace.reset_tutorial(cx,request.cookies.get(cookie),body.workspace_id)
        return {'workspace_id':ws,'view':'tutorial','mode':'local-mock'}

    @api.get(API+'/policies/current')
    def policy(ws=Depends(scope)):
        return SPEC | {'hash':POLICY_HASH}

    @api.put(API+'/profile')
    def set_profile(body:ProfileInput, ws=Depends(scope)):
        with db.transaction(True) as cx:
            current = workspace.profile(cx,ws)
            if current['version'] != body.version:
                raise Problem(409,'stale_profile','资料已更新，请刷新后再保存。')
            data = body.model_dump(exclude={'version'})
            for key in ('qualifications', 'qualifications_complete'):
                if data[key] is None and key not in current:
                    del data[key]
                elif data[key] is None:
                    data[key] = current[key]
            if data == {key:current.get(key) for key in data}:
                return current
            cx.execute('INSERT INTO profile VALUES (?,?,?)', (ws,body.version+1,dump(data)))
            return workspace.profile(cx,ws)

    @api.post(API+'/facts/synthetic')
    def synthetic_fact(ws=Depends(scope)):
        with db.transaction(True) as cx:
            return workspace.seed_fact(cx,ws)

    @api.put(API+'/facts')
    def fact(body:FactInput, ws=Depends(scope)):
        with db.transaction(True) as cx:
            return workspace.save_fact(cx,ws,body)

    @api.post(API+'/imports/preview')
    def import_preview(body:PreviewInput, ws=Depends(scope)):
        try:
            with db.transaction(True) as cx:
                return intake.preview(cx,ws,body)
        except (ValueError, TypeError):
            raise Problem(422,'invalid_import','导入内容无效，请检查字段、编码与长度。') from None

    @api.post(API+'/imports/{id}/commit')
    def import_commit(id:Id,body:CommitInput,ws=Depends(scope)):
        with db.transaction(True) as cx:
            return intake.commit(cx,ws,id,body)

    def posting_pay(item):
        pay = parse_salary(item['salary'],infer_convention=True)
        return item | {'pay': item['pay'] | {'monthly_inference':pay['monthly_inference'], 'note':pay['note']}}

    @api.get(API+'/board')
    def board(ws=Depends(scope)):
        with db.transaction() as cx:
            return {'postings':[posting_pay(item) for item in workspace.board(cx,ws)]}

    @api.get(API+'/postings/{id}',response_model=PostingResult)
    def posting(id:Id,ws=Depends(scope)):
        with db.transaction() as cx:
            return posting_pay(workspace.posting(cx,ws,id))

    @api.put(API+'/postings/{id}/user-state',response_model=PostingResult)
    def state(id:Id,body:StateInput,ws=Depends(scope)):
        with db.transaction(True) as cx:
            return posting_pay(workspace.set_state(cx,ws,id,body))

    @api.get(API+'/postings/{id}/evaluations')
    def evaluation_history(id:Id,ws=Depends(scope)):
        with db.transaction() as cx:
            return {'evaluations':workspace.evaluations(cx,ws,id)}

    @api.get(API+'/evaluations/{id}')
    def evaluation(id:Id,ws=Depends(scope)):
        with db.transaction() as cx:
            return workspace.read_evaluation(cx,ws,id)

    @api.post(API+'/evaluation-tasks',status_code=202,response_model=TaskResult)
    def start_task(body:TaskInput,request:Request,ws=Depends(scope)):
        if public_mock and body.consent is not None:
            raise Problem(403, 'live_disabled', '当前在线体验仅支持确定性模拟，不支持实时模型调用。')
        with db.transaction(True) as cx:
            if (public_mock and cx.execute(
                    "SELECT count(*) FROM task WHERE status IN ('queued','running','saved')").fetchone()[0]
                    >= PUBLIC_MOCK_MAX_ACTIVE_TASKS):
                raise Problem(429, 'public_capacity', '当前在线体验任务较多，请稍后再试。')
            result = tasks.create(cx,cfg,ws,body.posting_id,'evaluation',body.idempotency_key, model=model,
                                  consent=body.consent, monthly_confirmed=body.monthly_confirmed,
                                  public_consent=consent, ip_bucket=ip_bucket(request) if public else '')
        runner.wakeup.set()
        return result

    @api.get(API+'/evaluation-tasks/{id}',response_model=TaskResult)
    def task(id:Id,ws=Depends(scope)):
        with db.transaction() as cx:
            return tasks.task_view(cx,ws,id)

    @api.post(API+'/evaluation-tasks/{id}/cancel',response_model=TaskResult)
    def cancel(id:Id,ws=Depends(scope)):
        with db.transaction(True) as cx:
            return tasks.cancel(cx,ws,id)

    @api.post(API+'/postings/{id}/drafts',status_code=202,response_model=TaskResult)
    def generate(id:Id,body:DraftInput,ws=Depends(scope)):
        if public_mock and body.consent is not None:
            raise Problem(403, 'live_disabled', '当前在线体验仅支持确定性模拟，不支持实时模型调用。')
        with db.transaction(True) as cx:
            if (public_mock and cx.execute(
                    "SELECT count(*) FROM task WHERE status IN ('queued','running','saved')").fetchone()[0]
                    >= PUBLIC_MOCK_MAX_ACTIVE_TASKS):
                raise Problem(429, 'public_capacity', '当前在线体验任务较多，请稍后再试。')
            result = tasks.create(cx,cfg,ws,id,'draft',body.idempotency_key,[ref.model_dump() for ref in body.facts],
                                  consent=body.consent, model=model)
        runner.wakeup.set()
        return result

    @api.get(API+'/postings/{id}/drafts')
    def drafts(id:Id,ws=Depends(scope)):
        with db.transaction() as cx:
            return {'drafts':tasks.drafts(cx,ws,id)}

    @api.put(API+'/postings/{id}/drafts')
    def save_draft(id:Id,body:DraftSave,ws=Depends(scope)):
        with db.transaction(True) as cx:
            return tasks.save_draft(cx,ws,id,body)

    assets = {path.relative_to(STATIC).as_posix():path for path in STATIC.rglob('*')
              if path.is_file() and path.suffix in {'.html','.mjs','.css'}}

    if public:
        assets = {name: path for name, path in assets.items()
                  if name not in {'qa-archive.html', 'app.mjs'} and (path.suffix != '.html' or name == 'index.html')}

    @api.get('/')
    def index():
        return FileResponse(assets['index.html'],media_type='text/html')

    @api.get('/{path:path}')
    def asset(path:str):
        if path not in assets:
            raise Problem(404,'not_found','找不到该页面。')
        mime = {'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}
        return FileResponse(assets[path],media_type=mime[Path(path).suffix])

    return api


app = create_app()
