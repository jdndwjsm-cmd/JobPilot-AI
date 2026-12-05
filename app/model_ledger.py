"""Transactional real-money reservations, settlement, transient cooldown, durable outbound quota and conservative recovery."""
from dataclasses import asdict
from datetime import UTC, datetime, timedelta
import json
import os
import sqlite3
from contextlib import closing

from .config import LOCAL_LIVE_CAMPAIGN
from .db import Database, Problem, digest, dump, now, uid

COOLDOWN_AFTER_FAILURES = 2
HARD_TRIP_AFTER_FAILURES = 3
COOLDOWN_SECONDS = 30
RATE_LIMIT_COOLDOWN_SECONDS = 15

# R2.2 / R2.2.1 author-approved live campaign hard ceilings (cannot be raised by CLI flags or retries).
CAMPAIGN_MAX_ATTEMPTS_CEILING = 14
CAMPAIGN_BUDGET_MICRO_CEILING = 200_000  # CNY 0.20 combined across R2.2 + R2.2.1
COMBINED_MAX_ATTEMPTS_CEILING = 15       # R2.2 (1) + R2.2.1 (<=14) <= 15
COMBINED_BUDGET_MICRO_CEILING = 200_000  # CNY 0.20

# Historical live campaigns permanently closed to any further outbound calls.
CLOSED_CAMPAIGN_IDS = frozenset({
    'r2_2_qwen_flash_first_live_v1',
})

REQUIRED_LEDGER_TABLES = frozenset({
    'task',
    'attempt',
    'model_cost',
    'model_breaker',
    'model_guard',
    'model_live_quota',
    'model_outbound_attempt',
})

HARD_TRIP_ERRORS = frozenset({
    'provider_auth',
    'provider_model_mismatch',
    'provider_endpoint_rejected',
    'provider_redirect_blocked',
    'provider_secret_echo',
})

NOT_SENT_ERRORS = frozenset({
    'provider_connect_failed',
    'provider_tls_error',
    'provider_endpoint_rejected',
    'provider_missing_key',
})


def ensure_tables(cx):
    cx.execute("""
        CREATE TABLE IF NOT EXISTS model_guard (
            id INTEGER PRIMARY KEY CHECK(id=1),
            consecutive_failures INTEGER NOT NULL DEFAULT 0,
            last_error TEXT,
            cooldown_until TEXT,
            updated TEXT NOT NULL
        )
    """)
    cx.execute("""
        CREATE TABLE IF NOT EXISTS model_live_quota (
            id INTEGER PRIMARY KEY CHECK(id=1),
            campaign_id TEXT NOT NULL,
            provider TEXT NOT NULL,
            dialect TEXT NOT NULL,
            endpoint TEXT NOT NULL,
            model TEXT NOT NULL,
            price_version TEXT NOT NULL,
            binding TEXT NOT NULL,
            max_attempts INTEGER NOT NULL CHECK(max_attempts > 0),
            budget_micro INTEGER NOT NULL CHECK(budget_micro > 0),
            created_at TEXT NOT NULL
        )
    """)
    cx.execute("""
        CREATE TABLE IF NOT EXISTS model_outbound_attempt (
            seq INTEGER PRIMARY KEY AUTOINCREMENT,
            attempt_id TEXT NOT NULL UNIQUE,
            campaign_id TEXT NOT NULL,
            stage TEXT NOT NULL CHECK(stage IN ('smoke','eval','product')),
            sample_id TEXT NOT NULL,
            kind TEXT NOT NULL CHECK(kind IN ('evaluation','draft')),
            task_id TEXT,
            binding TEXT NOT NULL,
            reserved_micro INTEGER NOT NULL CHECK(reserved_micro > 0),
            status TEXT NOT NULL CHECK(status IN ('dispatched','succeeded','failed','unknown')),
            http_status INTEGER,
            outcome_error TEXT,
            actual_model TEXT,
            request_id TEXT,
            duration_ms INTEGER,
            input_tokens INTEGER,
            output_tokens INTEGER,
            reasoning_tokens INTEGER,
            estimated_micro INTEGER,
            started_at TEXT NOT NULL,
            finished_at TEXT
        )
    """)
    cx.execute("""
        CREATE INDEX IF NOT EXISTS model_outbound_attempt_stage
        ON model_outbound_attempt(campaign_id, stage, status)
    """)
    cx.execute("""
        CREATE TABLE IF NOT EXISTS model_campaign_lineage (
            id INTEGER PRIMARY KEY CHECK(id=1),
            campaign_id TEXT NOT NULL,
            parent_campaign_id TEXT NOT NULL,
            parent_db_name TEXT NOT NULL,
            parent_binding TEXT NOT NULL,
            parent_attempts_used INTEGER NOT NULL CHECK(parent_attempts_used >= 0),
            parent_committed_micro INTEGER NOT NULL CHECK(parent_committed_micro >= 0),
            combined_attempts_limit INTEGER NOT NULL CHECK(combined_attempts_limit > 0),
            combined_budget_micro INTEGER NOT NULL CHECK(combined_budget_micro > 0),
            inherited_max_attempts INTEGER NOT NULL CHECK(inherited_max_attempts > 0),
            inherited_budget_micro INTEGER NOT NULL CHECK(inherited_budget_micro > 0),
            verified_at TEXT NOT NULL
        )
    """)


