"""Workspace-wide import preview and atomic confirmation."""
from difflib import SequenceMatcher
import json
from unicodedata import normalize
from urllib.parse import urlsplit, urlunsplit

from .contracts import ImportRow
from .db import Problem, digest, dump, found, now, uid
from adapters.manual_import import read_rows
from core.salary import parse_salary

EMPLOYMENT_PLATFORMS = {'boss', 'zl', 'liepin'}


def extract_rows(body):
    if body.rows is not None and body.text is None and body.format is None:
        return body.rows
    if body.rows is None and body.text is not None and body.format is not None:
        parsed = read_rows(body.text.encode('utf-8'), body.format, title=body.title,
                           company=body.company, allowed_fields=ImportRow.model_fields)
        if len(parsed) <= 200:
            return [ImportRow.model_validate(row) for row in parsed]
    raise Problem(422, 'import_shape', '请选择一种导入方式，单次最多 200 条。')


def key(text):
    return ''.join(normalize('NFKC', text).split()).casefold()


def url_key(url):
    if not url:
        return ''
    part = urlsplit(url)
    port = part.port
    if port in (None, 443 if part.scheme == 'https' else 80):
        port = ''
    host = part.hostname.lower()
    if ':' in host:
        host = '[' + host + ']'
    return urlunsplit((part.scheme, host + (f':{port}' if port else ''), part.path or '/', '', ''))


def existing(cx, ws):
    return cx.execute("""
        SELECT p.*, ss.version, ss.digest, ss.jd, ss.salary, sc.platform, sc.url, ss.id AS snapshot_id
        FROM posting p JOIN snapshot ss ON p.ws=ss.ws AND p.id=ss.posting
        JOIN source sc ON p.ws=sc.ws AND p.id=sc.posting WHERE p.ws=?
        ORDER BY p.created,ss.version DESC
    """, (ws,)).fetchall()


def similarity(left, right):
    def grams(text):
        # Bounded character samples keep a workspace-wide check cheap for long documents.
        sample = key(text)
        if len(sample) > 4000:
            sample = sample[:2000] + sample[-2000:]
        return set(zip(sample, sample[1:]))
    a, b = grams(left), grams(right)
    if not a or not b:
        return SequenceMatcher(None, key(left)[:100], key(right)[:100]).ratio()
    return len(a & b) / len(a | b)


def classify(row, candidates):
    for other in candidates:
        if url_key(row.url) and url_key(row.url) == url_key(other['url']):
            if (key(row.company) != key(other['company']) or key(row.title) != key(other['title'])
                    or row.platform in EMPLOYMENT_PLATFORMS and other['platform'] in EMPLOYMENT_PLATFORMS
                    and row.platform != other['platform']):
                return 'source_conflict', other['id'], None
            exact = row.jd_sha256 == other['digest'] and row.salary == other['salary'] and key(row.city) == key(other['city'])
            return ('same_record' if exact else 'update'), other['id'], None
    best = ('new', None, None)
    priority = {'new': 0, 'similar_other_company': 1, 'variant': 2, 'cross': 3, 'same_jd': 4}
    for other in candidates:
        same_company = key(row.company) == key(other['company'])
        same_role = key(row.title) == key(other['title'])
        same_city = key(row.city) == key(other['city']) or not row.city or not other['city']
        if not same_role or not same_city:
            continue
        exact = row.jd_sha256 == other['digest'] or key(row.jd_text) == key(other['jd'])
        if same_company:
            cross = (row.platform in EMPLOYMENT_PLATFORMS and other['platform'] in EMPLOYMENT_PLATFORMS
                     and row.platform != other['platform'])
            score = 1 if exact else similarity(row.jd_text, other['jd'])
            status = 'cross' if cross and score >= .55 else 'same_jd' if exact else 'variant'
        else:
            score = 1 if exact else similarity(row.jd_text, other['jd'])
            status = 'similar_other_company' if score >= .70 else 'new'
        if status != 'new' and (priority[status], score) > (priority[best[0]], best[2] or 0):
            best = (status, other['id'], round(score, 3))
    return best


