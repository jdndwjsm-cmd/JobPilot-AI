"""Strict local wire contracts. IDs and version snapshots are server-owned."""
from typing import Annotated, Literal

from pydantic import Field, StringConstraints

from adapters.manual_import import ImportedJob
from core.contracts import StrictContract

Id = Annotated[str, StringConstraints(pattern=r'^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$')]
Short = Annotated[str, StringConstraints(max_length=200)]
View = Literal['personal', 'manufacture', 'ai', 'complex', 'tutorial']
Platform = Literal['manual', 'file', 'boss', 'zl', 'liepin', 'other']
UserState = Literal['new', 'reviewed', 'contact', 'contacted', 'deferred', 'skipped']


class TutorialReset(StrictContract):
    workspace_id: Id


class ImportRow(ImportedJob):
    salary: str = Field(default='', max_length=300)
    platform: Platform = 'manual'


class PreviewInput(StrictContract):
    rows: list[ImportRow] | None = Field(default=None, min_length=1, max_length=200)
    text: str | None = Field(default=None, min_length=1, max_length=524288)
    format: Literal['txt', 'md', 'csv', 'json'] | None = None
    title: Short | None = None
    company: Short | None = None


class CommitInput(StrictContract):
    keep: list[int] = Field(default_factory=list, max_length=200)


class TaskInput(StrictContract):
    posting_id: Id
    idempotency_key: Id
    consent: str | None = Field(default=None, pattern=r'^[0-9a-f]{64}$')
    monthly_confirmed: bool = False


class StateInput(StrictContract):
    revision: int = Field(ge=0)
    state: UserState | None = None
    star: bool | None = None
    excluded: bool | None = None


class ProfileInput(StrictContract):
    version: int = Field(ge=0)
    direction: Short = ''
    city: Short = ''
    salary: Short = ''
    years: Short = ''
    skills: Short = ''
    skills_complete: bool = False
    qualifications: Short | None = None
    qualifications_complete: bool | None = None
    dealbreakers: Short = ''
    education: Short = ''
    career: Short = ''
    projects: str = Field(default='', max_length=2000)
    min_monthly_yuan: int | None = Field(default=None, ge=0, le=1_000_000)
    stance: Literal['open', 'selective'] = 'open'


class FactInput(StrictContract):
    id: Id | None = None
    version: int = Field(default=0, ge=0)
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)]
    confirmed: bool = False
    withdrawn: bool = False
    allow_draft: bool = False


class FactRef(StrictContract):
    id: Id
    version: int = Field(gt=0)


class DraftInput(StrictContract):
    idempotency_key: Id
    facts: list[FactRef] = Field(max_length=12)
    consent: str | None = Field(default=None, pattern=r'^[0-9a-f]{64}$')


class DraftSave(StrictContract):
    id: Id | None = None
    version: int = Field(default=0, ge=0)
    text: str = Field(min_length=1, max_length=8000)


class TaskEvent(StrictContract):
    status: Literal['queued','running','saved','done','failed','cancelled','unknown']
    at: str


class TaskLedger(StrictContract):
    unit: Literal['mock_unit', 'cny_micro']
    real_yuan: None
    entries: dict[Literal['reserve','release','settle','unknown'], int]
    estimated_yuan: float | None = None
    phase: str | None = None
    metadata: dict | None = None


class TaskResult(StrictContract):
    id: Id
    posting: Id
    kind: Literal['evaluation','draft']
    status: Literal['queued','running','saved','done','failed','cancelled','unknown']
    result: Id | None
    error: str | None
    created: str
    updated: str
    provider: Literal['mock','live','simulated_transport']
    duration_ms: int
    events: list[TaskEvent]
    ledger: TaskLedger


class PayComponent(StrictContract):
    period: Literal['month','year','day','hour','unknown']
    lower_yuan: float
    upper_yuan: float | None


class PayInference(StrictContract):
    basis: Literal['inferred']
    source: Literal['k_range', 'k_range_with_salary_months']
    lower_yuan: float
    upper_yuan: float


class PayResult(StrictContract):
    raw: str
    components: list[PayComponent]
    salary_months: int | None
    variable: list[str]
    contradiction: bool
    monthly_lower_yuan: float | None
    monthly_upper_yuan: float | None
    note: str
    monthly_inference: PayInference | None = None


class PostingResult(StrictContract):
    id: Id
    title: str
    company: str
    city: str
    created: str
    state: UserState
    revision: int
    version: int
    snapshot_id: Id
    digest: str
    jd: str
    salary: str
    platform: Platform
    url: str
    star: bool
    excluded: bool
    pay: PayResult
