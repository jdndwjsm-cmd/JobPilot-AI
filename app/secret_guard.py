"""Runtime secret detection, encoding-variant checks and log redaction."""
import base64
import json
import logging
import re
from urllib.parse import quote, quote_plus

KNOWN_SECRET_PATTERNS = (
    ('commercial_api_key', re.compile(r'(?<![A-Za-z0-9])(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|ds-[A-Za-z0-9_-]{20,})')),
    ('github_token', re.compile(r'(?<![A-Za-z0-9])gh[pousr]_[A-Za-z0-9_]{24,}')),
    ('aws_access_key', re.compile(r'(?<![A-Za-z0-9])AKIA[A-Z0-9]{16}(?![A-Za-z0-9])')),
    ('bearer_token', re.compile(r'(?i)\bBearer\s+[A-Za-z0-9_./+=-]{16,}')),
    ('private_key_block', re.compile(r'-----BEGIN (?:RSA |OPENSSH |EC |DSA |ENCRYPTED )?PRIVATE KEY-----')),
    ('env_secret_assignment', re.compile(
        r'(?im)^[ \t]*(?:JOBPILOT_MODEL_API_KEY|OPENAI_API_KEY|DASHSCOPE_API_KEY|DEEPSEEK_API_KEY|API_KEY|AUTH_TOKEN)\s*=\s*["\']?[^\s#"\']{12,}["\']?'
    )),
)


def secret_variants(secret: str | None) -> tuple[tuple[str, str], ...]:
    """Return literal and common encoded/escaped variants of a runtime secret."""
    if not secret or len(secret) < 8:
        return ()
    raw = secret.encode('utf-8')
    b64_std = base64.b64encode(raw).decode('ascii')
    b64_url = base64.urlsafe_b64encode(raw).decode('ascii')
    candidates = [
        ('literal', secret),
        ('url_encoded', quote(secret, safe='')),
        ('url_plus', quote_plus(secret)),
        ('base64', b64_std),
        ('base64_nopad', b64_std.rstrip('=')),
        ('base64url', b64_url),
        ('base64url_nopad', b64_url.rstrip('=')),
        ('json_escaped', json.dumps(secret)[1:-1]),
    ]
    seen, unique = set(), []
    for label, variant in candidates:
        if variant and len(variant) >= 8 and variant not in seen:
            seen.add(variant)
            unique.append((label, variant))
    return tuple(unique)


def contains_secret(text: str | None, secret: str | None = None) -> tuple[bool, str | None]:
    """Check whether text contains a runtime secret (literal/encoded) or known credential pattern."""
    if not text or not isinstance(text, str):
        return False, None
    for label, variant in secret_variants(secret):
        if variant in text:
            return True, f'runtime_secret_{label}'
    for name, pattern in KNOWN_SECRET_PATTERNS:
        if pattern.search(text):
            return True, name
    return False, None


def contains_secret_bytes(data: bytes | bytearray | None, secret: str | None = None) -> tuple[bool, str | None]:
    """Check raw bytes (e.g. SQLite DB/WAL/logs) for literal or encoded secret variants."""
    if not data:
        return False, None
    blob = bytes(data)
    for label, variant in secret_variants(secret):
        if variant.encode('utf-8') in blob:
            return True, f'runtime_secret_bytes_{label}'
        if variant.encode('utf-16-le') in blob:
            return True, f'runtime_secret_utf16_{label}'
    decoded = blob.decode('utf-8', errors='ignore')
    return contains_secret(decoded, secret)


def redact_text(text: str, secret: str | None = None) -> str:
    """Replace any runtime secret variant or known credential pattern with [REDACTED]."""
    if not text:
        return text
    out = text
    for _, variant in secret_variants(secret):
        if variant in out:
            out = out.replace(variant, '[REDACTED]')
    for _, pattern in KNOWN_SECRET_PATTERNS:
        out = pattern.sub('[REDACTED]', out)
    return out


class SecretRedactingFilter(logging.Filter):
    """Ensure application logs can never emit configured API keys or bearer tokens."""

    def __init__(self, secret_getter):
        super().__init__()
        self._secret_getter = secret_getter

    def filter(self, record: logging.LogRecord) -> bool:
        secret = self._secret_getter()
        if isinstance(record.msg, str):
            record.msg = redact_text(record.msg, secret)
        if record.args:
            if isinstance(record.args, dict):
                record.args = {
                    k: redact_text(v, secret) if isinstance(v, str) else v
                    for k, v in record.args.items()
                }
            elif isinstance(record.args, tuple):
                record.args = tuple(
                    redact_text(v, secret) if isinstance(v, str) else v
                    for v in record.args
                )
            elif isinstance(record.args, str):
                record.args = redact_text(record.args, secret)
        return True
