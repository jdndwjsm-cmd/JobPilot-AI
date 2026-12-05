"""Single-worker dispatch, separate cost ledgers and durable recovery."""
from dataclasses import replace
from datetime import datetime
import json
import logging
from threading import Event, Thread

from pydantic import Field
from adapters.mock_provider import MockProvider
from adapters.release_mock import ReleaseMockProvider
from adapters.openai_compatible import OpenAICompatible, Outcome, https_transport
from . import grounded_draft, model_ledger, public_demo
from .extraction import LIVE_CONTRACT
from .quarantine import detect_control_instruction, quarantine_jd
from core.salary import parse_salary
from core.contracts import StrictContract
from .contracts import Id
from .db import Problem, digest, dump, found, now, uid
from .policy import LEGACY_SPEC, POLICIES, RELEASE_V1_SPEC, SPEC, evaluate
from .workspace import fact_history, facts, posting, profile

LOG = logging.getLogger(__name__)
ACTIVE = {'queued', 'running', 'saved'}
DRAFT_TEMPLATE = '你好，我想了解这个岗位的工作重点。'


class DraftResponse(StrictContract):
    fact_ids: list[Id] = Field(max_length=12)


def fact_usable(item):
    return item and item['confirmed'] and not item['withdrawn'] and item['allow_draft']


def checked_refs(cx, ws, refs, allow_synthetic=True, *, snapshots=False):
    current = {item['id']:item for item in facts(cx,ws)}
    valid = []
    for ref in refs:
        item = current.get(ref['id'])
        if (not fact_usable(item) or ref['version'] != item['version']
                or (snapshots or set(ref) != {'id', 'version'}) and ref != item):
            raise Problem(409, 'fact_unavailable', '引用的职业事实已变更或不可用于草稿。')
        if item.get('synthetic') and not allow_synthetic:
            raise Problem(422, 'synthetic_fact',
                          '示例经历只用于案例体验，不能写入个人沟通草稿；请先在资料页添加并确认自己的经历。')
        valid.append(item)
    if len({item['id'] for item in valid}) != len(valid):
        raise Problem(422, 'duplicate_fact', '职业事实不能重复选择。')
    return valid


def budget(cx, cfg, ws):
    def totals(scope):
        query = 'SELECT change,COALESCE(sum(units),0) FROM ledger'
        rows = dict(cx.execute(query + (' WHERE ws=?' if scope else '') + ' GROUP BY change',
                               (scope,) if scope else ()).fetchall())
        reserve, settle, release, unknown = (rows.get(key,0) for key in ('reserve','settle','release','unknown'))
        return {'spent':settle,'reserved':reserve-release-unknown,'unknown':unknown,'committed':reserve-release+settle}
    workspace, overall = totals(ws), totals(None)
    return {'unit':'mock_unit','real_yuan':None,'workspace':workspace | {'limit':cfg.workspace_budget},
            'global':{'limit':cfg.global_budget,'can_reserve':overall['committed'] < cfg.global_budget}}


def charge(cx, ws, task, change, units):
    cx.execute('INSERT INTO ledger VALUES (?,?,?,?,?)', (ws,task,change,units,now()))


def reserved(cx, ws, task):
    return cx.execute("SELECT units FROM ledger WHERE ws=? AND task=? AND change='reserve'",
                      (ws,task)).fetchone()[0]


def status(cx, ws, task, value, error=None, result=None):
    stamp = now()
    cx.execute('UPDATE task SET status=?,updated=?,error=?,result=? WHERE ws=? AND id=?',
               (value,stamp,error,result,ws,task))
    cx.execute('INSERT INTO event(ws,task,status,at) VALUES (?,?,?,?)', (ws,task,value,stamp))


def current_evaluation_binding(cx, ws, post, snapshot_id, profile_version):
    """Return (evaluation_id, evaluation_context) ONLY when the latest evaluation matches
    the current workspace, posting, JD snapshot, and profile version."""
    latest = cx.execute(
        '''SELECT id, snapshot, profile, body FROM evaluation
           WHERE ws=? AND posting=? ORDER BY created DESC, rowid DESC LIMIT 1''',
        (ws, post),
    ).fetchone()
    if not latest or latest['snapshot'] != snapshot_id or latest['profile'] != profile_version:
        return None, None
    ev_proj = json.loads(latest['body']).get('projection') or {}
    return latest['id'], {
        'action': ev_proj.get('action'),
        'gate': ev_proj.get('gate'),
        'reasons': list(ev_proj.get('reasons') or []),
        'gaps': list(ev_proj.get('gaps') or []),
        'unknown': list(ev_proj.get('unknown') or []),
    }


