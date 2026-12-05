"""Public deployment boundary and the single server-owned demonstration posting."""
from datetime import UTC, datetime
import hashlib
import hmac
import ipaddress
import os
import secrets
import stat as stat_module
import uuid

from .db import Database, Problem, digest, dump, now, uid
from .workspace import posting

PUBLIC_MOCK_MARKER = 'jobpilot-public-mock-v1'

TITLE = '库存数据分析专员（合成示例）'
COMPANY = '虚构公司·青屿制造'
CITY = '苏州'
SALARY = '每月 12000 至 16000 元'
JD = ('使用 SQL 汇总库存记录并核对异常。每周交付库存差异报告。'
      '要求具备 SQL 数据查询能力。工作地点苏州，无需出差。')
JD_DIGEST = digest(JD)
NAMESPACE = uuid.UUID('57016e03-e95c-4c91-8bf4-bfb437ada06a')
SESSION_SECONDS = 3600
STALE = '实时分析确认已失效，请重新打开确认提示。'


def sample_ids(ws):
    return (str(uuid.uuid5(NAMESPACE, ws + ':posting')),
            str(uuid.uuid5(NAMESPACE, ws + ':snapshot')))


def admit_sample(cx, ws):
    post, snapshot = sample_ids(ws)
    if not cx.execute('SELECT 1 FROM posting WHERE ws=? AND id=?', (ws, post)).fetchone():
        cx.execute('INSERT INTO posting(ws,id,title,company,city,created) VALUES (?,?,?,?,?,?)',
                   (ws, post, TITLE, COMPANY, CITY, now()))
        cx.execute('INSERT INTO source VALUES (?,?,?,?)', (ws, post, 'manual', ''))
        cx.execute('INSERT INTO snapshot VALUES (?,?,?,?,?,?,?)',
                   (ws, snapshot, post, 1, JD_DIGEST, JD, SALARY))
    return approved(cx, ws, post)


def approved(cx, ws, post):
    scope = cx.execute('''SELECT w.view,s.expires FROM workspace w
                          JOIN session s ON s.digest=w.session_digest WHERE w.id=?''', (ws,)).fetchone()
    expected, snapshot = sample_ids(ws)
    if not scope or scope['view'] != 'personal' or scope['expires'] <= int(datetime.now(UTC).timestamp()) or post != expected:
        raise Problem(403, 'public_sample_required', '实时分析仅适用于当前会话的固定合成岗位。')
    job = posting(cx, ws, post)
    if (job['excluded'] or
            tuple(job[k] for k in ('snapshot_id','version','digest','jd','salary','title','company','city','platform','url'))
            != (snapshot, 1, JD_DIGEST, JD, SALARY, TITLE, COMPANY, CITY, 'manual', '')):
        raise Problem(409, 'public_sample_changed', '固定合成岗位已变化或不可用。')
    return job


class Consent:
    def __init__(self):
        self.key = secrets.token_bytes(32)

    def signature(self, ws, job, idem, binding, expiry):
        message = dump([ws, job['id'], job['snapshot_id'], job['digest'], 'evaluation', idem, binding, expiry])
        return hmac.new(self.key, message.encode(), hashlib.sha256).hexdigest()[:56]

    def issue(self, ws, job, binding):
        expiry = int(datetime.now(UTC).timestamp()) + 120
        idem = uid()
        return {'idempotency_key': idem,
                'consent': f'{expiry:08x}' + self.signature(ws, job, idem, binding, expiry)}

    def check(self, ws, job, idem, binding, token):
        expiry = int(token[:8], 16)
        if expiry <= int(datetime.now(UTC).timestamp()) or not hmac.compare_digest(
                self.signature(ws, job, idem, binding, expiry), token[8:]):
            raise Problem(409, 'model_consent_stale', STALE)


class PublicDatabase(Database):
    def pin(self, *, strict_permissions=False):
        stat = self.path.lstat()
        if (not stat_module.S_ISREG(stat.st_mode) or self.path.is_symlink() or self.path.resolve() != self.path
                or not stat.st_size or stat.st_nlink != 1):
            raise RuntimeError('public database must be a provisioned persistent file')
        if strict_permissions and os.name == 'posix' and (
                stat.st_uid != os.getuid() or (stat.st_mode & 0o077) != 0):
            raise RuntimeError('public-mock database must have owner-only permissions')
        self.identity = (stat.st_dev, stat.st_ino)

    def connect(self):
        import sqlite3
        stat = self.path.stat()
        if self.path.is_symlink() or (stat.st_dev, stat.st_ino) != self.identity:
            raise RuntimeError('public database identity changed')
        cx = sqlite3.connect(self.path.as_uri() + '?mode=rw', uri=True, timeout=5, isolation_level=None)
        cx.row_factory = sqlite3.Row
        cx.execute('PRAGMA foreign_keys=ON')
        cx.execute('PRAGMA secure_delete=ON')
        cx.execute('PRAGMA max_page_count=16384')
        cx.execute('PRAGMA journal_size_limit=4194304')
        return cx


