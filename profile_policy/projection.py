"""Synthetic action and fit projections, deliberately independent of job value."""
from typing import Literal
from core.contracts import StrictContract


class ActionFacts(StrictContract):
    hard_gate: Literal['pass', 'fail', 'unknown']
    intent: Literal['advance', 'explore', 'decline', 'unknown']


def action(facts: ActionFacts) -> str:
    if facts.hard_gate == 'fail' or facts.intent == 'decline':
        return 'skip'
    if facts.hard_gate == 'unknown' or facts.intent == 'unknown':
        return 'hold'
    return facts.intent


def fit(core_facts: tuple[Literal['match', 'gap', 'unknown'], ...]) -> str:
    if any(fact not in {'match', 'gap', 'unknown'} for fact in core_facts):
        raise ValueError('invalid core fact')
    if not core_facts or 'unknown' in core_facts:
        return 'U'
    return 'gap' if 'gap' in core_facts else 'match'