def create(cx, cfg, ws, post, kind, idem, refs=None, *, consent=None, monthly_confirmed=False, model=None,
           evaluation=False, public_consent=None, ip_bucket=''):
    public = bool(cfg.public_host)
    if cfg.local_live_campaign and evaluation:
        raise Problem(403, 'local_live_product_only', '本轮联调仅允许正式产品任务。')
    if public and consent is not None and (kind != 'evaluation' or monthly_confirmed or evaluation):
        raise Problem(403, 'public_evaluation_only', '公网仅允许固定样本实时分析，文案使用模拟。')
    request = {'posting':post,'kind':kind,'facts':refs}
    if consent is not None:
        request['consent'] = consent
    if monthly_confirmed:
        request['monthly_confirmed'] = True
    request = dump(request)
    prior = cx.execute('SELECT id,request FROM task WHERE ws=? AND idem=?', (ws,idem)).fetchone()
    if prior:
        if prior['request'] != request:
            raise Problem(409, 'idempotency_conflict', '该请求编号已用于其他任务。')
        return task_view(cx,ws,prior['id'])
    job = posting(cx,ws,post)
    if job['excluded']:
        raise Problem(409, 'posting_excluded', '请先恢复该岗位。')
    if cx.execute("SELECT 1 FROM task WHERE ws=? AND status IN ('queued','running','saved')", (ws,)).fetchone():
        raise Problem(409, 'task_busy', '当前工作区的任务正在处理，请等待结束。')
    p = profile(cx,ws)
    confirmed_range = None
    if monthly_confirmed:
        prior = cx.execute('''SELECT body FROM evaluation WHERE ws=? AND posting=? AND snapshot=?
                              ORDER BY created DESC LIMIT 1''', (ws,post,job['snapshot_id'])).fetchone()
        if prior:
            confirmed_range = json.loads(prior['body']).get('pay_interpretation', {}).get('monthly_inference')
        confirmed_range = confirmed_range or parse_salary(job['salary'],infer_convention=True)['monthly_inference']
        if not confirmed_range:
            raise Problem(409,'no_salary_inference','当前快照没有可确认的月薪推断。')
    live = consent is not None
    view = cx.execute('SELECT view FROM workspace WHERE id=?',(ws,)).fetchone()[0]
    if live:
        if not model or cfg.mode != 'live' or view != 'personal' or (not public and consent != model.settings.binding()):
            raise Problem(409,'model_consent_stale','请核对实时模型的数据处理说明后重新确认。')
        if public:
            job = public_demo.approved(cx, ws, post)
            public_consent.check(ws, job, idem, model.settings.binding(), consent)
    policy_version = SPEC['version'] if view == 'personal' else LEGACY_SPEC['version']
    payload = {'posting':post,'snapshot':job['snapshot_id'],'sha256':job['digest'],
               'profile':p,'salary':job['salary'],'jd':job['jd'],'city':job['city'],
               'policy_version':policy_version,'monthly_confirmed':confirmed_range,'tutorial_mock':view != 'personal'}
    if kind == 'draft':
        payload['facts'] = checked_refs(cx, ws, refs, allow_synthetic=not live)
        payload['fact_workspace'] = ws
        payload['synthetic_demo'] = not live
        eval_id, eval_ctx = current_evaluation_binding(cx, ws, post, job['snapshot_id'], p['version'])
        if eval_id and eval_ctx is not None:
            payload['evaluation_id'] = eval_id
            payload['evaluation_context'] = eval_ctx
    if live:
        q_report = quarantine_jd(job['jd'])
        if q_report.quarantined and not q_report.isolable:
            raise Problem(422, 'prompt_injection_unisolable',
                          '岗位原文存在无法可靠隔离的指令注入内容，已安全拒绝，未发起外部模型调用。')
        if kind == 'draft' and any(detect_control_instruction(item['text']) for item in payload['facts']):
            raise Problem(422, 'draft_malicious_fact',
                          '所选经历包含疑似控制指令，已安全拒绝，未发起外部模型调用。')
        if public:
            payload.update(jd=public_demo.JD, public_ip_bucket=ip_bucket)
        payload.update(source_mode=model.mode, extraction_contract=LIVE_CONTRACT)
        wire = model.prepare(kind, payload)
        if len(wire) > model.settings.max_input_bytes:
            raise Problem(413,'model_input_limit','模型输入超出字节上限。')
        provenance = model.provenance(kind, wire) | {'mode':model.mode}
        payload['model_provenance'] = provenance
    # Bytes are a conservative input-unit surrogate for the Mock. Output has a separate hard cap.
    encoded = dump(payload)
    units = len(encoded.encode('utf-8'))
    if units > cfg.max_input_units:
        raise Problem(413, 'input_budget', '输入超过单个任务的文本上限，请缩小范围。')
    reserve = units + 2048
    remaining = budget(cx,cfg,ws)
    total = cx.execute("""
        SELECT COALESCE(sum(CASE change WHEN 'reserve' THEN units WHEN 'settle' THEN units
                     WHEN 'release' THEN -units ELSE 0 END),0) FROM ledger
    """).fetchone()[0]
    if not live and (total + reserve > cfg.global_budget or
                     remaining['workspace']['committed'] + reserve > cfg.workspace_budget):
        raise Problem(409, 'budget_exhausted', '模拟任务额度不足，可继续体验预置案例。')
    ensure_policy(cx, policy_version)
    task = uid()
    stamp = now()
    cx.execute('INSERT INTO task VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
               (ws,task,post,job['snapshot_id'],kind,idem,request,encoded,policy_version,p['version'],
                'queued',stamp,stamp,None,None))
    cx.execute('INSERT INTO attempt(ws,task,phase) VALUES (?,?,?)', (ws,task,'not_sent'))
    cx.execute('INSERT INTO event(ws,task,status,at) VALUES (?,?,?,?)', (ws,task,'queued',stamp))
    if live:
        if public:
            bound = model.settings.input_bound(wire)
            model_ledger.public_allowance(cx, cfg, ws, model.settings.price(bound, model.settings.max_output), ip_bucket)
        if cfg.local_live_campaign:
            amount = model.settings.price(model.settings.input_bound(wire), model.settings.max_output)
            model_ledger.local_allowance(cx, cfg, amount, task)
        model_ledger.reserve(cx, model.settings, ws, task, kind, wire, provenance, 'eval' if evaluation else 'product')
    else:
        charge(cx,ws,task,'reserve',reserve)
    return task_view(cx,ws,task)


