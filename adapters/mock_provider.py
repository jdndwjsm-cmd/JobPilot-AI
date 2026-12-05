"""The Stage 05A provider has no network, credentials or tools."""
from typing import Protocol

from app.db import dump
from app.extraction import Kind, detected, segments


class Provider(Protocol):
    mode: str

    def respond(self, kind: str, payload: dict) -> str: ...


class MockProvider:
    mode = 'mock'
    extraction_contract = 'strict-mock'

    def respond(self, kind, payload):
        if kind == 'draft':
            ids = [item['id'] for item in payload['facts']]
            return dump({'fact_ids': ids[:2]})
        if kind != 'evaluation':
            raise ValueError('unknown task type')
        evidence, fields = [], []
        for start, end, quote in segments(payload['jd']):
            semantic = detected(quote)
            if semantic is None:
                continue
            field, meaning, state = semantic
            key = f'c{len(evidence) + 1}'
            evidence.append({'id': key, 'quote': quote, 'sha256': payload['sha256'],
                             'subject': payload['posting'], 'source': 'jd', 'start': start, 'end': end})
            fields.append({'field': field, 'meaning': meaning, 'state': state, 'evidence_id': key})
            if len(evidence) >= 36:
                break
        present = {field['field'] for field in fields}
        for field in Kind.__args__:
            if field not in present:
                fields.append({'field': field, 'meaning': None, 'state': 'unknown', 'evidence_id': None})
        return dump({'evidence': evidence, 'fields': fields})
