"""Bounded chat-completions transport. No tools, redirects, retry, proxy hijack or profile export."""
from dataclasses import dataclass
from http.client import HTTPSConnection, HTTPException
import json
from queue import Empty, Queue
import re
import ssl
from threading import Event, Thread
from time import monotonic
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field
from core.contracts import StrictContract
from app.db import digest, dump
from app.extraction import CandidateAnchor, FIELD_MEANINGS, FieldCandidate, LIVE_CONTRACT
from app.model_settings import is_approved_live_endpoint
from app.quarantine import detect_control_instruction, quarantine_jd
from app.secret_guard import contains_secret
from . import model_prompts as prompts

MAX_RESPONSE_BYTES = 256_000
CONNECT_TIMEOUT = 5
READ_TIMEOUT = 25
TOTAL_TIMEOUT = 40
IDENTIFIER = re.compile(r'[A-Za-z0-9_.:/-]{1,120}')

DraftStrategy = Literal[
    'direct_match',
    'transferable',
    'multi_experience',
    'clarify_info',
    'sincere_interest',
    'priorities',
    'deliverable',
    'general',
]
OpeningStyle = Literal['direct', 'warm', 'concise']


class SemanticOutput(StrictContract):
    fields: list[FieldCandidate] = Field(min_length=1, max_length=40)
    evidence: list[CandidateAnchor] = Field(max_length=40)


class DraftChoice(StrictContract):
    jd_excerpt: str | None = Field(max_length=160)
    fact_ids: list[str] = Field(max_length=2)
    strategy: DraftStrategy
    opening_style: OpeningStyle = 'direct'


@dataclass(frozen=True)
class Usage:
    input_tokens: int
    output_tokens: int
    reasoning_tokens: int | None


@dataclass(frozen=True)
class Outcome:
    raw: str | None = None
    error: str | None = None
    usage: Usage | None = None
    request_id: str | None = None
    model: str | None = None
    duration_ms: int = 0
    sent: bool = True
    http_status: int | None = None
    normalization_notes: tuple[str, ...] = ()


def json_object(data):
    def pairs(values):
        result = dict(values)
        if len(result) != len(values):
            raise ValueError('duplicate JSON key')
        return result

    def invalid(_):
        raise ValueError('invalid JSON constant')

    obj = json.loads(data, object_pairs_hook=pairs, parse_constant=invalid)
    if not isinstance(obj, dict):
        raise ValueError('expected a JSON object')
    return obj


def usage_from(body):
    usage = body.get('usage')
    if not isinstance(usage, dict):
        return None
    count_in, count_out = usage.get('prompt_tokens'), usage.get('completion_tokens')
    details = usage.get('completion_tokens_details')
    count_think = details.get('reasoning_tokens') if isinstance(details, dict) else None
    if any(type(n) is not int or not 0 <= n <= 10_000_000 for n in (count_in, count_out)):
        return None
    if count_think is not None and (type(count_think) is not int or not 0 <= count_think <= count_out):
        return None
    total = usage.get('total_tokens', count_in + count_out)
    if type(total) is not int or total != count_in + count_out:
        return None
    return Usage(count_in, count_out, count_think)