def verify_ledger_integrity(cx):
    """Fail closed if SQLite integrity check fails, schema version mismatches, or ledger tables are missing."""
    try:
        check = cx.execute('PRAGMA quick_check').fetchone()
        if not check or check[0] != 'ok':
            raise Problem(409, 'ledger_corrupted', '费用账本完整性校验未通过，拒绝真实模型调用。')
        version = cx.execute('PRAGMA user_version').fetchone()[0]
        if version != 2:
            raise Problem(409, 'ledger_schema_mismatch', '费用账本版本不匹配，拒绝真实模型调用。')
        tables = {
            row[0] for row in cx.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        }
        if not REQUIRED_LEDGER_TABLES <= tables:
            raise Problem(409, 'ledger_missing_tables', '费用账本表不完整，拒绝真实模型调用。')
    except Problem:
        raise
    except Exception:
        raise Problem(409, 'ledger_corrupted', '费用账本无法读取或已损坏，拒绝真实模型调用。') from None


def ensure_campaign_quota(cx, cfg, *, campaign_id, max_attempts=CAMPAIGN_MAX_ATTEMPTS_CEILING,
                          budget_micro=CAMPAIGN_BUDGET_MICRO_CEILING):
    """Persistently bind the live campaign authorization scope (provider, endpoint, model, price, max attempts, budget).

    Once bound in the ledger, repeated runs or restarts cannot switch models/endpoints or raise limits.
    Closed historical campaigns are unconditionally rejected.
    """
    if campaign_id in CLOSED_CAMPAIGN_IDS:
        raise Problem(409, 'campaign_permanently_closed', f'历史联调批次 {campaign_id} 已永久关闭，禁止继续真实出站调用。')
    ensure_tables(cx)
    verify_ledger_integrity(cx)
    if not isinstance(max_attempts, int) or not 1 <= max_attempts <= CAMPAIGN_MAX_ATTEMPTS_CEILING:
        raise Problem(409, 'invalid_campaign_quota', '联调尝试次数上限超出本次授权范围。')
    if not isinstance(budget_micro, int) or not 1 <= budget_micro <= CAMPAIGN_BUDGET_MICRO_CEILING:
        raise Problem(409, 'invalid_campaign_quota', '联调费用预算超出本次授权范围（0.20 元）。')
    if budget_micro > cfg.total or budget_micro > cfg.daily:
        raise Problem(409, 'live_config_mismatch', '应用预算配置高于本次联调授权上限，拒绝调用。')

    row = cx.execute('SELECT * FROM model_live_quota WHERE id=1').fetchone()
    if row is None:
        cx.execute(
            """INSERT INTO model_live_quota
               (id, campaign_id, provider, dialect, endpoint, model, price_version, binding,
                max_attempts, budget_micro, created_at)
               VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                campaign_id, cfg.provider, cfg.dialect, cfg.endpoint, cfg.model,
                cfg.price_version, cfg.binding(), max_attempts, budget_micro, now(),
            ),
        )
        return cx.execute('SELECT * FROM model_live_quota WHERE id=1').fetchone()

    expected = (
        row['campaign_id'], row['provider'], row['dialect'], row['endpoint'],
        row['model'], row['price_version'], row['binding'],
    )
    actual = (
        campaign_id, cfg.provider, cfg.dialect, cfg.endpoint,
        cfg.model, cfg.price_version, cfg.binding(),
    )
    if expected != actual or max_attempts > row['max_attempts'] or budget_micro > row['budget_micro']:
        raise Problem(409, 'live_config_mismatch', '当前联调配置或额度与既有账本不一致，拒绝真实调用。')
    return row


def ensure_campaign_lineage(cx, lineage: dict):
    """Persistently record and verify auditable inheritance from a closed prior live batch."""
    ensure_tables(cx)
    row = cx.execute('SELECT * FROM model_campaign_lineage WHERE id=1').fetchone()
    fields = (
        'campaign_id', 'parent_campaign_id', 'parent_db_name', 'parent_binding',
        'parent_attempts_used', 'parent_committed_micro',
        'combined_attempts_limit', 'combined_budget_micro',
        'inherited_max_attempts', 'inherited_budget_micro',
    )
    if row is None:
        cx.execute(
            """INSERT INTO model_campaign_lineage
               (id, campaign_id, parent_campaign_id, parent_db_name, parent_binding,
                parent_attempts_used, parent_committed_micro,
                combined_attempts_limit, combined_budget_micro,
                inherited_max_attempts, inherited_budget_micro, verified_at)
               VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            tuple(lineage[k] for k in fields) + (lineage.get('verified_at') or now(),),
        )
        return dict(cx.execute('SELECT * FROM model_campaign_lineage WHERE id=1').fetchone())
    stored = tuple(row[k] for k in fields)
    incoming = tuple(lineage[k] for k in fields)
    if stored != incoming:
        raise Problem(409, 'lineage_mismatch', '批次授权继承记录与既有账本不一致，拒绝真实调用。')
    return dict(row)


