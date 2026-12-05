"""Offline provider classification. No HTTP, retries, model credentials or billing."""
from typing import Literal

Phase = Literal['not_sent', 'possibly_sent', 'response_saved']


def classify(phase: Phase, *, status: int | None = None, fault: str | None = None) -> tuple[str, str]:
    if phase == 'response_saved':
        return 'saved_response', 'replay_offline'
    if fault == 'cancelled':
        return ('cancelled', 'stop') if phase == 'not_sent' else ('outcome_unknown', 'reconcile')
    if status in {401, 403}:
        return 'auth', 'fix_config'
    if status == 402:
        return 'payment_required', 'stop'
    if status == 429:
        return 'rate_limited', 'reconcile_before_retry'
    if status is not None and 400 <= status < 500 and status != 408:
        return 'request_rejected', 'review_request'
    if phase == 'possibly_sent':
        return 'outcome_unknown', 'reconcile'
    if phase != 'not_sent' or status is not None:
        raise ValueError('inconsistent delivery state')
    if fault in {'timeout', 'network'}:
        return 'pre_send_failure', 'eligible_for_bounded_retry'
    if fault == 'budget':
        return 'budget', 'stop'
    return 'unclassified_failure', 'review_request'