def https_transport(
    url,
    headers,
    body,
    *,
    dialect=None,
    connect_timeout=CONNECT_TIMEOUT,
    read_timeout=READ_TIMEOUT,
    total_timeout=TOTAL_TIMEOUT,
    connection_factory=None,
):
    """Direct TLS transport to approved official endpoints only.

    - Re-validates fixed HTTPS host/path whitelist before opening any socket.
    - Ignores HTTP_PROXY/HTTPS_PROXY environment variables by connecting directly.
    - Never follows HTTP 3xx redirects.
    - Enforces TLS certificate verification via ssl.create_default_context().
    - Caps connect, per-read (25s), total (40s) and response size (256 KB).
    - Never reads or returns error response bodies on non-200 status.

    Status sentinel codes:
      -2: endpoint rejected before connect (definitely not sent)
      -3: connect failed before sending request (definitely not sent)
      -5: TLS handshake/certificate error before sending (definitely not sent)
      -4: HTTP 3xx redirect blocked (sent, never followed)
      -1: network/protocol error after send started (sent, outcome unknown)
       0: timeout (sent or deadline reached, outcome unknown)
    """
    if not is_approved_live_endpoint(url, dialect):
        return -2, b''

    queue = Queue(maxsize=1)
    deadline = monotonic() + total_timeout
    expired = Event()
    holder = []

    def make_connection(parsed, timeout):
        if connection_factory is not None:
            return connection_factory(parsed.hostname, parsed.port or 443, timeout, ssl.create_default_context())
        return HTTPSConnection(
            parsed.hostname,
            parsed.port or 443,
            timeout=timeout,
            context=ssl.create_default_context(),
        )

    def fetch():
        parsed = urlsplit(url)
        remaining = deadline - monotonic()
        if expired.is_set() or remaining <= 0:
            queue.put((-3, b''))
            return
        connection = make_connection(parsed, min(connect_timeout, remaining))
        holder.append(connection)
        request_started = False
        try:
            connection.connect()
            remaining = deadline - monotonic()
            if expired.is_set() or remaining <= 0:
                queue.put((-3, b''))
                return
            if getattr(connection, 'sock', None) is not None:
                connection.sock.settimeout(min(read_timeout, remaining))
            request_started = True
            connection.request('POST', parsed.path, body=body, headers=headers)
            response = connection.getresponse()
            if 300 <= response.status < 400:
                queue.put((-4, b''))
                return
            if response.status != 200:
                # Never read/retain vendor error bodies that could echo sensitive data.
                queue.put((response.status, b''))
                return
            content = bytearray()
            while len(content) <= MAX_RESPONSE_BYTES:
                remaining = deadline - monotonic()
                if expired.is_set() or remaining <= 0:
                    raise TimeoutError
                if getattr(connection, 'sock', None) is not None:
                    connection.sock.settimeout(min(read_timeout, remaining))
                chunk = response.read1(min(16_384, MAX_RESPONSE_BYTES + 1 - len(content)))
                if not chunk:
                    break
                content.extend(chunk)
            queue.put((response.status, bytes(content)))
        except ssl.SSLError:
            queue.put((-5 if not request_started else -1, b''))
        except TimeoutError:
            queue.put((-3 if not request_started else 0, b''))
        except (OSError, HTTPException, ValueError):
            queue.put((-3 if not request_started else -1, b''))
        finally:
            try:
                connection.close()
            except Exception:
                pass

    Thread(target=fetch, daemon=True, name='jobpilot-https').start()
    try:
        return queue.get(timeout=total_timeout)
    except Empty:
        expired.set()
        if holder:
            try:
                holder[0].close()
            except Exception:
                pass
        return 0, b''


def prompt_version(kind):
    return prompts.EXTRACTION_VERSION if kind == 'evaluation' else prompts.DRAFT_VERSION


def model_data(kind, payload):
    q_report = quarantine_jd(payload['jd'])
    if q_report.quarantined and not q_report.isolable:
        raise ValueError('prompt_injection_unisolable')
    data = {'jd': q_report.safe_text if q_report.quarantined else payload['jd']}
    if kind == 'draft':
        safe_facts = []
        for i, fact in enumerate(payload['facts'], 1):
            if detect_control_instruction(fact['text']):
                raise ValueError('draft_malicious_fact')
            safe_facts.append({'id': f'f{i}', 'text': fact['text']})
        data['facts'] = safe_facts
    return data


def _safe_identifier(value, secret):
    if not isinstance(value, str):
        return None, False
    leaked, _ = contains_secret(value, secret)
    if leaked:
        return None, True
    if not IDENTIFIER.fullmatch(value):
        return None, False
    return value, False


