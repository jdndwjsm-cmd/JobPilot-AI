"""Workspace ownership, append-only profiles and read models."""
from dataclasses import dataclass
from datetime import datetime, timedelta, UTC
import json
import secrets

from core.salary import parse_salary
from . import intake
from .db import Problem, digest, dump, found, uid, now


@dataclass(frozen=True)
class Scope:
    ws: str
    cookie: str | None = None


PROFILE_ZERO = {'direction':'','city':'','salary':'','years':'','skills':'','dealbreakers':'',
                'education':'','career':'','projects':'','min_monthly_yuan':None,'stance':'open','skills_complete':False}
SEEDS = {
    'manufacture': ('参与过虚构产线的周排程协调，记录缺料与换线风险。', '用 Excel 整理合成订单数据和交付进度。'),
    'ai': ('用 Python 清洗过合成问答样本，记录失败分类。', '参与过虚构团队的知识库需求访谈。'),
    'complex': ('参与过合成仓储场景的指标核对。', '用 SQL 汇总过演示订单报表。'),
    'tutorial': ('用 Python 清洗过合成问答样本，记录失败分类。',
                 '参与过虚构团队的知识库需求访谈。'),
}
PERSONAL_DEMO = '在虚构项目中使用 SQL 汇总模拟库存记录并核对异常。'


def session(cx, token, view, create=False):
    ts = int(datetime.now(UTC).timestamp())
    hashed = digest(token) if token and len(token) == 43 and token.isascii() else None
    known = cx.execute('SELECT expires FROM session WHERE digest=? AND expires>?', (hashed,ts)).fetchone()
    cookie = None
    if not known:
        if not create:
            raise Problem(401, 'session_required', '会话已过期，请刷新后继续。')
        cookie = secrets.token_urlsafe(32)
        hashed = digest(cookie)
        cx.execute('INSERT INTO session VALUES (?,?)', (hashed,ts+int(timedelta(days=30).total_seconds())))
    row = cx.execute('SELECT id FROM workspace WHERE session_digest=? AND view=?', (hashed,view)).fetchone()
    if row:
        return Scope(row['id'],cookie)
    if not create:
        raise Problem(404, 'workspace_required', '请先打开工作区。')
    return Scope(initialize_workspace(cx, hashed, view), cookie)


def initialize_workspace(cx, hashed, view):
    ws = uid()
    cx.execute('INSERT INTO workspace VALUES (?,?,?)', (ws,hashed,view))
    cx.execute('INSERT INTO profile VALUES (?,?,?)', (ws,1,dump(PROFILE_ZERO)))
    if view in SEEDS:
        for text in SEEDS[view]:
            cx.execute('INSERT INTO fact VALUES (?,?,?,?)', (ws,uid(),1,dump({
                'text':text,'confirmed':True,'withdrawn':False,'allow_draft':True,'synthetic':True})))
    return ws


def reset_tutorial(cx, token, expected_ws):
    current = session(cx, token, 'tutorial').ws
    if current != expected_ws:
        raise Problem(409, 'stale_tutorial', '教程已开启新一轮，请刷新后继续。')
    hashed = digest(token)
    # Archive the routing slot only. All foreign keys, captured inputs and
    # ledger entries keep their original workspace identity.
    cx.execute(
        "UPDATE workspace SET view=? WHERE session_digest=? AND view='tutorial' AND id=?",
        ('tutorial-archive:' + current, hashed, current),
    )
    return initialize_workspace(cx, hashed, 'tutorial')


def view_of(cx, ws):
    row = cx.execute('SELECT view FROM workspace WHERE id=?', (ws,)).fetchone()
    return row['view'] if row else 'personal'


def profile(cx, ws):
    row = cx.execute('SELECT * FROM profile WHERE ws=? ORDER BY version DESC LIMIT 1', (ws,)).fetchone()
    return PROFILE_ZERO | json.loads(row['body']) | {'version':row['version']}