def task_view(cx, ws, id):
    row = found(cx.execute('SELECT * FROM task WHERE ws=? AND id=?', (ws,id)).fetchone())
    events = cx.execute('SELECT status,at FROM event WHERE ws=? AND task=? ORDER BY seq', (ws,id)).fetchall()
    amounts = cx.execute('SELECT change,units FROM ledger WHERE ws=? AND task=?', (ws,id)).fetchall()
    model_cost = model_ledger.row_for(cx,ws,id)
    elapsed = datetime.fromisoformat(row['updated']) - datetime.fromisoformat(row['created'])
    return {key:row[key] for key in ('id','posting','kind','status','result','error','created','updated')} | {
        'provider':json.loads(model_cost['metadata'])['mode'] if model_cost else 'mock',
        'duration_ms':int(elapsed.total_seconds()*1000),'events':[dict(e) for e in events],
        'ledger':model_ledger.view(model_cost) if model_cost else
        {'unit':'mock_unit','real_yuan':None,'entries':dict(amounts)}}


def list_tasks(cx, ws):
    return [task_view(cx,ws,row['id']) for row in cx.execute(
        'SELECT id FROM task WHERE ws=? ORDER BY created DESC LIMIT 100',(ws,)).fetchall()]


def abandon(cx, ws, task, error):
    if model_ledger.row_for(cx,ws,task):
        model_ledger.transition(cx,ws,task,'unknown')
        if error != 'cancelled_after_dispatch':
            model_ledger.trip(cx, 'interrupted_usage_unknown')
    else:
        charge(cx,ws,task,'unknown',reserved(cx,ws,task))
    status(cx,ws,task,'unknown',error)


def release(cx, ws, task):
    if model_ledger.row_for(cx,ws,task):
        model_ledger.transition(cx,ws,task,'released')
    else:
        charge(cx,ws,task,'release',reserved(cx,ws,task))


def cancel(cx, ws, id):
    task = task_view(cx,ws,id)
    if task['status'] == 'queued':
        release(cx,ws,id)
        status(cx,ws,id,'cancelled')
    elif task['status'] == 'running':
        phase = cx.execute('SELECT phase FROM attempt WHERE ws=? AND task=?',(ws,id)).fetchone()[0]
        if phase == 'not_sent':
            release(cx,ws,id)
            status(cx,ws,id,'cancelled')
        else:
            abandon(cx,ws,id,'cancelled_after_dispatch')
    elif task['status'] == 'saved':
        status(cx,ws,id,'cancelled')
    return task_view(cx,ws,id)


def ensure_policy(cx, version):
    spec = POLICIES.get(version)
    if not spec:
        raise RuntimeError('unknown policy version')
    encoded = dump(spec)
    cx.execute('INSERT OR IGNORE INTO policy VALUES (?,?,?)', (version, digest(encoded), encoded))
    row = cx.execute('SELECT digest,spec FROM policy WHERE version=?', (version,)).fetchone()
    if row['digest'] != digest(encoded) or digest(row['spec']) != row['digest']:
        raise RuntimeError('policy version already bound to other content')