def claim_outbound_attempt(cx, cfg, *, campaign_id, stage, sample_id, kind, task_id,
                           reserved_micro, max_attempts=CAMPAIGN_MAX_ATTEMPTS_CEILING,
                           budget_micro=CAMPAIGN_BUDGET_MICRO_CEILING):
    """Atomically and durably occupy one outbound attempt slot BEFORE any network I/O begins.

    Every attempt (succeeded, failed, timeout, connect error, or crashed mid-flight) stays permanently
    counted so restarts, crashes, or repeated runs can never reset the authorized attempt quota.
    """
    quota = ensure_campaign_quota(
        cx, cfg, campaign_id=campaign_id, max_attempts=max_attempts, budget_micro=budget_micro
    )
    if circuit(cx):
        raise Problem(409, 'model_circuit_open', '实时模型已熔断暂停，请核对费用账本。')
    if active_cooldown(cx):
        raise Problem(409, 'model_cooldown', '实时模型处于短暂冷却期，拒绝发起新请求。')

    attempts_used = cx.execute('SELECT count(*) FROM model_outbound_attempt').fetchone()[0]
    if attempts_used >= quota['max_attempts']:
        raise Problem(409, 'outbound_attempt_limit_reached', '已达到本次授权的累计出站尝试次数上限，拒绝继续调用。')

    # Account for all committed model_cost plus any crashed/unlinked dispatched attempts.
    cost_committed = committed(cx)
    unlinked_committed = cx.execute("""
        SELECT coalesce(sum(a.reserved_micro), 0)
        FROM model_outbound_attempt a
        WHERE a.status IN ('dispatched', 'unknown')
          AND (a.task_id IS NULL OR NOT EXISTS (SELECT 1 FROM model_cost c WHERE c.task = a.task_id))
    """).fetchone()[0]
    already_reserved_in_cost = bool(
        task_id and cx.execute('SELECT 1 FROM model_cost WHERE task=?', (task_id,)).fetchone()
    )
    projected = cost_committed + unlinked_committed + (0 if already_reserved_in_cost else reserved_micro)
    if projected > quota['budget_micro'] or projected > cfg.total:
        raise Problem(409, 'model_budget_exhausted', '累计占用费用将超出本次联调授权预算上限（0.20 元）。')

    attempt_id = uid()
    cx.execute(
        """INSERT INTO model_outbound_attempt
           (attempt_id, campaign_id, stage, sample_id, kind, task_id, binding,
            reserved_micro, status, started_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'dispatched', ?)""",
        (attempt_id, campaign_id, stage, sample_id, kind, task_id, cfg.binding(), reserved_micro, now()),
    )
    return attempt_id


def finalize_outbound_attempt(cx, attempt_id, outcome, cfg):
    """Record terminal outcome for an already-claimed outbound attempt without ever deleting or resetting it."""
    usage = getattr(outcome, 'usage', None)
    sent = getattr(outcome, 'sent', True)
    error = getattr(outcome, 'error', None)
    estimated = cfg.price(usage.input_tokens, usage.output_tokens, usage.reasoning_tokens) if usage else None
    if outcome.raw is not None and not error and usage is not None:
        status = 'succeeded'
    elif sent and usage is None:
        status = 'unknown'
    else:
        status = 'failed'
    cx.execute(
        """UPDATE model_outbound_attempt
           SET status=?, http_status=?, outcome_error=?, actual_model=?, request_id=?,
               duration_ms=?, input_tokens=?, output_tokens=?, reasoning_tokens=?,
               estimated_micro=?, finished_at=?
           WHERE attempt_id=?""",
        (
            status,
            getattr(outcome, 'http_status', None),
            error,
            getattr(outcome, 'model', None),
            getattr(outcome, 'request_id', None),
            getattr(outcome, 'duration_ms', None),
            usage.input_tokens if usage else None,
            usage.output_tokens if usage else None,
            usage.reasoning_tokens if usage else None,
            estimated,
            now(),
            attempt_id,
        ),
    )


