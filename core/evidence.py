"""Compare historical matching semantics with two unapproved product candidates."""
from dataclasses import dataclass
from hashlib import sha256
from datetime import datetime
from typing import Literal
from unicodedata import category, normalize
import re

Mode = Literal['legacy_spec', 'literal', 'layout_candidate']
# Explicit allowlist; no compatibility ideographs, units, ligatures or zero-width stripping.
_LAYOUT = dict(zip('；：，！？（）', ';:,!?()'))
_SPACE = ' \t\r\n\u3000'


@dataclass(frozen=True)
class Snapshot:
    text: str
    subject: str

    @property
    def digest(self) -> str:
        return sha256(self.text.encode('utf-8')).hexdigest()


@dataclass(frozen=True)
class Citation:
    text: str
    jd_sha256: str
    subject: str
    source: str = 'jd'
    scope: str = 'job'
    mapping: str = 'job_direct'


@dataclass(frozen=True)
class Match:
    outcome: str
    span: tuple[int, int] | None = None
    raw: str | None = None


def legacy_key(text: str) -> str:
    return ''.join(c for c in normalize('NFKC', text) if category(c) != 'Cf' and not c.isspace())


def layout(text: str) -> tuple[str, list[tuple[int, int]]]:
    chars, spans = [], []
    for m in re.finditer(r'[ \t\r\n\u3000]+|[^ \t\r\n\u3000]', text):
        s = m.group()
        # A paragraph break is not a soft wrap and is never folded into a space.
        wraps = s.replace('\r\n', '\n').replace('\r', '\n').count('\n')
        # Preserve each raw character and its offset if a structural break is present.
        if wraps > 1:
            chars.extend(s)
            spans.extend((i, i + 1) for i in range(*m.span()))
            continue
        chars.append(' ' if s[0] in _SPACE else _LAYOUT.get(s, s))
        spans.append(m.span())
    return ''.join(chars), spans


def find_unique(text: str, quote: str) -> tuple[tuple[int, int] | None, str]:
    if not quote.strip() or all(category(c) == 'Cf' or c.isspace() for c in quote):
        return None, 'empty_quote'
    pos = text.find(quote)
    if pos == -1:
        return None, 'missing'
    if text.find(quote, pos + 1) != -1:
        return None, 'ambiguous'
    return (pos, pos + len(quote)), 'accepted'


def match(snapshot: Snapshot, cite: Citation, mode: Mode, *, claim: str = 'job') -> Match:
    if cite.jd_sha256 != snapshot.digest or cite.source != 'jd':
        return Match('wrong_source_or_snapshot')
    if claim not in {'job', 'size', 'product'}:
        raise ValueError('invalid claim class')
    if claim == 'size' and (cite.scope not in {'factory', 'base', 'recruiting_entity'}
                            or cite.mapping != 'job_direct'):
        return Match('wrong_scope')
    if claim == 'product' and (cite.scope == 'group' or cite.mapping == 'group_proxy'):
        return Match('wrong_scope')
    if mode == 'legacy_spec':
        q = legacy_key(cite.text)
        return Match('accepted' if q and q in legacy_key(snapshot.text) else 'missing')
    if mode not in ('literal', 'layout_candidate'):
        raise ValueError('invalid match mode')
    if not snapshot.subject or cite.subject != snapshot.subject or cite.mapping != 'job_direct':
        return Match('wrong_subject')
    if mode == 'literal':
        span, status = find_unique(snapshot.text, cite.text)
    else:
        text, offsets = layout(snapshot.text)
        quote, _ = layout(cite.text)
        span, status = find_unique(text, quote)
        if span:
            span = offsets[span[0]][0], offsets[span[1] - 1][1]
            if layout(snapshot.text[slice(*span)])[0] != quote:
                return Match('invalid_span')
    return Match(status, span, snapshot.text[slice(*span)] if span else None)


def unsupported(*, evidence_submitted: bool, evidence_required: bool) -> str:
    """Only an intentionally absent, optional fact may become unknown automatically."""
    return 'reject_evaluation' if evidence_submitted or evidence_required else 'unknown'


def temporal_source(*, source: str, observed: datetime, evaluated: datetime, screening: bool) -> str:
    """Gate only; this never verifies external facts or fetches a source."""
    if observed.utcoffset() is None or evaluated.utcoffset() is None:
        return 'missing_timezone'
    if observed > evaluated:
        return 'future_evidence'
    if screening and source in {'interview', 'offer'}:
        return 'wrong_stage'
    return 'eligible_for_source_validation'