BLOCKED = {'same_record','same_jd','source_conflict'}
CONFIRM = {'cross'}


def review(rows, prior):
    result, candidates = [], list(prior)
    for index, row in enumerate(rows):
        status, match_id, similarity_score = classify(row, candidates)
        result.append({'index': index, 'status': status, 'match_id': match_id, 'similarity': similarity_score,
                       'row': row.model_dump(), 'salary': parse_salary(row.salary)})
        if status not in BLOCKED:
            candidates.insert(0, row.model_dump() | {'jd': row.jd_text, 'digest': row.jd_sha256, 'id': f'row:{index}'})
    return result


def preview(cx, ws, body):
    rows = extract_rows(body)
    prior = existing(cx, ws)
    results = review(rows, prior)
    preview_id = uid()
    saved = {'rows': [row.model_dump() for row in rows], 'basis': basis(prior)}
    cx.execute('INSERT INTO intake(ws,id,body,created) VALUES (?,?,?,?)', (ws,preview_id,dump(saved),now()))
    return {'id': preview_id, 'rows': results}


def basis(prior):
    return digest(dump([(row['id'], row['snapshot_id']) for row in prior]))


def commit(cx, ws, preview_id, body):
    saved = found(cx.execute('SELECT * FROM intake WHERE ws=? AND id=?', (ws,preview_id)).fetchone())
    if len(body.keep) != len(set(body.keep)):
        raise Problem(422, 'invalid_keep', '保留选择有重复。')
    keep = set(body.keep)
    decisions = dump(sorted(keep))
    if saved['receipt']:
        if saved['decisions'] != decisions:
            raise Problem(409, 'commit_conflict', '该批已按其他选择确认。')
        return json.loads(saved['receipt'])
    content = json.loads(saved['body'])
    rows = [ImportRow.model_validate(row) for row in content['rows']]
    before = existing(cx, ws)
    if content['basis'] != basis(before):
        raise Problem(409, 'stale_preview', '工作区岗位已变化，请重新预览再确认。')
    results = review(rows, before)
    if keep - {item['index'] for item in results if item['status'] in CONFIRM}:
        raise Problem(422, 'invalid_keep', '只能显式保留预览中标为疑似同岗的记录。')
    ids, inserted = {}, {}
    for item, row in zip(results, rows, strict=True):
        index, status, target = item['index'], item['status'], item['match_id']
        if status in BLOCKED or status in CONFIRM and index not in keep:
            continue
        if status == 'update' and target and target.startswith('row:'):
            target = inserted.get(int(target.split(':')[1]))
        version, posting = 1, target if status == 'update' else None
        if posting:
            version = cx.execute('SELECT max(version)+1 FROM snapshot WHERE ws=? AND posting=?',
                                 (ws,posting)).fetchone()[0]
            cx.execute('UPDATE posting SET city=? WHERE ws=? AND id=?', (row.city,ws,posting))
        else:
            posting = uid()
            cx.execute('INSERT INTO posting(ws,id,title,company,city,created) VALUES (?,?,?,?,?,?)',
                       (ws,posting,row.title,row.company,row.city,now()))
            cx.execute('INSERT INTO source VALUES (?,?,?,?)', (ws,posting,row.platform,row.url))
        cx.execute('INSERT INTO snapshot VALUES (?,?,?,?,?,?,?)',
                   (ws,uid(),posting,version,row.jd_sha256,row.jd_text,row.salary))
        ids[posting] = version
        inserted[index] = posting
    receipt = {'id': preview_id, 'postings': list(ids), 'versions': ids, 'added': len(ids),
               'duplicates': sum(item['status'] in BLOCKED for item in results),
               'cross': sum(item['status'] == 'cross' for item in results)}
    cx.execute('UPDATE intake SET decisions=?,receipt=? WHERE ws=? AND id=?',
               (decisions,dump(receipt),ws,preview_id))
    return receipt