def _normalize_semantic_payload(parsed, jd_text: str, *, audit_log: list[str] | None = None):
    """Lossless, strictly bounded structural cleanup for real OpenAI-compatible JSON outputs.

    Allowed lossless normalizations:
    - Maps schema container slip field='deliverable' (ONLY when meaning='deliverable') -> field='duties'.
    - Clears residual schema-valid `meaning` ONLY when `state='unknown'` AND `evidence_id` is explicitly None
      (no evidence claim attached), logging a sanitized audit reason without turning unknown into not_required.
    - Drops miscounted integer (start, end) offsets to (None, None) so downstream deterministic literal
      matching verifies exact spans (duplicate spans still fail closed as ambiguous_span).
    - Strips trailing sentence-ending punctuation (。！？；;) from quotes ONLY when the stripped substring
      is verbatim in jd_text (and adjusts end accordingly when offsets were exact).
    - Clones shared evidence_ids referenced by multiple fields into distinct c<N> entries.
    - Conservatively appends omitted canonical dimensions as state='unknown', meaning=None, evidence_id=None.

    Strict fail-closed boundaries (NEVER bypassed):
    - `state='unknown'` with non-None `evidence_id` or illegal `meaning`/field-meaning mismatch -> rejected.
    - Conflicting / duplicate evidence IDs in raw_evidence -> raises ValueError (rejected, never picks one).
    - Oversized fields or evidence (>40) -> NEVER truncated; left intact for SemanticOutput rejection.
    - Half-specified or non-integer offsets -> raises ValueError (rejected, never repaired).
    - Unreferenced orphan evidence anchors -> NEVER silently pruned; preserved for downstream rejection.
    - Extra unknown top-level/item keys -> preserved for StrictContract(extra='forbid') rejection.
    - Never rewrites semantic meaning, state, subject, negation, or invents text."""
    if not isinstance(parsed, dict):
        return parsed
    raw_fields = parsed.get('fields')
    raw_evidence = parsed.get('evidence')
    if not isinstance(raw_fields, list) or not isinstance(raw_evidence, list):
        return parsed

    ev_by_id = {}
    ordered_ev = []
    for item in raw_evidence:
        if not isinstance(item, dict):
            return parsed
        entry = dict(item)
        eid = entry.get('id')
        if isinstance(eid, str):
            if eid in ev_by_id:
                raise ValueError('duplicate_evidence_id')
        quote = entry.get('quote')
        if isinstance(quote, str):
            start, end = entry.get('start'), entry.get('end')
            if (start is None) != (end is None):
                raise ValueError('half_specified_span')
            if start is not None and (type(start) is not int or type(end) is not int):
                raise ValueError('invalid_span_type')
            valid_span = (
                type(start) is int and type(end) is int
                and 0 <= start < end <= len(jd_text)
                and jd_text[start:end] == quote
            )
            if valid_span:
                stripped = quote.rstrip('。！？；;')
                if len(stripped) >= 2 and stripped != quote:
                    entry['quote'] = stripped
                    entry['end'] = start + len(stripped)
            elif start is not None:
                # Miscounted integer offsets from LLM -> drop to None so deterministic resolve() runs.
                entry['start'] = None
                entry['end'] = None
                stripped = quote.strip().rstrip('。！？；;')
                if len(stripped) >= 2 and stripped in jd_text:
                    entry['quote'] = stripped
            else:
                stripped = quote.strip().rstrip('。！？；;')
                if len(stripped) >= 2 and stripped in jd_text:
                    entry['quote'] = stripped
        if isinstance(eid, str):
            ev_by_id[eid] = entry
        ordered_ev.append(entry)

    used_ids = set()
    next_num = 1
    while f'c{next_num}' in ev_by_id:
        next_num += 1

    norm_fields = []
    for item in raw_fields:
        if not isinstance(item, dict):
            return parsed
        f = dict(item)
        if f.get('field') == 'deliverable' and f.get('meaning') == 'deliverable':
            f['field'] = 'duties'
            if audit_log is not None:
                audit_log.append('mapped_field_deliverable_to_duties')
        if (
            f.get('state') == 'unknown'
            and f.get('evidence_id') is None
            and f.get('meaning') is not None
        ):
            fld_name = f.get('field')
            m_val = f.get('meaning')
            if isinstance(fld_name, str) and fld_name in FIELD_MEANINGS and isinstance(m_val, str) and m_val in FIELD_MEANINGS[fld_name]:
                f['meaning'] = None
                if audit_log is not None:
                    audit_log.append(f'cleared_unknown_residual_meaning:{fld_name}')
        eid = f.get('evidence_id')
        if f.get('state') != 'unknown' and isinstance(eid, str) and eid in ev_by_id:
            if eid in used_ids:
                while f'c{next_num}' in ev_by_id or f'c{next_num}' in used_ids:
                    next_num += 1
                new_id = f'c{next_num}'
                next_num += 1
                cloned = dict(ev_by_id[eid])
                cloned['id'] = new_id
                ev_by_id[new_id] = cloned
                ordered_ev.append(cloned)
                f['evidence_id'] = new_id
                used_ids.add(new_id)
                if audit_log is not None:
                    audit_log.append(f'cloned_shared_evidence_id:{eid}->{new_id}')
            else:
                used_ids.add(eid)
        norm_fields.append(f)

    # Ensure all 4 canonical dimensions are represented (missing dimensions -> conservative unknown).
    # Never truncate oversized lists and never drop unreferenced anchors or unknown top-level keys.
    if norm_fields:
        seen_fields = {f.get('field') for f in norm_fields if isinstance(f.get('field'), str)}
        for dim in ('duties', 'compensation', 'schedule', 'requirements'):
            if dim not in seen_fields:
                norm_fields.append({'field': dim, 'meaning': None, 'state': 'unknown', 'evidence_id': None})
                if audit_log is not None:
                    audit_log.append(f'padded_missing_dimension_unknown:{dim}')

    out = dict(parsed)
    out['fields'] = norm_fields
    out['evidence'] = ordered_ev
    return out


