"""Bounded offline import candidate. Does not fetch URLs or access disk."""
import csv
from hashlib import sha256
import io
import json
from typing import Literal
from unicodedata import normalize
from urllib.parse import urlsplit

from pydantic import Field, field_validator
import ipaddress
import re
from core.contracts import StrictContract

MAX_BYTES = 512 * 1024
MAX_ROWS = 500


class ImportedJob(StrictContract):
    title: str = Field(min_length=1, max_length=200)
    company: str = Field(min_length=1, max_length=200)
    city: str = Field(default='', max_length=120)
    jd_text: str = Field(min_length=1, max_length=100_000)
    url: str = Field(default='', max_length=2048)

    @field_validator('title', 'company', 'city', mode='before')
    @classmethod
    def trim_metadata(cls, value):
        return ' '.join(value.split()) if isinstance(value, str) else value

    @field_validator('jd_text')
    @classmethod
    def nonblank(cls, value):
        if not value.strip() or '\x00' in value:
            raise ValueError('empty or invalid JD')
        value.encode('utf-8', 'strict')
        return value

    @field_validator('url')
    @classmethod
    def check_url(cls, value):
        if value:
            if any(c.isspace() or ord(c) < 32 or ord(c) == 127 for c in value):
                raise ValueError('unsupported source URL')
            url = urlsplit(value)
            port = url.port
            # Preview-only conservative subset: no credentials, controls, query or fragment.
            if (url.scheme not in {'http', 'https'} or not url.hostname or url.username is not None
                    or url.password is not None or port == 0 or url.netloc.endswith(':')
                    or any(c in value for c in '?\\#')):
                raise ValueError('unsupported source URL')
            if ':' in url.hostname:
                ipaddress.IPv6Address(url.hostname)
            else:
                host = url.hostname.rstrip('.').encode('idna').decode('ascii')
                labels = host.split('.')
                if len(host) > 253 or any(not re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?', label, re.I)
                                          for label in labels):
                    raise ValueError('unsupported source URL')
        return value

    @property
    def jd_sha256(self):
        return sha256(self.jd_text.encode('utf-8')).hexdigest()

    @property
    def duplicate_key(self):
        def key(s):
            return normalize('NFC', s).casefold()
        return (key(self.company), key(self.title), key(self.city), self.jd_sha256)


def _unique_dict(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError('duplicate JSON key')
    return obj


def read_rows(data: bytes, kind: Literal['txt', 'md', 'csv', 'json'], *, title=None, company=None,
              allowed_fields=None):
    if not 0 < len(data) <= MAX_BYTES:
        raise ValueError('invalid import size')
    text = data.decode('utf-8-sig', 'strict')
    if kind in {'txt', 'md'}:
        rows = [{'title': title, 'company': company, 'jd_text': text}]
    elif kind == 'json':
        rows = json.loads(text, object_pairs_hook=_unique_dict)
        rows = rows if isinstance(rows, list) else [rows]
    elif kind == 'csv':
        reader = csv.DictReader(io.StringIO(text, newline=''), strict=True)
        fields = reader.fieldnames or []
        if len(fields) != len(set(fields)) or not {'title', 'company', 'jd_text'} <= set(fields):
            raise ValueError('missing or duplicate CSV headings')
        allowed = set(allowed_fields or ImportedJob.model_fields)
        if not set(fields) <= allowed:
            raise ValueError('unsupported CSV headings')
        required = {'title', 'company', 'jd_text'}
        rows = [{key: value for key, value in row.items() if value is not None or key in required}
                for row in reader]
    else:
        raise ValueError('unsupported import format')
    if not 0 < len(rows) <= MAX_ROWS:
        raise ValueError('invalid row count')
    return rows


def preview(data: bytes, kind: Literal['txt', 'md', 'csv', 'json'], *, title=None, company=None):
    rows = read_rows(data, kind, title=title, company=company)
    seen, jobs, duplicates = set(), [], 0
    for row in rows:
        job = ImportedJob.model_validate(row)
        if job.duplicate_key in seen:
            duplicates += 1
        else:
            jobs.append(job)
            seen.add(job.duplicate_key)
    return tuple(jobs), duplicates
