"""Interval arithmetic; criterion weights and bounds are supplied, never baked in."""
from dataclasses import dataclass
from decimal import Decimal, Context, ROUND_HALF_EVEN, localcontext

from .contracts import Criterion

D = Decimal


@dataclass(frozen=True)
class Score:
    interval: tuple[D, D]
    s_ref: D
    known_interval: tuple[D, D] | None
    coverage: D


def summarize(items: tuple[Criterion, ...]) -> Score:
    with localcontext(Context(prec=34, rounding=ROUND_HALF_EVEN)):
        if len({x.key for x in items}) != len(items) or sum(x.weight for x in items) != 100:
            raise ValueError('distinct criteria with total weight 100 required')
        lower, upper = (sum(getattr(x, bound) for x in items) for bound in ('lower', 'upper'))
        supported = tuple(x for x in items if x.status != 'unknown')
        weight = sum(x.weight for x in supported)
        known = ((sum(x.lower for x in supported) * 100 / weight,
                  sum(x.upper for x in supported) * 100 / weight) if weight else None)
        return Score((lower, upper), (lower + upper) / 2, known, D(weight) / 100)