def campaign_summary(cx):
    """Return a strictly non-secret summary of persistent live campaign quota, attempts and smoke gate state."""
    ensure_tables(cx)
    quota_row = cx.execute('SELECT * FROM model_live_quota WHERE id=1').fetchone()
    quota = dict(quota_row) if quota_row else None
    rows = [
        dict(r) for r in cx.execute('SELECT * FROM model_outbound_attempt ORDER BY seq').fetchall()
    ]
    by_stage = {'smoke': 0, 'eval': 0, 'product': 0}
    by_status = {'dispatched': 0, 'succeeded': 0, 'failed': 0, 'unknown': 0}
    total_input = total_output = total_reasoning = total_estimated_micro = 0
    for r in rows:
        by_stage[r['stage']] = by_stage.get(r['stage'], 0) + 1
        by_status[r['status']] = by_status.get(r['status'], 0) + 1
        if r['input_tokens'] is not None:
            total_input += r['input_tokens']
        if r['output_tokens'] is not None:
            total_output += r['output_tokens']
        if r['reasoning_tokens'] is not None:
            total_reasoning += r['reasoning_tokens']
        if r['estimated_micro'] is not None:
            total_estimated_micro += r['estimated_micro']

    smoke_rows = [r for r in rows if r['stage'] == 'smoke']
    smoke_kinds = {r['kind'] for r in smoke_rows if r['status'] == 'succeeded' and not r['outcome_error']}
    allowed_models = (quota['model'],) if quota else ()
    smoke_model_ok = bool(smoke_rows) and all(
        r['actual_model'] and (not allowed_models or r['actual_model'] in allowed_models)
        for r in smoke_rows
    )
    smoke_non_thinking_ok = bool(smoke_rows) and all(
        r['reasoning_tokens'] in (None, 0) for r in smoke_rows
    )
    smoke_usage_ok = bool(smoke_rows) and all(
        (r['input_tokens'] or 0) > 0 and (r['output_tokens'] or 0) > 0 for r in smoke_rows
    )
    smoke_passed = (
        len(smoke_rows) == 2
        and all(r['status'] == 'succeeded' and not r['outcome_error'] for r in smoke_rows)
        and smoke_kinds == {'evaluation', 'draft'}
        and smoke_model_ok
        and smoke_non_thinking_ok
        and smoke_usage_ok
        and circuit(cx) is None
        and active_cooldown(cx) is None
    )
    max_attempts = quota['max_attempts'] if quota else CAMPAIGN_MAX_ATTEMPTS_CEILING
    budget_micro = quota['budget_micro'] if quota else CAMPAIGN_BUDGET_MICRO_CEILING
    used_micro = committed(cx)
    lineage_row = cx.execute('SELECT * FROM model_campaign_lineage WHERE id=1').fetchone()
    lineage = dict(lineage_row) if lineage_row else None
    combined = None
    if lineage:
        combined_attempts_used = lineage['parent_attempts_used'] + len(rows)
        combined_committed_micro = lineage['parent_committed_micro'] + used_micro
        combined_estimated_micro = lineage['parent_committed_micro'] + total_estimated_micro
        combined = {
            'parent_campaign_id': lineage['parent_campaign_id'],
            'parent_attempts_used': lineage['parent_attempts_used'],
            'parent_committed_micro': lineage['parent_committed_micro'],
            'attempts_used': combined_attempts_used,
            'attempts_limit': lineage['combined_attempts_limit'],
            'attempts_remaining': max(0, lineage['combined_attempts_limit'] - combined_attempts_used),
            'committed_micro': combined_committed_micro,
            'committed_yuan': combined_committed_micro / 1_000_000,
            'estimated_total_micro': combined_estimated_micro,
            'estimated_total_yuan': combined_estimated_micro / 1_000_000,
            'budget_limit_micro': lineage['combined_budget_micro'],
            'budget_limit_yuan': lineage['combined_budget_micro'] / 1_000_000,
        }
    return {
        'quota': quota,
        'lineage': lineage,
        'combined': combined,
        'attempts_used': len(rows),
        'attempts_limit': max_attempts,
        'attempts_remaining': max(0, max_attempts - len(rows)),
        'by_stage': by_stage,
        'by_status': by_status,
        'smoke_passed': smoke_passed,
        'committed_micro': used_micro,
        'committed_yuan': used_micro / 1_000_000,
        'budget_limit_micro': budget_micro,
        'budget_limit_yuan': budget_micro / 1_000_000,
        'estimated_total_micro': total_estimated_micro,
        'estimated_total_yuan': total_estimated_micro / 1_000_000,
        'tokens': {
            'input_tokens': total_input,
            'output_tokens': total_output,
            'reasoning_tokens': total_reasoning,
        },
        'breaker': circuit(cx),
        'cooldown_until': active_cooldown(cx),
        'attempts': rows,
    }


# Dedicated volume only. Historical campaign functions and their ceilings are untouched.
PUBLIC_CAMPAIGN = 'v13_b_public_product'
LOCAL_PRODUCT_ATTEMPTS = 100
LOCAL_LIVE_ATTEMPTS = 12
LOCAL_LIVE_MICRO = 200_000


def local_ledger_error():
    return Problem(409, 'local_live_ledger_unavailable', '本地联调账本或独立出站存证不一致，已停止真实调用。')


def local_witness_path(cfg):
    return cfg.path.with_suffix('.outbound-witness')


def local_witness_line(values):
    return (digest(dump(list(values))) + '\n').encode('ascii')


def append_local_witness(file, line):
    file.write(line)
    file.flush()
    os.fsync(file.fileno())


def provision_local_campaign(cfg):
    """Explicit, offline, one-shot provisioning. A partial failure requires author review."""
    cfg.validate_local_campaign()
    cfg.path.parent.mkdir(parents=True, exist_ok=True)
    if any(path.exists() or path.is_symlink() for path in (
            cfg.path, local_witness_path(cfg), cfg.path.with_suffix('.worker-lock'),
            *(cfg.path.with_name(cfg.path.name + suffix) for suffix in ('-wal', '-shm', '-journal')))):
        raise local_ledger_error()
    with local_witness_path(cfg).open('xb') as witness:
        with cfg.path.open('xb'):
            pass
        db = Database(cfg.path)
        db.initialize()
        with db.transaction(True) as cx:
            quota = ensure_campaign_quota(
                cx, cfg.model, campaign_id=LOCAL_LIVE_CAMPAIGN,
                max_attempts=LOCAL_LIVE_ATTEMPTS, budget_micro=LOCAL_LIVE_MICRO,
            )
            append_local_witness(witness, local_witness_line(quota))