def initialize(cx):
    model_ledger.ensure_tables(cx)
    # Seed baseline policies (preserving v1->v2 migration row count) and verify every registered policy row.
    for spec in (LEGACY_SPEC, RELEASE_V1_SPEC):
        ensure_policy(cx, spec['version'])
    for row in cx.execute('SELECT version,digest,spec FROM policy').fetchall():
        spec = POLICIES.get(row['version'])
        if spec:
            encoded = dump(spec)
            if row['digest'] != digest(encoded) or digest(row['spec']) != row['digest']:
                raise RuntimeError('policy version already bound to other content')
    recover_running(cx)


def recover_running(cx):
    rows = cx.execute('''
        SELECT t.ws,t.id,a.phase FROM task t LEFT JOIN attempt a ON t.ws=a.ws AND t.id=a.task
        WHERE t.status='running'
    ''').fetchall()
    for row in rows:
        ws, task, phase = row['ws'], row['id'], row['phase']
        if phase == 'not_sent':
            status(cx, ws, task, 'queued')
        elif phase == 'response_saved':
            status(cx, ws, task, 'saved')
        else:
            abandon(cx, ws, task, 'interrupted_after_dispatch')
            cx.execute("""
                UPDATE model_outbound_attempt
                SET status='unknown',outcome_error='interrupted_after_dispatch',finished_at=?
                WHERE task_id=? AND campaign_id=? AND status='dispatched'
            """, (now(), task, model_ledger.LOCAL_LIVE_CAMPAIGN))


def publish_evaluation(cx, job, raw, payload):
    policy = found(cx.execute('SELECT digest FROM policy WHERE version=?',(job['policy'],)).fetchone())
    spec = POLICIES.get(job['policy'])
    if not spec or policy['digest'] != digest(dump(spec)):
        raise ValueError('policy_unavailable')
    result = evaluate(raw,payload | {'policy_version':job['policy']})
    if cost := model_ledger.row_for(cx,job['ws'],job['id']):
        result['model_receipt'] = model_ledger.view(cost)
    ws, task, result_id = job['ws'],job['id'],uid()
    cx.execute('INSERT INTO evaluation VALUES (?,?,?,?,?,?,?,?,?)',
               (ws,result_id,task,job['posting'],job['snapshot'],job['policy'],job['profile'],dump(result),now()))
    cx.executemany('INSERT INTO evidence VALUES (?,?,?,?)',
                   [(ws,result_id,item['id'],dump(item)) for item in result['evidence']])
    cx.execute('INSERT INTO projection VALUES (?,?,?)', (ws,result_id,dump(result['projection'])))
    return result_id


def draft_selection(cx, job, payload, *, mock):
    ws = job['ws']
    if payload.get('fact_workspace', ws) != ws or payload['posting'] != job['posting']:
        raise ValueError('draft_workspace')
    selected = payload['facts']
    submitted = json.loads(job['request'])['facts']
    if [{'id': fact['id'], 'version': fact['version']} for fact in selected] != submitted:
        raise ValueError('draft_fact_snapshot')
    return checked_refs(cx, ws, selected, mock and payload.get('synthetic_demo', True), snapshots=True)


def render_draft(cited):
    return ' '.join([DRAFT_TEMPLATE, *(item['text'] for item in cited), '请问这个岗位目前优先解决什么问题？'])


def publish_draft(cx, job, raw, payload):
    if payload.get('source_mode') in ('live', 'simulated_transport'):
        selected = draft_selection(cx, job, payload, mock=False)
        text, cited, anchor, detail = grounded_draft.render_detailed(
            payload['jd'], raw, selected, evaluation_context=payload.get('evaluation_context')
        )
        draft = write_draft(cx, job['ws'], job['posting'], text, selected, cited, False, job['id'])
        provenance = grounded_draft.receipt(payload, raw, text, anchor, detail)
        provenance['model_receipt'] = model_ledger.view(model_ledger.row_for(cx, job['ws'], job['id']))
        cx.execute('INSERT INTO draft_provenance VALUES (?,?,?,?)', (job['ws'], draft, 1, dump(provenance)))
        return draft
    if payload.get('draft_provider') == 'release_mock':
        selected = draft_selection(cx, job, payload, mock=True)
        text, cited, anchor, detail = grounded_draft.render_detailed(
            payload['jd'], raw, selected, evaluation_context=payload.get('evaluation_context')
        )
        draft = write_draft(cx, job['ws'], job['posting'], text, selected, cited, False, job['id'])
        provenance = grounded_draft.receipt(payload | {'source_mode': 'local-mock'}, raw, text, anchor, detail)
        provenance['deterministic_local_demo'] = True
        cx.execute('INSERT INTO draft_provenance VALUES (?,?,?,?)', (job['ws'], draft, 1, dump(provenance)))
        return draft
    response = DraftResponse.model_validate_json(raw)
    selected = draft_selection(cx, job, payload, mock=payload.get('draft_provider', 'mock') == 'mock')
    by_id = {item['id']: item for item in selected}
    ids = response.fact_ids
    if len(ids) != len(set(ids)) or not set(ids) <= by_id.keys():
        raise ValueError('invalid_draft_evidence')
    cited = [by_id[ref] for ref in ids]
    return write_draft(cx, job['ws'], job['posting'], render_draft(cited), selected, cited, False, job['id'])