def secure_request(scope, cfg):
    headers = scope['headers']
    def single(name):
        matches = [value for header, value in headers if header == name]
        return matches[0] if len(matches) == 1 else None

    if single(b'host') != cfg.public_host.encode():
        raise Problem(400, 'invalid_host', '请求主机无效。')
    peer = scope.get('client')
    ip = single(b'x-real-ip')
    if (not peer or peer[0] != cfg.proxy_ip or single(b'x-forwarded-proto') != b'https'
            or any(key in {b'forwarded', b'x-forwarded-host', b'x-forwarded-for', b'x-forwarded-port'}
                   for key, _ in headers)):
        raise Problem(403, 'untrusted_proxy', '需要可信 HTTPS 入口。')
    if any(key == b'x-real-ip' for key, _ in headers):
        try:
            address = ipaddress.ip_address(ip.decode('ascii'))
            if isinstance(address, ipaddress.IPv6Address):
                address = address.ipv4_mapped or ipaddress.IPv6Network((address, 64), strict=False).network_address
            scope['jobpilot_client_ip'] = str(address)
        except (ValueError, AttributeError):
            raise Problem(403, 'invalid_proxy_address', '访客网络地址无效。') from None
    scope['scheme'] = 'https'


def cleanup(cx, cutoff):
    """Erase expired visitor data while keeping the independent, append-only outbound accounting."""
    expired = """SELECT w.id FROM workspace w JOIN session s ON w.session_digest=s.digest
                 WHERE s.expires<=? AND NOT EXISTS (
                   SELECT 1 FROM task t WHERE t.ws=w.id AND t.status IN ('queued','running','saved'))"""
    for row in cx.execute(expired, (cutoff,)).fetchall():
        ws = row['id']
        for table in ('draft_provenance','draft','evidence','projection','evaluation','model_cost',
                      'ledger','event','attempt','task','intake','snapshot','source','posting','fact','profile'):
            cx.execute(f'DELETE FROM {table} WHERE ws=?', (ws,))
        cx.execute('DELETE FROM workspace WHERE id=?', (ws,))
    cx.execute('DELETE FROM session WHERE expires<=? AND NOT EXISTS '
               '(SELECT 1 FROM workspace w WHERE w.session_digest=session.digest)', (cutoff,))


def verify_public_mock_dir(directory):
    st = directory.lstat()
    if (not stat_module.S_ISDIR(st.st_mode) or directory.is_symlink()
            or directory.resolve() != directory):
        raise RuntimeError('public-mock directory must be an isolated non-symlink directory')
    if os.name == 'posix' and (st.st_uid != os.getuid() or (st.st_mode & 0o077) != 0):
        raise RuntimeError('public-mock directory must be owner-only (0700)')


def prepare_public_mock_dir(directory):
    if directory.is_symlink() or directory.parent.resolve() != directory.parent:
        raise RuntimeError('public-mock directory must not traverse symlinks')
    if not directory.exists():
        directory.mkdir(mode=0o700, parents=False, exist_ok=False)
    verify_public_mock_dir(directory)


def provision_public_mock(cx, cfg):
    cx.execute("""
        CREATE TABLE public_mock_identity (
            id INTEGER PRIMARY KEY CHECK (id=1),
            marker TEXT NOT NULL,
            deployment_id TEXT NOT NULL,
            public_host TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)
    cx.execute(
        'INSERT INTO public_mock_identity VALUES (?,?,?,?,?)',
        (1, PUBLIC_MOCK_MARKER, cfg.deployment_id, cfg.public_host, now()),
    )


def verify_public_mock(cx, cfg):
    exists = cx.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='public_mock_identity'"
    ).fetchone()
    if not exists:
        raise Problem(409, 'public_mock_ledger_unavailable', '纯模拟临时库身份缺失。')
    row = cx.execute('SELECT marker, deployment_id, public_host FROM public_mock_identity WHERE id=1').fetchone()
    if not row or (row['marker'], row['deployment_id'], row['public_host']) != (
            PUBLIC_MOCK_MARKER, cfg.deployment_id, cfg.public_host):
        raise Problem(409, 'public_mock_ledger_unavailable', '纯模拟临时库身份不匹配。')
    for table in ('model_live_quota', 'model_outbound_attempt', 'model_cost'):
        has_table = cx.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (table,)
        ).fetchone()
        if has_table and cx.execute(f'SELECT count(*) FROM {table}').fetchone()[0] != 0:
            raise Problem(409, 'public_mock_ledger_unavailable', '纯模拟临时库禁止包含真实模型账本记录。')