def check_local_campaign(cfg):
    cfg.validate_local_campaign()
    if not cfg.path.is_file() or cfg.path.is_symlink() or cfg.path.stat().st_nlink != 1:
        raise ValueError('V13-C1: local_live_ledger_unavailable')
    try:
        with closing(sqlite3.connect(cfg.path.as_uri() + '?mode=ro', uri=True)) as cx:
            cx.row_factory = sqlite3.Row
            cx.execute('BEGIN')
            verify_ledger_integrity(cx)
            verify_local_campaign(cx, cfg)
    except (OSError, sqlite3.Error, Problem):
        raise ValueError('V13-C1: local_live_ledger_unavailable') from None


def verify_local_campaign(cx, cfg):
    quota = cx.execute('SELECT * FROM model_live_quota WHERE id=1').fetchone()
    model = cfg.model
    expected = (LOCAL_LIVE_CAMPAIGN, model.provider, model.dialect, model.endpoint,
                model.model, model.price_version, model.binding(), LOCAL_LIVE_ATTEMPTS, LOCAL_LIVE_MICRO)
    keys = ('campaign_id', 'provider', 'dialect', 'endpoint', 'model', 'price_version',
            'binding', 'max_attempts', 'budget_micro')
    if not quota or tuple(quota[k] for k in keys) != expected:
        raise local_ledger_error()
    rows = cx.execute("""
        SELECT a.seq,a.attempt_id,a.task_id,a.reserved_micro,a.campaign_id,a.stage,a.kind,a.binding,
               c.reserved_micro AS cost_micro,c.binding AS cost_binding,c.scope,t.kind AS task_kind,
               t.posting,p.phase AS dispatch_phase
        FROM model_outbound_attempt a
        LEFT JOIN task t ON t.id=a.task_id
        LEFT JOIN model_cost c ON c.ws=t.ws AND c.task=t.id
        LEFT JOIN attempt p ON p.ws=t.ws AND p.task=t.id
        ORDER BY a.seq LIMIT 13
    """).fetchall()
    count = len(rows)
    total = sum(row['reserved_micro'] for row in rows)
    sequence = cx.execute("SELECT seq FROM sqlite_sequence WHERE name='model_outbound_attempt'").fetchone()
    if (count > LOCAL_LIVE_ATTEMPTS or total > LOCAL_LIVE_MICRO
            or count != (sequence[0] if sequence else 0)
            or len({row['task_id'] for row in rows}) != count
            or any((row['seq'], row['campaign_id'], row['stage'], row['binding'], row['scope'],
                    row['cost_binding'], row['cost_micro'], row['task_kind']) != (
                       seq, LOCAL_LIVE_CAMPAIGN, 'product', model.binding(), 'product',
                       row['binding'], row['reserved_micro'], row['kind'])
                   or row['dispatch_phase'] not in ('possibly_sent', 'response_saved')
                   for seq, row in enumerate(rows, 1))
            or cx.execute("""
                SELECT 1 FROM model_cost c JOIN attempt p ON p.ws=c.ws AND p.task=c.task
                WHERE c.scope!='product' OR (p.phase!='not_sent' AND NOT EXISTS (
                    SELECT 1 FROM model_outbound_attempt a WHERE a.task_id=c.task)) LIMIT 1
            """).fetchone()):
        raise local_ledger_error()
    witness = local_witness_path(cfg)
    expected_witness = local_witness_line(quota) + b''.join(local_witness_line(row[:8]) for row in rows)
    try:
        if witness.is_symlink() or witness.stat().st_nlink != 1:
            raise local_ledger_error()
        with witness.open('rb') as file:
            if file.read(len(expected_witness) + 1) != expected_witness:
                raise local_ledger_error()
    except OSError:
        raise local_ledger_error() from None
    return count, total


def local_allowance(cx, cfg, amount, task=None):
    count, total = verify_local_campaign(cx, cfg)
    queued, held = cx.execute("""
        SELECT count(*),coalesce(sum(c.reserved_micro),0)
        FROM model_cost c JOIN attempt p ON p.ws=c.ws AND p.task=c.task
        WHERE c.phase='reserved' AND p.phase='not_sent' AND (? IS NULL OR c.task!=?)
    """, (task, task)).fetchone()
    if count + queued >= LOCAL_LIVE_ATTEMPTS:
        raise Problem(409, 'outbound_attempt_limit_reached', '本批实时分析累计出站次数已用完。')
    if total + held + amount > LOCAL_LIVE_MICRO:
        raise Problem(409, 'model_budget_exhausted', '本批实时分析预占费用已达上限。')
    return count