def save_profile(cx, ws, body):
    old = profile(cx,ws)
    if old['version'] != body.version:
        raise Problem(409, 'stale_profile', '资料已更新，请刷新后再保存。')
    data = body.model_dump(exclude={'version'})
    if data == {key:old[key] for key in data}:
        return old
    cx.execute('INSERT INTO profile VALUES (?,?,?)', (ws,body.version+1,dump(data)))
    return profile(cx,ws)


def fact_view(row):
    data = json.loads(row['body'])
    return data | {'id': row['id'], 'version': row['version'],
                   'synthetic': bool(data.get('synthetic') or row['synthetic_origin'])}


def facts(cx, ws):
    rows = cx.execute('''
        WITH versions AS (
            SELECT id, max(version) AS latest, min(rowid) AS first_row, min(version) AS first_version
            FROM fact WHERE ws=? GROUP BY id
        )
        SELECT f.id,f.version,f.body,json_extract(origin.body,'$.synthetic') AS synthetic_origin
        FROM versions v JOIN fact f ON f.ws=? AND f.id=v.id AND f.version=v.latest
        JOIN fact origin ON origin.ws=f.ws AND origin.id=f.id AND origin.version=v.first_version
        ORDER BY v.first_row
    ''', (ws, ws)).fetchall()
    return [fact_view(row) for row in rows]


def fact_history(cx, ws):
    rows = cx.execute('''
        SELECT f.id,f.version,f.body,json_extract(origin.body,'$.synthetic') AS synthetic_origin
        FROM fact f JOIN fact origin ON origin.ws=f.ws AND origin.id=f.id
        AND origin.version=(SELECT min(v.version) FROM fact v WHERE v.ws=f.ws AND v.id=f.id)
        WHERE f.ws=?
    ''', (ws,))
    return {(row['id'], row['version']): fact_view(row) for row in rows}


def save_fact(cx, ws, body):
    existing = facts(cx,ws)
    item = next((item for item in existing if item['id'] == body.id), None)
    if body.id and item is None:
        found(None)
    if body.version != (item['version'] if item else 0):
        raise Problem(409, 'stale_fact', '职业事实已有新版本，请刷新后再保存。')
    if not body.id and len(existing) >= 100:
        raise Problem(409, 'fact_limit', '工作区最多保存 100 条职业事实。')
    if body.allow_draft and (not body.confirmed or body.withdrawn):
        raise Problem(422, 'invalid_fact_status', '仅在已确认且有效时可允许生成引用。')
    # A sample can be edited or withdrawn, but never reclassified in place.
    # A personal fact is a separate, explicitly confirmed user entry.
    samples = {PERSONAL_DEMO, *(text for pair in SEEDS.values() for text in pair)}
    data = body.model_dump(exclude={'id','version'}) | {
        'synthetic': bool((item and item['synthetic']) or body.text in samples)}
    fact_id, version = body.id or uid(), body.version + 1
    cx.execute('INSERT INTO fact VALUES (?,?,?,?)', (ws,fact_id,version,dump(data)))
    return data | {'id':fact_id,'version':version}


def seed_fact(cx, ws):
    seeded = {key[0] for key, fact in fact_history(cx, ws).items()
              if fact['synthetic'] and fact['text'] == PERSONAL_DEMO}
    for item in facts(cx,ws):
        if item['synthetic'] and (item['text'] == PERSONAL_DEMO or item['id'] in seeded):
            return item
    cx.execute('INSERT INTO fact VALUES (?,?,?,?)', (ws,uid(),1,dump({
        'text':PERSONAL_DEMO,'confirmed':True,'withdrawn':False,'allow_draft':True,'synthetic':True})))
    return next(item for item in facts(cx,ws) if item['text'] == PERSONAL_DEMO and item['synthetic'])


