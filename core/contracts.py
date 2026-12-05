"""Synthetic foundation contracts; not the frozen production schema."""
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

D = Decimal
Amount = Annotated[D, Field(ge=0, le=100, allow_inf_nan=False, decimal_places=6)]


class StrictContract(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True, frozen=True)


class Criterion(StrictContract):
    key: str = Field(min_length=1)
    weight: Amount = Field(gt=0)
    lower: Amount
    upper: Amount
    status: Literal['known', 'range', 'unknown']
    evidence: tuple[str, ...] = ()

    @model_validator(mode='after')
    def consistent(self):
        if not self.lower <= self.upper <= self.weight:
            raise ValueError('invalid criterion bounds')
        if self.status == 'unknown':
            if (self.lower, self.upper) != (0, self.weight) or self.evidence:
                raise ValueError('unknown requires full bounds and no support')
        elif (not self.evidence or any(not s.strip() for s in self.evidence)
              or len(set(self.evidence)) != len(self.evidence)):
            raise ValueError('known/range requires distinct evidence references')
        elif self.status == 'known' and self.lower != self.upper:
            raise ValueError('known must be a point')
        return self