def write_draft(cx, ws, posting_id, text, selected, cited, edited, task=None, id=None, version=1):
    id = id or uid()
    cx.execute('INSERT INTO draft VALUES (?,?,?,?,?,?,?,?,?,?)',
               (ws, id, posting_id, version, task, text, dump(selected), dump(cited), int(edited), now()))
    return id


def verified_render(cx, row, provenance, selected, cited, current_job):
    task = cx.execute('''SELECT t.snapshot,t.input,a.response,a.digest FROM task t JOIN attempt a
                        ON a.ws=t.ws AND a.task=t.id WHERE t.ws=? AND t.id=?''',
                      (row['ws'], row['task'])).fetchone()
    if not task or task['snapshot'] != current_job['snapshot_id'] or not task['response']:
        return False
    render_version = provenance.get('render_version')
    if (provenance['snapshot'] != task['snapshot'] or provenance['jd_sha256'] != digest(current_job['jd'])
            or provenance['structured_sha256'] != task['digest'] or digest(task['response']) != task['digest']
            or render_version not in grounded_draft.SUPPORTED_RENDER_VERSIONS):
        return False
    task_payload = json.loads(task['input']) if task['input'] else {}
    return grounded_draft.verify_replay(
        current_job['jd'],
        task['response'],
        selected,
        provenance=provenance,
        task_payload=task_payload,
        expected_text=row['text'],
        expected_cited=cited,
        expected_anchor=provenance['anchor'],
    )


def draft_view(row, current, immutable, cx=None, current_job=None):
    selected, cited = json.loads(row['selected']), json.loads(row['cited'])

    def matches(item, expected):
        return isinstance(item, dict) and fact_usable(expected) and item == expected

    def original(item):
        return immutable.get((item.get('id'), item.get('version'))) if isinstance(item, dict) else None

    selected_valid = all(matches(item, original(item)) for item in selected)
    cited_valid = all(matches(item, original(item)) and item in selected
                      and matches(item, current.get(item['id'])) for item in cited)
    duplicates = any(len(group) != len({item.get('id') for item in group if isinstance(item, dict)})
                     for group in (selected, cited))
    edited = bool(row['edited'])
    provenance = None
    if cx:
        record = cx.execute('SELECT body FROM draft_provenance WHERE ws=? AND id=? AND version=?',
                            (row['ws'],row['id'],row['version'])).fetchone()
        provenance = json.loads(record['body']) if record else None
    rendered = not row['task'] or edited or (cited_valid and row['text'] == render_draft(cited))
    if cx and row['task'] and not edited and model_ledger.row_for(cx,row['ws'],row['task']) and not provenance:
        rendered = False
    if provenance:
        try:
            rendered = cited_valid and verified_render(cx,row,provenance,selected,cited,current_job)
        except (ValueError,TypeError,KeyError):
            rendered = False
    return {key:row[key] for key in ('id','version','posting','text','task','created')} | {
        'edited': edited, 'selected': selected, 'cited': cited,
        'needs_review': not (selected_valid and cited_valid and rendered) or duplicates,
        'mode':'manual' if edited or not row['task'] else provenance['mode'] if provenance else 'mock',
        'provenance':provenance}


def drafts(cx, ws, post):
    current_job = posting(cx,ws,post)
    current = {item['id']: item for item in facts(cx, ws)}
    immutable = fact_history(cx, ws)
    rows = cx.execute('''
        SELECT d.* FROM draft d JOIN (
            SELECT id,max(version) AS version FROM draft WHERE ws=? AND posting=? GROUP BY id
        ) latest ON d.id=latest.id AND d.version=latest.version
        WHERE d.ws=? AND d.posting=? ORDER BY d.rowid DESC LIMIT 100
    ''', (ws, post, ws, post)).fetchall()
    result = []
    for row in rows:
        item = draft_view(row, current, immutable, cx, current_job)
        if row['version'] > 1:
            history = cx.execute('''
                SELECT * FROM draft WHERE ws=? AND id=? AND version<? ORDER BY version DESC
            ''', (ws, row['id'], row['version']))
            item['previous_versions'] = [draft_view(old, current, immutable, cx, current_job) for old in history]
            # Editing never clears a damaged source draft's review status.
            item['needs_review'] |= any(old['needs_review'] for old in item['previous_versions'])
        result.append(item)
    return result