def posting(cx, ws, id):
    row = found(cx.execute("""
        SELECT p.*, s.version, s.id AS snapshot_id, s.digest,s.jd,s.salary,sc.platform,sc.url
        FROM posting p JOIN snapshot s ON p.ws=s.ws AND p.id=s.posting
        JOIN source sc ON p.ws=sc.ws AND p.id=sc.posting
        WHERE p.ws=? AND p.id=? ORDER BY s.version DESC LIMIT 1
    """, (ws,id)).fetchone())
    return posting_view(row)


def posting_view(row):
    result = {key:row[key] for key in ('id','title','company','city','created','state','revision','version',
                                       'snapshot_id','digest','jd','salary','platform','url')}
    pay = parse_salary(row['salary'])
    # Keep the published PostingResult wire contract. Evaluation receipts retain parser metadata.
    pay = {key: value for key, value in pay.items() if key not in ('tax_basis', 'negotiable', 'conditional', 'monthly_basis')}
    pay['components'] = [{key: value for key, value in part.items() if key != 'period_basis'}
                         for part in pay['components']]
    result.update(star=bool(row['star']),excluded=bool(row['excluded']),pay=pay)
    return result


def read_evaluation(cx, ws, id):
    row = found(cx.execute('''
        SELECT e.*, s.digest, t.created AS task_created, t.updated AS task_updated
        FROM evaluation e JOIN snapshot s ON e.ws=s.ws AND e.snapshot=s.id
        JOIN task t ON e.ws=t.ws AND e.task=t.id
        WHERE e.ws=? AND e.id=?''', (ws,id)).fetchone())
    ledger = cx.execute("SELECT units FROM ledger WHERE ws=? AND task=? AND change='settle'",
                        (ws,row['task'])).fetchone()
    return json.loads(row['body']) | {key:row[key] for key in
        ('id','posting','snapshot','profile','digest','created','task','task_created','task_updated')} | {
        'cost':{'mock_units':ledger['units'] if ledger else 0,'real_yuan':None}}


def evaluations(cx, ws, id):
    current = posting(cx,ws,id)
    profile_version = profile(cx,ws)['version']
    rows = cx.execute('SELECT id,snapshot,profile FROM evaluation WHERE ws=? AND posting=? ORDER BY created DESC,id',
                      (ws,id)).fetchall()
    result = []
    for index, row in enumerate(rows):
        historic = index > 0 or row['snapshot'] != current['snapshot_id'] or row['profile'] != profile_version
        result.append(read_evaluation(cx,ws,row['id']) | {'historical':historic})
    return result


def board(cx, ws):
    posts = {}
    for row in intake.existing(cx,ws):
        if row['id'] not in posts:
            posts[row['id']] = posting_view(row)
    versions = profile(cx,ws)['version']
    rows = cx.execute("""
        SELECT e.id,e.posting,e.snapshot,e.profile
        FROM evaluation e JOIN (SELECT posting, max(rowid) AS last FROM evaluation WHERE ws=? GROUP BY posting) latest
        ON e.rowid=latest.last WHERE e.ws=?""", (ws,ws)).fetchall()
    for row in rows:
        item = posts[row['posting']]
        item['evaluation'] = read_evaluation(cx,ws,row['id']) | {
            'historical': row['snapshot'] != item['snapshot_id'] or row['profile'] != versions}
    return list(posts.values())


def set_state(cx, ws, id, body):
    current = posting(cx,ws,id)
    changes = body.model_dump(exclude={'revision'},exclude_none=True)
    if not changes:
        raise Problem(422, 'empty_change', '请提交至少一项状态修改。')
    if current['revision'] != body.revision:
        raise Problem(409, 'stale_state', '岗位状态已更新，请刷新后重试。')
    next_state = current | changes
    cx.execute('UPDATE posting SET state=?,star=?,excluded=?,revision=revision+1 WHERE ws=? AND id=?',
               (next_state['state'],next_state['star'],next_state['excluded'],ws,id))
    return posting(cx,ws,id)