def _normalize_draft_payload(parsed, jd_text: str):
    if not isinstance(parsed, dict):
        return parsed
    out = dict(parsed)
    excerpt = out.get('jd_excerpt')
    if isinstance(excerpt, str):
        stripped = excerpt.strip().rstrip('。！？；;')
        if len(stripped) >= 4 and stripped in jd_text:
            out['jd_excerpt'] = stripped
    return out


class OpenAICompatible:
    mode = 'live'
    extraction_contract = LIVE_CONTRACT

    def __init__(self, settings, transport=https_transport):
        self.settings = settings
        self.transport = transport

    def prepare(self, kind, payload):
        prompt, schema = ((prompts.EXTRACTION, SemanticOutput) if kind == 'evaluation'
                          else (prompts.DRAFT, DraftChoice))
        user = dump(model_data(kind, payload))
        system = prompt + '\nJSON Schema:\n' + dump(schema.model_json_schema())
        dialect = {'dashscope': {'enable_thinking': False}, 'deepseek': {'thinking': {'type': 'disabled'}}}
        return dump({
            **dialect.get(self.settings.dialect, {}),
            'model': self.settings.model,
            'messages': [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}],
            'response_format': {'type': 'json_object'}, 'max_tokens': self.settings.max_output,
            'stream': False,
        }).encode('utf-8')

    def respond_prepared(self, kind, content, payload):
        started = monotonic()
        if not self.settings.api_key:
            return Outcome(error='provider_missing_key', duration_ms=0, sent=False)
        if self.transport is https_transport and not is_approved_live_endpoint(
            self.settings.endpoint, self.settings.dialect
        ):
            return Outcome(error='provider_endpoint_rejected', duration_ms=0, sent=False)

        headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': 'Bearer ' + self.settings.api_key,
        }
        if self.transport is https_transport:
            status, data = self.transport(self.settings.endpoint, headers, content, dialect=self.settings.dialect)
        else:
            status, data = self.transport(self.settings.endpoint, headers, content)

        duration_ms = round((monotonic() - started) * 1000)
        http_status = status if status > 0 else None
        meta = {'duration_ms': duration_ms, 'http_status': http_status}

        if status != 200:
            if status in (-2, -3, -5):
                code = {
                    -2: 'provider_endpoint_rejected',
                    -3: 'provider_connect_failed',
                    -5: 'provider_tls_error',
                }[status]
                return Outcome(error=code, sent=False, **meta)
            if status == -4:
                return Outcome(error='provider_redirect_blocked', sent=True, **meta)
            if status == 0:
                return Outcome(error='provider_timeout', sent=True, **meta)
            if status == -1:
                return Outcome(error='provider_network', sent=True, **meta)
            if status == 429:
                return Outcome(error='provider_rate_limit', sent=True, **meta)
            if status in (401, 403):
                return Outcome(error='provider_auth', sent=True, **meta)
            if 500 <= status <= 599:
                return Outcome(error='provider_http_5xx', sent=True, **meta)
            return Outcome(error='provider_http_error', sent=True, **meta)

        if len(data) > MAX_RESPONSE_BYTES:
            return Outcome(error='provider_response_limit', sent=True, **meta)
        try:
            body = json_object(data)
        except (ValueError, UnicodeError, RecursionError):
            return Outcome(error='provider_invalid_json', sent=True, **meta)

        safe_req_id, req_leaked = _safe_identifier(body.get('id'), self.settings.api_key)
        safe_model, model_leaked = _safe_identifier(body.get('model'), self.settings.api_key)
        meta.update(usage=usage_from(body), request_id=safe_req_id, model=safe_model)

        if req_leaked or model_leaked:
            return Outcome(error='provider_secret_echo', sent=True, **meta)
        if safe_model not in self.settings.allowed_response_models:
            return Outcome(error='provider_model_mismatch', sent=True, **meta)

        try:
            choices = body['choices']
            if not isinstance(choices, list) or len(choices) != 1:
                raise ValueError('choices')
            choice = choices[0]
            message = choice['message']
            if message.get('refusal') or choice.get('finish_reason') == 'content_filter':
                return Outcome(error='provider_refused', sent=True, **meta)
            if message.get('tool_calls') or message.get('function_call'):
                return Outcome(error='provider_disallowed_tool', sent=True, **meta)
            if choice.get('finish_reason') != 'stop':
                return Outcome(error='provider_incomplete', sent=True, **meta)
            raw_content = message['content']
            if not isinstance(raw_content, str):
                raise ValueError('message_content')
            content_leaked, _ = contains_secret(raw_content, self.settings.api_key)
            if content_leaked:
                return Outcome(error='provider_secret_echo', sent=True, **meta)
            parsed_content = json_object(raw_content)
            norm_notes: list[str] = []
            if kind == 'evaluation':
                parsed_content = _normalize_semantic_payload(parsed_content, payload['jd'], audit_log=norm_notes)
                checked = SemanticOutput.model_validate(parsed_content).model_dump()
                parsed_content = checked | {'posting': payload['posting'], 'snapshot_sha256': payload['sha256']}
            else:
                parsed_content = _normalize_draft_payload(parsed_content, payload['jd'])
                parsed_content = DraftChoice.model_validate(parsed_content).model_dump()
            raw = dump(parsed_content)
            raw.encode('utf-8', 'strict')
        except (AttributeError, ValueError, TypeError, KeyError, RecursionError):
            return Outcome(error='provider_invalid_json', sent=True, **meta)
        return Outcome(raw=raw, sent=True, normalization_notes=tuple(norm_notes), **meta)

    def provenance(self, kind, content):
        return {
            'provider': self.settings.provider,
            'configured_model': self.settings.model,
            'allowed_response_models': list(self.settings.allowed_response_models),
            'prompt_version': prompt_version(kind),
            'schema_version': prompts.SCHEMA_VERSION,
            'request_sha256': digest(content.decode('utf-8')),
            'price_version': self.settings.price_version,
        }