def local_claim(cx, cfg, job, cost):
    """Run inside the same write transaction as the task's possibly-sent transition."""
    if (cost['scope'] != 'product' or cost['phase'] != 'reserved'
            or cx.execute('SELECT 1 FROM model_outbound_attempt WHERE task_id=?', (job['id'],)).fetchone()
            or cx.execute('PRAGMA synchronous').fetchone()[0] < 2):
        raise local_ledger_error()
    count = local_allowance(cx, cfg, cost['reserved_micro'], job['id'])
    attempt_id = claim_outbound_attempt(
        cx, cfg.model, campaign_id=LOCAL_LIVE_CAMPAIGN, stage='product', sample_id=job['posting'],
        kind=job['kind'], task_id=job['id'], reserved_micro=cost['reserved_micro'],
        max_attempts=LOCAL_LIVE_ATTEMPTS, budget_micro=LOCAL_LIVE_MICRO,
    )
    # Persist the separate high-water mark before committing SQLite. A crash between writes
    # leaves a mismatch and blocks future live dispatch rather than granting back an attempt.
    fields = (count + 1, attempt_id, job['id'], cost['reserved_micro'], LOCAL_LIVE_CAMPAIGN,
              'product', job['kind'], cost['binding'])
    with local_witness_path(cfg).open('r+b') as file:
        file.seek(0, os.SEEK_END)
        append_local_witness(file, local_witness_line(fields))


def provision_public(cx, cfg):
    cx.execute('INSERT INTO model_live_quota VALUES (?,?,?,?,?,?,?,?,?,?,?)',
               (1, PUBLIC_CAMPAIGN, 'public-product', '-', '-', '-', '-', cfg.deployment_id,
                cfg.public_attempts, cfg.public_micro, now()))


def verify_public(cx, cfg):
    quota = cx.execute('SELECT * FROM model_live_quota WHERE id=1').fetchone()
    if not quota or (quota['campaign_id'], quota['binding'], quota['max_attempts'], quota['budget_micro']) != (
            PUBLIC_CAMPAIGN, cfg.deployment_id, cfg.public_attempts, cfg.public_micro):
        raise Problem(409, 'public_ledger_unavailable', '公网额度账本不可用。')
    count, maximum, mismatched = cx.execute("""
        SELECT count(*),coalesce(max(seq),0),
        count(CASE WHEN campaign_id!=? OR stage!='product' OR kind!='evaluation' THEN 1 END)
        FROM model_outbound_attempt
    """, (PUBLIC_CAMPAIGN,)).fetchone()
    sequence = cx.execute("SELECT seq FROM sqlite_sequence WHERE name='model_outbound_attempt'").fetchone()
    if mismatched or count != maximum or maximum != (sequence[0] if sequence else 0):
        raise Problem(409, 'public_ledger_unavailable', '公网额度账本不可用。')


def public_allowance(cx, cfg, ws, amount=0, ip_bucket='', task=None):
    verify_public(cx, cfg)
    current = datetime.now(UTC)
    today = current.date().isoformat()
    last_hour = (current - timedelta(hours=1)).isoformat()
    attempt_count, total, daily, session, frequent = cx.execute("""
        SELECT count(*),coalesce(sum(a.reserved_micro),0),
          coalesce(sum(CASE WHEN substr(a.started_at,1,10)=? THEN a.reserved_micro ELSE 0 END),0),
          count(CASE WHEN t.ws=? THEN 1 END),
          count(CASE WHEN a.started_at>=? AND (?='' OR a.sample_id=?) THEN 1 END)
        FROM model_outbound_attempt a LEFT JOIN task t ON t.id=a.task_id
    """, (today, ws, last_hour, ip_bucket, 'inventory-v1:' + ip_bucket)).fetchone()
    queued, held, visitor_held = cx.execute("""
        SELECT count(*),coalesce(sum(c.reserved_micro),0),count(CASE WHEN c.ws=? THEN 1 END)
        FROM model_cost c JOIN attempt a ON c.ws=a.ws AND c.task=a.task
        WHERE c.phase='reserved' AND a.phase='not_sent' AND (? IS NULL OR c.task!=?)
    """, (ws, task, task)).fetchone()
    remaining = min(cfg.public_attempts - attempt_count - queued, cfg.model.session_limit - session - visitor_held)
    if amount and (remaining <= 0 or total + held + amount > min(cfg.public_micro, cfg.model.total)
                   or daily + held + amount > cfg.model.daily):
        raise Problem(409, 'model_budget_exhausted', '实时分析额度已用完，可继续体验本地模拟。')
    if amount and frequent >= (4 if ip_bucket else 2):
        raise Problem(429, 'model_rate_limit', '实时分析暂达频率上限，请稍后再试。')
    return {'remaining': max(0, remaining), 'committed_micro': total + held}


def public_claim(cx, cfg, cost, ip_bucket):
    if cost['phase'] != 'reserved' or cx.execute(
            'SELECT 1 FROM model_outbound_attempt WHERE task_id=?', (cost['task'],)).fetchone():
        raise Problem(409, 'dispatch_already_claimed', '本次分析已处理。')
    public_allowance(cx, cfg, cost['ws'], cost['reserved_micro'], ip_bucket, cost['task'])
    cx.execute("""
        INSERT INTO model_outbound_attempt
          (attempt_id,campaign_id,stage,sample_id,kind,task_id,binding,reserved_micro,status,started_at)
        VALUES (?,?, 'product',?, 'evaluation',?,?,?, 'unknown',?)
    """, (uid(), PUBLIC_CAMPAIGN, 'inventory-v1:' + ip_bucket, cost['task'], cost['binding'],
          cost['reserved_micro'], now()))


def row_for(cx, ws, task):
    return cx.execute('SELECT * FROM model_cost WHERE ws=? AND task=?', (ws, task)).fetchone()


