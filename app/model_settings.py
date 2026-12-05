"""Server-owned live mode, strict vendor/model allowlists and price configuration. Money is in CNY micro-yuan."""
from dataclasses import dataclass, field
from hashlib import sha256
import json
import os
import re
from urllib.parse import urlsplit

from adapters.model_prompts import DRAFT_VERSION, EXTRACTION_VERSION, SCHEMA_VERSION
from .secret_guard import contains_secret

IDENTIFIER_RE = re.compile(r'[A-Za-z0-9_.:/-]{1,120}')
DASHSCOPE_WORKSPACE_HOST_RE = re.compile(r'^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]\.cn-beijing\.maas\.aliyuncs\.com$')

# Reviewed official HTTPS endpoints and exact response-model sets per dialect.
# No arbitrary subdomains, no prefix wildcards, no redirects, no non-443 ports.
APPROVED_LIVE_ENDPOINTS = {
    'dashscope': {
        'exact_urls': frozenset({
            'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        }),
        'workspace_host_re': DASHSCOPE_WORKSPACE_HOST_RE,
        'workspace_path': '/compatible-mode/v1/chat/completions',
        'privacy_hosts': frozenset({'help.aliyun.com', 'terms.aliyun.com'}),
    },
    'deepseek': {
        'exact_urls': frozenset({
            'https://api.deepseek.com/chat/completions',
        }),
        'workspace_host_re': None,
        'workspace_path': None,
        'privacy_hosts': frozenset({'api-docs.deepseek.com', 'cdn.deepseek.com'}),
    },
}

# Exact reviewed model ID -> allowed response model IDs (bound to price_version).
APPROVED_LIVE_MODELS = {
    'dashscope': {
        'qwen-flash-2025-07-28': ('qwen-flash-2025-07-28',),
        'qwen-flash': ('qwen-flash', 'qwen-flash-2025-07-28'),
    },
    'deepseek': {
        'deepseek-flash': ('deepseek-flash',),
    },
}


def _strict_https_parts(url: str):
    if not isinstance(url, str) or not url or len(url) > 512 or any(ord(ch) < 32 or ch.isspace() for ch in url):
        return None
    parsed = urlsplit(url)
    if (parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password
            or parsed.query or parsed.fragment or not parsed.path or parsed.port not in (None, 443)):
        return None
    if '..' in parsed.path or '\\' in url or '@' in parsed.netloc:
        return None
    return parsed


def is_approved_live_endpoint(url: str, dialect: str | None = None) -> bool:
    """Return True only if url matches a reviewed official HTTPS chat-completions endpoint."""
    parsed = _strict_https_parts(url)
    if parsed is None:
        return False
    canonical = f'https://{parsed.hostname.lower()}{parsed.path}'
    dialects = (dialect,) if dialect in APPROVED_LIVE_ENDPOINTS else tuple(APPROVED_LIVE_ENDPOINTS)
    for item in dialects:
        rule = APPROVED_LIVE_ENDPOINTS.get(item)
        if not rule:
            continue
        if canonical in rule['exact_urls']:
            return True
        host_re = rule['workspace_host_re']
        if host_re and host_re.fullmatch(parsed.hostname.lower()) and parsed.path == rule['workspace_path']:
            return True
    return False


def is_approved_privacy_url(url: str, dialect: str) -> bool:
    parsed = _strict_https_parts(url)
    rule = APPROVED_LIVE_ENDPOINTS.get(dialect)
    if parsed is None or not rule:
        return False
    return parsed.hostname.lower() in rule['privacy_hosts']


@dataclass(frozen=True)
class ModelSettings:
    provider: str
    endpoint: str
    model: str
    api_key: str = field(repr=False)
    privacy_url: str
    privacy_summary: str
    price_version: str
    input_rate: int
    output_rate: int
    reasoning_rate: int
    max_input_bytes: int = 24_000
    max_output: int = 1800
    total: int = 20_000_000
    daily: int = 3_000_000
    evaluation_limit: int = 10_000_000
    session_limit: int = 5
    dialect: str = 'openai'
    allowed_response_models: tuple[str, ...] = ()

    def __post_init__(self):
        allowed = self.allowed_response_models or (self.model,)
        if isinstance(allowed, list):
            allowed = tuple(allowed)
        if not isinstance(allowed, tuple) or not allowed:
            raise ValueError('allowed_response_models must be a non-empty tuple of exact model IDs')
        for item in allowed:
            if not isinstance(item, str) or not IDENTIFIER_RE.fullmatch(item) or '*' in item or '?' in item:
                raise ValueError('invalid allowed response model identifier')
        object.__setattr__(self, 'allowed_response_models', allowed)

    def __repr__(self) -> str:
        return (f'ModelSettings(provider={self.provider!r}, model={self.model!r}, '
                f'dialect={self.dialect!r}, price_version={self.price_version!r}, api_key="[REDACTED]")')

    def __str__(self) -> str:
        return self.__repr__()

    @classmethod
    def from_env(cls):
        if os.environ.get('JOBPILOT_LIVE_ENABLED') != '1':
            raise ValueError('live mode requires explicit enablement')

        def required(name):
            value = os.environ.get('JOBPILOT_MODEL_' + name, '').strip()
            if not value or len(value) > 512 or any(ord(ch) < 32 for ch in value):
                raise ValueError('missing or invalid model setting ' + name)
            return value

        def number(name, low, high, default=None):
            raw = os.environ.get('JOBPILOT_MODEL_' + name, default)
            if raw is None:
                raise ValueError('missing model setting ' + name)
            value = int(raw)
            if not low <= value <= high:
                raise ValueError('out-of-range model setting ' + name)
            return value

        dialect = os.environ.get('JOBPILOT_MODEL_DIALECT', '').strip()
        if dialect not in APPROVED_LIVE_ENDPOINTS:
            raise ValueError('live mode requires an approved provider dialect')

        endpoint, privacy = required('ENDPOINT'), required('PRIVACY_URL')
        if not is_approved_live_endpoint(endpoint, dialect):
            raise ValueError('model endpoint is not in the approved HTTPS whitelist')
        if not is_approved_privacy_url(privacy, dialect):
            raise ValueError('privacy URL is not in the approved HTTPS whitelist')

        model = required('ID')
        if not IDENTIFIER_RE.fullmatch(model):
            raise ValueError('invalid model identifier')
        approved_models = APPROVED_LIVE_MODELS.get(dialect, {})
        if model not in approved_models:
            raise ValueError('model identifier is not in the approved live whitelist')
        allowed_models = approved_models[model]

        api_key = required('API_KEY')
        if any(ch.isspace() for ch in api_key):
            raise ValueError('invalid model API key format')

        provider = required('PROVIDER')
        privacy_summary = required('PRIVACY_SUMMARY')
        price_version = required('PRICE_VERSION')

        # Guard against accidentally placing the API key in non-secret fields.
        for label, value in (
            ('PROVIDER', provider),
            ('ENDPOINT', endpoint),
            ('ID', model),
            ('PRIVACY_URL', privacy),
            ('PRIVACY_SUMMARY', privacy_summary),
            ('PRICE_VERSION', price_version),
        ):
            leaked, _ = contains_secret(value, api_key)
            if leaked:
                raise ValueError('non-secret model setting contains credential material: ' + label)

        return cls(
            provider, endpoint, model, api_key, privacy, privacy_summary,
            price_version, number('INPUT_RATE', 1, 500_000_000),
            number('OUTPUT_RATE', 1, 500_000_000), number('REASONING_RATE', 1, 500_000_000),
            number('MAX_INPUT_BYTES', 5000, 30_000, 24_000), number('MAX_OUTPUT', 256, 4000, 1800),
            number('TOTAL_MICRO', 1, 20_000_000, 20_000_000), number('DAILY_MICRO', 1, 3_000_000, 3_000_000),
            number('EVAL_MICRO', 1, 10_000_000, 10_000_000), number('SESSION_COUNT', 1, 5, 5),
            dialect, allowed_models,
        )

    def safe_dict(self) -> dict:
        """Explicit non-secret projection. Never calls dataclasses.asdict(self)."""
        return {
            'provider': self.provider,
            'endpoint': self.endpoint,
            'model': self.model,
            'allowed_response_models': list(self.allowed_response_models),
            'privacy_url': self.privacy_url,
            'privacy_summary': self.privacy_summary,
            'price_version': self.price_version,
            'input_rate': self.input_rate,
            'output_rate': self.output_rate,
            'reasoning_rate': self.reasoning_rate,
            'max_input_bytes': self.max_input_bytes,
            'max_output': self.max_output,
            'total': self.total,
            'daily': self.daily,
            'evaluation_limit': self.evaluation_limit,
            'session_limit': self.session_limit,
            'dialect': self.dialect,
        }

    def binding(self) -> str:
        values = self.safe_dict()
        values.update(prompts=[EXTRACTION_VERSION, DRAFT_VERSION], schema=SCHEMA_VERSION)
        return sha256(json.dumps(values, sort_keys=True).encode()).hexdigest()

    def consent(self) -> dict:
        return {
            'binding': self.binding(),
            'provider': self.provider,
            'model': self.model,
            'price_version': self.price_version,
            'privacy_url': self.privacy_url,
            'privacy_summary': self.privacy_summary,
            'daily_micro': self.daily,
            'total_micro': self.total,
            'session_count': self.session_limit,
        }

    def price(self, input_tokens, output_tokens, reasoning_tokens=None):
        if reasoning_tokens is None:
            compute = output_tokens * max(self.output_rate, self.reasoning_rate)
        else:
            compute = (output_tokens - reasoning_tokens) * self.output_rate + reasoning_tokens * self.reasoning_rate
        return (input_tokens * self.input_rate + compute + 999_999) // 1_000_000

    def input_bound(self, wire):
        # All submitted UTF-8 bytes plus a conservative chat-framing allowance.
        # Verified usage exceeding the bound trips the application breaker.
        return len(wire) + 512