def save_draft(cx, ws, post, body):
    job = posting(cx,ws,post)
    if job['excluded']:
        raise Problem(409, 'posting_excluded', '请先恢复该岗位。')
    if not body.text.strip():
        raise Problem(422, 'empty_draft', '请输入沟通文案。')
    history = drafts(cx,ws,post)
    prior = next((item for item in history if item['id'] == body.id),None)
    if body.id and not prior:
        found(None)
    if body.version != (prior['version'] if prior else 0):
        raise Problem(409, 'stale_draft', '草稿已有新版本，请刷新后再保存。')
    if not prior and any(item['needs_review'] and item['text'] == body.text
                         for draft in history for item in [draft, *draft.get('previous_versions', [])]):
        raise Problem(409, 'draft_needs_review', '这段文案来自待复核稿件，请重新生成或从空白稿开始。')
    if prior:
        if prior['needs_review']:
            raise Problem(409, 'draft_needs_review', '原草稿的事实需复核，请重新生成或从空白稿开始。')
        if prior['text'] == body.text:
            return prior
    id = write_draft(cx,ws,post,body.text,prior['selected'] if prior else [],
                     prior['cited'] if prior else [],True,prior['task'] if prior else None,
                     body.id,body.version+1)
    return next(item for item in drafts(cx,ws,post) if item['id'] == id)


