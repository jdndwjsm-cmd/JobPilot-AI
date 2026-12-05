"""Resolve raw anchors and split local clauses without losing attribution."""
import re
from unicodedata import category

from core.evidence import Citation, match

BULLET = re.compile(r'^\s*(?:[-*•·]|\d{1,2}[.)、]|[①-⑳]|[一二三四五六七八九十]+[、.])\s*')
BREAK = re.compile(
    r'[，,；;]|'
    r'但(?=无需|无须|不需|需要|必须|不要求|不涉及)|'
    r'(?:(?<=双休)|(?<=单休)|(?<=休二)|(?<=休一)|(?<=大小周)|(?<=单双休)|(?<=965)|(?<=955)|(?<=996)|'
    r'(?<=弹性工作)|(?<=弹性打卡)|(?<=远程办公)|(?<=混合办公)|(?<=居家办公))'
    r'\s*(?=(?:无需|无须|不需|不涉及|不要求|需要|接受|必须|经常|偶尔|少量)出差)'
)
SECTION = re.compile(
    r'职责|岗位职责|工作职责|工作内容|主要职责|主要任务|职位描述|岗位描述|核心职责|你将负责|你会负责|岗位说明|'
    r'任职要求|任职资格|任职条件|岗位要求|基本条件|招聘要求|我们希望你|你需要具备|加分项|优先条件|'
    r'福利|福利待遇|工作条件|待遇|薪酬与工作方式|薪资待遇|薪酬福利|工作时间与地点|工作方式'
)
NEW_ITEM = re.compile(
    r'^(?:负责|必须|要求|薪资|工资|月薪|年薪|无需|无须|不涉及出差|需要出差|周末双休|双休|大小周|提交|交付)'
)
CONJUNCTION_DELIVERABLE = re.compile(
    r'(?:并(?:且)?|同时|以及|且)\s*'
    r'(?=(?:每[周日月季年]|按[周日月季年]|定期|向[^，,；;]{1,16}?)?'
    r'(?:提交|交付|产出|输出|出具|形成|编写|撰写|发布)\S{2,})'
)


def resolve(snapshot, anchor, legacy):
    if (anchor.start is None) != (anchor.end is None) or not anchor.quote.strip():
        raise ValueError('evidence_position')
    if anchor.start is not None:
        if not anchor.start < anchor.end <= len(snapshot.text) or snapshot.text[anchor.start:anchor.end] != anchor.quote:
            return None, None, 'offset_mismatch'
        return (anchor.start, anchor.end), 'literal', None
    cite = Citation(anchor.quote, snapshot.digest, snapshot.subject, 'jd')
    mode = 'literal'
    hit = match(snapshot, cite, mode)
    if hit.outcome == 'missing' and not legacy:
        mode = 'layout_candidate'
        hit = match(snapshot, cite, mode)
    if hit.outcome != 'accepted':
        return None, None, ('ambiguous_span' if hit.outcome == 'ambiguous' and not legacy else 'unverified_span')
    return hit.span, mode, None


def split_compound_duty(text, a, b):
    """Split a conjunction-joined duty+deliverable clause (e.g. '制定校准计划并提交巡检记录')
    into exact verbatim sub-spans without altering source text or offsets.

    Returns `((l_start, l_end, l_text), (r_start, r_end, r_text))` if a clean split exists,
    or None if the clause should remain intact.
    """
    clause = text[a:b]
    hit = CONJUNCTION_DELIVERABLE.search(clause)
    if not hit:
        return None
    left_raw = clause[:hit.start()]
    right_raw = clause[hit.end():]
    left_text = left_raw.strip()
    right_text = right_raw.strip()
    if len(left_text) < 4 or len(right_text) < 4:
        return None
    if re.search(r'(?:不|无|非|未|无需|无须)$', left_text) or re.match(r'^(?:不|无|非|未|无需|无须)', right_text):
        return None
    l_start = a + len(left_raw) - len(left_raw.lstrip())
    l_end = l_start + len(left_text)
    r_start = a + hit.end() + len(right_raw) - len(right_raw.lstrip())
    r_end = r_start + len(right_text)
    if text[l_start:l_end] != left_text or text[r_start:r_end] != right_text:
        return None
    return (l_start, l_end, left_text), (r_start, r_end, right_text)


def contexts(text, start, end):
    boundaries = ('\n', '。', '！', '？')
    left = max(text.rfind(mark, 0, start) for mark in boundaries) + 1
    right = min((i for mark in boundaries if (i := text.find(mark, end)) >= 0), default=len(text))
    span = text[start:end]
    if any(category(ch) == 'Cf' for ch in span) or re.search(r'[。！？]|\n[ \t\r]*\n', span):
        return None
    for line in span.splitlines()[1:]:
        if BULLET.match(line) or re.search(r'[:：]', line) or NEW_ITEM.match(line.strip()):
            return None
    sentence = text[left:right]
    heading = next((line.strip() for line in reversed(text[:left].splitlines()[-20:])
                    if line.strip().endswith(('：', ':')) or SECTION.fullmatch(line.strip())), '')
    if re.search(r'^\s*[^，,；;]{1,45}[：:]', sentence):
        inline = re.split(r'[:：]', sentence, maxsplit=1)[0]
        if re.search(r'职责|工作内容|职位描述|要求|任职条件|福利|待遇|工作条件|工作方式|其他岗位|参考|任职资格', inline):
            heading = inline
    ranges = []
    offset = left
    for separator in [*BREAK.finditer(text, left, right), None]:
        limit = separator.start() if separator else right
        raw = text[offset:limit]
        a = offset + len(raw) - len(raw.lstrip())
        b = a + len(raw.strip())
        if a < end and start < b:
            ranges.append((a, b, text[a:b], text[left:a]))
        if separator:
            offset = separator.end()
    return left, right, sentence, heading, ranges