def circuit(cx):
    row = cx.execute('SELECT reason FROM model_breaker WHERE id=1').fetchone()
    return row['reason'] if row else None


def trip(cx, reason):
    cx.execute('INSERT OR IGNORE INTO model_breaker VALUES (1,?,?)', (reason, now()))


def guard_state(cx):
    ensure_tables(cx)
    row = cx.execute('SELECT consecutive_failures, last_error, cooldown_until, updated FROM model_guard WHERE id=1').fetchone()
    if not row:
        return {'consecutive_failures': 0, 'last_error': None, 'cooldown_until': None}
    return {
        'consecutive_failures': row['consecutive_failures'],
        'last_error': row['last_error'],
        'cooldown_until': row['cooldown_until'],
    }


def active_cooldown(cx, current_iso=None):
    state = guard_state(cx)
    until = state['cooldown_until']
    if not until:
        return None
    ref = datetime.fromisoformat(current_iso or now())
    target = datetime.fromisoformat(until)
    if target > ref:
        return until
    return None


def reset_guard(cx):
    ensure_tables(cx)
    cx.execute('DELETE FROM model_guard WHERE id=1')


def record_transient_failure(cx, reason):
    """Track consecutive transient faults: single fault does not brick the site;
    2nd consecutive fault applies a bounded cooldown; 3rd trips the hard breaker."""
    ensure_tables(cx)
    current = guard_state(cx)
    count = current['consecutive_failures'] + 1
    stamp = now()
    cooldown_until = None
    if count >= HARD_TRIP_AFTER_FAILURES:
        trip(cx, 'consecutive_provider_failures')
    elif reason == 'provider_rate_limit' or count >= COOLDOWN_AFTER_FAILURES:
        seconds = RATE_LIMIT_COOLDOWN_SECONDS if (reason == 'provider_rate_limit' and count == 1) else COOLDOWN_SECONDS
        until_dt = datetime.fromisoformat(stamp) + timedelta(seconds=seconds)
        cooldown_until = until_dt.astimezone(UTC).isoformat(timespec='microseconds')
    cx.execute("""
        INSERT INTO model_guard(id, consecutive_failures, last_error, cooldown_until, updated)
        VALUES (1, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            consecutive_failures=excluded.consecutive_failures,
            last_error=excluded.last_error,
            cooldown_until=excluded.cooldown_until,
            updated=excluded.updated
    """, (count, reason, cooldown_until, stamp))
    return count, cooldown_until


def committed(cx, where='1', args=()):
    return cx.execute(f"""SELECT coalesce(sum(CASE phase WHEN 'settled' THEN billed_micro
        WHEN 'released' THEN 0 ELSE reserved_micro END),0) FROM model_cost WHERE {where}""", args).fetchone()[0]


def reserve(cx, cfg, ws, task, kind, wire, meta, scope='product'):
    if circuit(cx):
        raise Problem(409, 'model_circuit_open', '实时模型已暂停，请核对费用账本。')
    if active_cooldown(cx):
        raise Problem(409, 'model_cooldown', '实时模型短暂冷却中，请稍后再试。')
    who = cx.execute('SELECT session_digest FROM workspace WHERE id=?', (ws,)).fetchone()[0]
    day = now()[:10]
    bound = cfg.input_bound(wire)
    amount = cfg.price(bound, cfg.max_output)
    count = cx.execute('''SELECT count(*) FROM model_cost c JOIN task t ON c.ws=t.ws AND c.task=t.id
                          WHERE c.session_digest=? AND t.kind=? AND c.phase!='released' ''', (who, kind)).fetchone()[0]
    if scope == 'product' and cx.execute('''
            SELECT count(*) FROM model_cost c JOIN attempt a ON c.ws=a.ws AND c.task=a.task
            WHERE c.scope='product' AND (c.phase!='released' OR a.phase!='not_sent')
            ''').fetchone()[0] >= LOCAL_PRODUCT_ATTEMPTS:
        raise Problem(409, 'model_budget_exhausted', '实时模型次数已用完。')
    if (committed(cx) + amount > cfg.total
            or committed(cx, 'day=?', (day,)) + amount > cfg.daily
            or scope == 'eval' and committed(cx, "scope='eval'") + amount > cfg.evaluation_limit
            or count >= cfg.session_limit):
        raise Problem(409, 'model_budget_exhausted', '实时模型额度已用完。')
    cx.execute('INSERT INTO model_cost VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
               (ws, task, day, who, scope, 'reserved', amount, None, cfg.binding(), bound, cfg.max_output, dump(meta)))


def pre_dispatch(cx, cfg, row):
    if cfg is None or cfg.binding() != row['binding']:
        raise Problem(409, 'model_config_changed', '实时模型配置发生变化，请重新确认。')
    if circuit(cx):
        raise Problem(409, 'model_circuit_open', '实时模型已暂停，请核对费用账本。')
    if active_cooldown(cx):
        raise Problem(409, 'model_cooldown', '实时模型短暂冷却中，请稍后再试。')
    day = now()[:10]
    if row['day'] != day:
        if committed(cx, 'day=?', (day,)) + row['reserved_micro'] > cfg.daily:
            raise Problem(409, 'model_budget_exhausted', '实时模型日额度已用完。')
        cx.execute('UPDATE model_cost SET day=? WHERE ws=? AND task=?', (day, row['ws'], row['task']))