class Runner:
    def __init__(self, db, provider=None, model=None, *, settings=None, public_consent=None):
        if getattr(model, 'transport', None) is https_transport and not (
                settings and (settings.public_host or settings.local_live_campaign)):
            raise ValueError('local real transport requires the authorized V13-C1 campaign')
        self.db, self.provider = db, provider or MockProvider()
        self.model = model
        self.settings = settings
        self.public_consent = public_consent
        self.stop_event = Event()
        self.wakeup = Event()
        self.thread = None
        self.pending = None
        self.consecutive_errors = 0
        self.phase = 'idle'

    def start(self):
        self.thread = Thread(target=self.loop,daemon=True,name='jobpilot-worker')
        self.thread.start()

    def stop(self):
        self.stop_event.set()
        self.wakeup.set()
        self.thread.join()

    def loop(self):
        reconcile = False
        last_error_phase = None
        while not self.stop_event.is_set():
            try:
                if reconcile and self.pending is None:
                    with self.db.transaction(True) as cx:
                        recover_running(cx)
                worked = self.step()
            except Exception as exc:
                self.consecutive_errors += 1
                reconcile = True
                if self.phase != last_error_phase or self.consecutive_errors in (1, 4) or self.consecutive_errors % 30 == 0:
                    last_error_phase = self.phase
                    LOG.warning('worker_degraded phase=%s errors=%d type=%s',
                                self.phase, self.consecutive_errors, type(exc).__name__)
                self.stop_event.wait(min(2, .05 * 2 ** min(6, self.consecutive_errors - 1)))
            else:
                if self.consecutive_errors:
                    LOG.info('worker_recovered errors=%d', self.consecutive_errors)
                reconcile = False
                self.consecutive_errors = 0
                last_error_phase = None
                if not worked:
                    self.wakeup.wait(.25)
                    self.wakeup.clear()

    def step(self):
        if self.pending is not None:
            self.save_outcome()
            return True
        self.phase = 'claim'
        with self.db.transaction(True) as cx:
            job = cx.execute("""
                SELECT t.*,a.response,a.digest FROM task t JOIN attempt a ON t.ws=a.ws AND t.id=a.task
                WHERE status IN ('queued','saved') ORDER BY CASE status WHEN 'saved' THEN 0 ELSE 1 END,t.rowid
                LIMIT 1""").fetchone()
            if not job:
                self.phase = 'idle'
                return False
            ws, task = job['ws'], job['id']
            if job['status'] == 'saved':
                self.phase = 'publish'
                self.replay(cx, job)
                return True
            cost = model_ledger.row_for(cx,ws,task)
            wire = None
            provider = self.provider
            try:
                payload = json.loads(job['input'])
                if job['kind'] == 'evaluation' and payload.get('tutorial_mock') and isinstance(provider, ReleaseMockProvider):
                    provider = MockProvider()
                if cost:
                    is_public = bool(self.settings and self.settings.public_host)
                    if ('public_ip_bucket' in payload) != is_public:
                        raise Problem(409, 'model_config_changed', '任务与当前部署模式不匹配。')
                    if is_public:
                        request = json.loads(job['request'])
                        if job['kind'] != 'evaluation' or cost['scope'] != 'product' or request.get('monthly_confirmed'):
                            raise Problem(403, 'public_evaluation_only', '公网仅允许固定样本实时分析。')
                        approved = public_demo.approved(cx, ws, job['posting'])
                        if not self.model or not isinstance(request.get('consent'), str):
                            raise Problem(409, 'model_consent_stale', public_demo.STALE)
                        self.public_consent.check(ws, approved, job['idem'], self.model.settings.binding(), request['consent'])
                    model_ledger.pre_dispatch(cx,self.model.settings if self.model else None,cost)
                    current = posting(cx,ws,job['posting'])
                    if (current['excluded'] or current['snapshot_id'] != job['snapshot']
                            or payload['snapshot'] != current['snapshot_id'] or payload['posting'] != job['posting']
                            or payload['sha256'] != current['digest'] or digest(payload['jd']) != current['digest']):
                        raise Problem(409,'snapshot_changed','岗位原文已变化。')
                    if payload.get('source_mode') != self.model.mode:
                        raise ValueError('model_source_mismatch')
                    if job['kind'] == 'draft':
                        if profile(cx, ws)['version'] != job['profile']:
                            raise Problem(409, 'profile_changed', '个人资料已更新，请刷新后重新生成草稿。')
                        draft_selection(cx,job,payload,mock=False)
                    wire = self.model.prepare(job['kind'],payload)
                    if (self.model.provenance(job['kind'],wire) | {'mode':self.model.mode}) != json.loads(cost['metadata']):
                        raise ValueError('wire_changed')
                    if is_public:
                        if payload['jd'] != public_demo.JD:
                            raise ValueError('public_sample_changed')
                        model_ledger.public_claim(cx, self.settings, cost, payload['public_ip_bucket'])
                    elif self.settings and self.settings.local_live_campaign:
                        if (cx.execute("SELECT view FROM workspace WHERE id=?", (ws,)).fetchone()[0] != 'personal'
                                or not isinstance(self.model, OpenAICompatible)
                                or json.loads(wire).get('enable_thinking') is not False):
                            raise Problem(403, 'local_live_product_only', '本轮联调仅允许正式非思考模式。')
                        model_ledger.local_claim(cx, self.settings, job, cost)
                elif job['kind'] == 'draft':
                    if profile(cx, ws)['version'] != job['profile']:
                        raise Problem(409, 'profile_changed', '个人资料已更新，请刷新后重新生成草稿。')
                    mock = getattr(provider, 'mode', None) == 'mock'
                    draft_selection(cx, job, payload, mock=mock)
                    is_release_mock = getattr(provider, 'draft_contract', None) == 'grounded-draft-r2'
                    if mock and is_release_mock:
                        q_report = quarantine_jd(payload['jd'])
                        if q_report.quarantined and not q_report.isolable:
                            raise Problem(422, 'prompt_injection_unisolable', '岗位原文存在无法可靠隔离的指令注入内容。')
                        if any(detect_control_instruction(item['text']) for item in payload['facts']):
                            raise Problem(422, 'draft_malicious_fact', '所选经历包含疑似控制指令。')
                    payload['draft_provider'] = 'release_mock' if (mock and is_release_mock) else ('mock' if mock else 'other')
                else:
                    payload['extraction_contract'] = getattr(provider, 'extraction_contract', 'strict-mock')
                    if payload['extraction_contract'] not in ('strict-mock', 'semantic-candidate-r1', LIVE_CONTRACT):
                        raise ValueError('unsupported_extraction_contract')
                    if isinstance(provider, ReleaseMockProvider):
                        q_report = quarantine_jd(payload['jd'])
                        if q_report.quarantined and not q_report.isolable:
                            raise Problem(422, 'prompt_injection_unisolable', '岗位原文存在无法可靠隔离的指令注入内容。')
            except (ValueError, TypeError, KeyError, Problem) as exc:
                release(cx, ws, task)
                status(cx, ws, task, 'failed', exc.code if isinstance(exc, Problem) else 'invalid_task_input')
                return True
            cx.execute('UPDATE task SET input=? WHERE ws=? AND id=?', (dump(payload), ws, task))
            cx.execute("UPDATE attempt SET phase='possibly_sent' WHERE ws=? AND task=?", (ws,task))
            status(cx,ws,task,'running')
        self.phase = 'dispatch'
        try:
            if cost:
                response = self.model.respond_prepared(job['kind'],wire,payload)
            else:
                provider_input = {key: value for key, value in payload.items()
                                  if key not in ('fact_workspace', 'synthetic_demo', 'draft_provider',
                                                 'extraction_contract', 'tutorial_mock',
                                                 'evaluation_id', 'evaluation_context')}
                response = provider.respond(job['kind'], provider_input)
                if not isinstance(response, str) or len(response.encode('utf-8')) > 256_000:
                    raise ValueError('bounded_provider_response')
        except Exception:
            response = Outcome(error='provider_outcome_unknown') if cost else None
        self.pending = (ws, task, job['input'], response)
        self.save_outcome()
        return True

    def save_outcome(self):
        self.phase = 'save'
        ws, task, encoded, response = self.pending
        with self.db.transaction(True) as cx:
            current = task_view(cx,ws,task)
            campaign_outbound = None
            if isinstance(response, Outcome) and self.settings and self.settings.local_live_campaign:
                campaign_outbound = cx.execute("""
                    SELECT attempt_id FROM model_outbound_attempt
                    WHERE campaign_id=? AND task_id=? AND status='dispatched'
                """, (model_ledger.LOCAL_LIVE_CAMPAIGN, task)).fetchone()
                if not campaign_outbound:
                    raise model_ledger.local_ledger_error()
                if response.usage and response.usage.reasoning_tokens:
                    response = replace(response, raw=None, error='provider_unexpected_reasoning')
            if (isinstance(response, Outcome) and current['status'] == 'unknown'
                    and current['error'] == 'cancelled_after_dispatch'):
                model_ledger.settle(cx,self.model.settings,model_ledger.row_for(cx,ws,task),response,
                                    cancelled=True, retain_dispatched=bool(campaign_outbound))
            if current['status'] == 'running':
                if isinstance(response, Outcome):
                    cost = model_ledger.row_for(cx,ws,task)
                    phase, anomaly = model_ledger.settle(cx,self.model.settings,cost,response,
                                                         retain_dispatched=bool(campaign_outbound))
                    if anomaly and campaign_outbound:
                        response = replace(response, raw=None, error=anomaly)
                    if phase == 'unknown':
                        status(cx,ws,task,'unknown',response.error or 'provider_usage_unknown')
                    elif phase == 'released':
                        status(cx,ws,task,'failed',anomaly or response.error or 'provider_not_sent')
                    elif anomaly or response.error or response.raw is None:
                        status(cx,ws,task,'failed',anomaly or response.error or 'response_invalid')
                    else:
                        self.save_response(cx,ws,task,response.raw)
                elif response is None:
                    abandon(cx,ws,task,'provider_outcome_unknown')
                else:
                    self.save_response(cx,ws,task,response)
                    amount = reserved(cx,ws,task)
                    charge(cx,ws,task,'release',amount)
                    charge(cx,ws,task,'settle',min(amount, len(encoded.encode('utf-8')) +
                                                  (len(response.encode('utf-8'))+127)//128))
            if campaign_outbound:
                model_ledger.finalize_outbound_attempt(cx, campaign_outbound['attempt_id'], response,
                                                      self.model.settings)
                if response.error or response.raw is None or response.usage is None:
                    model_ledger.trip(cx, 'local_live_review_required')
        self.pending = None

    @staticmethod
    def save_response(cx,ws,task,response):
        cx.execute("UPDATE attempt SET phase='response_saved',response=?,digest=? WHERE ws=? AND task=?",
                   (response,digest(response),ws,task))
        status(cx,ws,task,'saved')

    def replay(self,cx,job):
        ws, task = job['ws'],job['id']
        cx.execute('SAVEPOINT publish')
        try:
            payload = json.loads(job['input'])
            if digest(job['response']) != job['digest']:
                raise ValueError('response_digest')
            snapshot = found(cx.execute('SELECT posting,digest,jd FROM snapshot WHERE ws=? AND id=?',
                                        (ws,job['snapshot'])).fetchone())
            if (snapshot['posting'] != job['posting'] or snapshot['digest'] != payload['sha256']
                    or payload['posting'] != job['posting'] or payload['snapshot'] != job['snapshot']
                    or (job['kind'] == 'evaluation' or 'jd' in payload) and
                    (snapshot['jd'] != payload['jd'] or digest(snapshot['jd']) != snapshot['digest'])):
                raise ValueError('snapshot_digest')
            current = posting(cx,ws,job['posting'])
            if current['excluded']:
                raise Problem(409, 'posting_excluded', '')
            if job['kind'] == 'draft':
                if current['snapshot_id'] != job['snapshot']:
                    raise Problem(409, 'snapshot_changed', '')
                if profile(cx, ws)['version'] != job['profile']:
                    raise Problem(409, 'profile_changed', '个人资料已更新，请刷新后重新生成草稿。')
            publish = publish_evaluation if job['kind'] == 'evaluation' else publish_draft
            result = publish(cx,job,job['response'],payload)
        except (ValueError, TypeError, KeyError, Problem) as exc:
            cx.execute('ROLLBACK TO publish')
            if self.settings and self.settings.local_live_campaign and model_ledger.row_for(cx,ws,task):
                model_ledger.trip(cx, 'local_live_result_review_required')
            status(cx,ws,task,'failed',exc.code if isinstance(exc,Problem) else 'response_invalid')
        else:
            status(cx,ws,task,'done',result=result)
        finally:
            cx.execute('RELEASE publish')
