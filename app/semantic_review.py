"""Conservative checks for requirements and travel clauses the candidate list omitted."""
import re

from .extraction import CONTROL, semantic_support
from .quarantine import quarantine_jd
from .semantic_context import contexts

HARD_SIGNAL = re.compile(
    r'必须|硬性|至少|须持|需持|及以上学历|持证上岗|不低于|'
    r'(?:需要|须|必须|经常|频繁|接受|偶尔|少量|无需|无须|不需|不涉及|不要求)出差'
)
REQUIREMENTS = re.compile(r'任职要求|任职资格|任职条件|岗位要求|基本条件|招聘要求')
IMPORTANT = re.compile(r'年[以上经验]|学历|本科|硕士|大专|掌握|熟悉|精通|资质|证书|执照|专业')


def missing_conditions(text, fields, evidence):
    q_report = quarantine_jd(text)
    accepted = {(evidence[f.evidence_id]['start'], evidence[f.evidence_id]['end'], f.meaning)
                for f in fields if f.state in ('stated', 'ambiguous') and f.field in ('requirements', 'schedule')
                and f.evidence_id in evidence}
    missing = set()
    for segment in re.finditer(r'[^\r\n。！？]+', text):
        seg_start, seg_end = segment.span()
        if q_report.overlaps(seg_start, seg_end) or CONTROL.search(segment[0]):
            continue
        context = contexts(text, seg_start, seg_end)
        if not context:
            continue
        _, _, sentence, heading, ranges = context
        if CONTROL.search(sentence) or CONTROL.search(heading):
            continue
        for start, end, clause, prefix in ranges:
            if q_report.overlaps(start, end):
                continue
            if not HARD_SIGNAL.search(clause) and not (REQUIREMENTS.search(heading) and IMPORTANT.search(clause)):
                continue
            for field, meanings in [('requirements', ('mandatory', 'not_required')),
                                    ('schedule', ('travel_required', 'travel_not_required'))]:
                for meaning in meanings:
                    if (start, end, meaning) in accepted:
                        continue
                    for state in ('stated', 'ambiguous'):
                        if semantic_support(field, meaning, state, clause, heading, sentence, prefix, False) is None:
                            missing.add(meaning)
                            break
    return missing