def transition(cx, ws, task, phase):
    cx.execute("UPDATE model_cost SET phase=? WHERE ws=? AND task=? AND phase='reserved'",
               (phase, ws, task))


def settle(cx, cfg, row, outcome, *, cancelled=False, retain_dispatched=False):
    """Only runs once for a task. An estimate is never represented as an invoice."""
    if row['phase'] != ('unknown' if cancelled else 'reserved'):
        return row['phase'], None
    usage = outcome.usage
    sent = getattr(outcome, 'sent', True)
    http_status = getattr(outcome, 'http_status', None)
    metadata = json.loads(row['metadata']) | {
        'actual_model': outcome.model,
        'provider_request_id': outcome.request_id,
        'duration_ms': outcome.duration_ms,
        'http_status': http_status,
        'sent': sent,
        'usage': asdict(usage) if usage else None,
        'provider_error': outcome.error,
        'invoice_micro': None,
    }
    estimated = cfg.price(usage.input_tokens, usage.output_tokens, usage.reasoning_tokens) if usage else None
    metadata['estimated_micro'] = estimated

    # Case 1: Provably not sent before TCP/TLS or endpoint rejected.
    if not retain_dispatched and (not sent or outcome.error in NOT_SENT_ERRORS):
        phase = 'released'
        estimated = None
        metadata['estimated_micro'] = None
        if outcome.error in HARD_TRIP_ERRORS:
            trip(cx, outcome.error)
            metadata['anomaly'] = outcome.error
        else:
            record_transient_failure(cx, outcome.error or 'provider_not_sent')
    # Case 2: Request may have been sent, no valid usage returned.
    elif not usage:
        phase = 'unknown'
        if outcome.error in HARD_TRIP_ERRORS:
            trip(cx, outcome.error)
            metadata['anomaly'] = outcome.error
        else:
            record_transient_failure(cx, outcome.error or 'usage_unknown')
    # Case 3: Valid usage returned.
    else:
        phase = 'settled'
        if (estimated > row['reserved_micro']
                or usage.input_tokens > row['input_bound']
                or usage.output_tokens > row['output_bound']
                or outcome.error in ('provider_model_mismatch', 'provider_secret_echo')):
            trip(cx, 'quote_or_model_mismatch')
            metadata['anomaly'] = 'quote_or_model_mismatch'
        elif outcome.error in HARD_TRIP_ERRORS:
            trip(cx, outcome.error)
            metadata['anomaly'] = outcome.error
        elif outcome.error:
            record_transient_failure(cx, outcome.error)
        else:
            reset_guard(cx)

    cx.execute("""UPDATE model_cost SET phase=?,billed_micro=?,metadata=?
                  WHERE ws=? AND task=? AND phase=?""",
               (phase, estimated, dump(metadata), row['ws'], row['task'], row['phase']))
    return phase, metadata.get('anomaly')


def view(row):
    meta = json.loads(row['metadata'])
    amounts = {'reserve': row['reserved_micro']}
    estimated = meta.get('estimated_micro', row['billed_micro'])
    if row['phase'] == 'settled':
        amounts |= {'release': row['reserved_micro'], 'settle': row['billed_micro']}
    elif row['phase'] == 'released':
        amounts['release'] = row['reserved_micro']
    elif row['phase'] == 'unknown':
        amounts['unknown'] = row['reserved_micro']
    return {
        'unit': 'cny_micro',
        'real_yuan': None,
        'entries': amounts,
        'estimated_yuan': None if estimated is None else estimated / 1_000_000,
        'phase': row['phase'],
        'metadata': meta,
    }


def reconcile_invoice(cx, task, confirmed_micro, reference):
    rows = cx.execute('SELECT * FROM model_cost WHERE task=?', (task,)).fetchall()
    if len(rows) != 1 or rows[0]['phase'] not in ('unknown', 'settled'):
        raise ValueError('model task must have a terminal charge or unresolved cost')
    row = rows[0]
    meta = json.loads(row['metadata'])
    prior = meta.get('invoice_micro')
    if prior is not None:
        if (prior, meta.get('invoice_reference')) != (confirmed_micro, reference):
            raise ValueError('an invoice was already recorded on this task')
        return view(row)
    meta.update(
        invoice_micro=confirmed_micro,
        invoice_reference=reference,
        invoice_verified_at=now(),
        estimated_micro=meta.get('estimated_micro', row['billed_micro']),
    )
    cx.execute("UPDATE model_cost SET phase='settled', billed_micro=?,metadata=? WHERE ws=? AND task=?",
               (confirmed_micro, dump(meta), row['ws'], task))
    if confirmed_micro > row['reserved_micro']:
        trip(cx, 'invoice_exceeds_reservation')
    return view(row_for(cx, row['ws'], task))


def reopen_after_reconciliation(cx):
    if cx.execute("SELECT 1 FROM model_cost WHERE phase IN ('reserved','unknown')").fetchone():
        raise ValueError('resolve pending or uncertain model costs before reopening')
    cx.execute('DELETE FROM model_breaker WHERE id=1')
    reset_guard(cx)
