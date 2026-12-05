"""Deterministic R2/R2.5 semantic and grounded-draft provider for local-mock mode."""
import re

from app.db import dump
from app.extraction import FIELD_MEANINGS, LIVE_CONTRACT, CONTROL, semantic_support
from app.grounded_draft import fact_is_relevant, signals, terms, verified_duty_clauses
from app.quarantine import detect_control_instruction, quarantine_jd
from app.semantic_context import contexts, split_compound_duty
from .mock_provider import MockProvider


# Anchor input stays literal. The production semantic validator and grounded-render-2
# renderer process these outputs identically to external responses with zero model calls.
class ReleaseMockProvider(MockProvider):
    extraction_contract = LIVE_CONTRACT
    draft_contract = 'grounded-draft-r2'

    def respond_draft(self, payload):
        text = payload['jd']
        facts = payload.get('facts', [])
        for fact in facts:
            if detect_control_instruction(fact.get('text', '')):
                raise ValueError('draft_malicious_fact')
        q_report = quarantine_jd(text)
        if q_report.quarantined and not q_report.isolable:
            raise ValueError('draft_unisolable_injection')

        duties = verified_duty_clauses(text)
        candidates = [clause for _, _, clause in duties if 4 <= len(clause) <= 80 and not re.search(r'[\r\n「」]', clause)]
        if not candidates:
            return dump({
                'jd_excerpt': None,
                'fact_ids': [],
                'strategy': 'clarify_info',
                'opening_style': 'direct',
            })

        # Select the verified duty clause with strongest overlap against the user's confirmed facts.
        best_clause = candidates[0]
        best_score = -1
        for clause in candidates:
            c_sig = signals(clause)
            score = sum(len(c_sig & signals(item['text'])) for item in facts)
            if score > best_score:
                best_score = score
                best_clause = clause

        indexed = [(f'f{i}', item) for i, item in enumerate(facts, 1)]
        matched_ids = [
            fid for fid, item in indexed
            if fact_is_relevant(item['text'], best_clause, duties)
        ][:2]

        if len(matched_ids) >= 2:
            strategy, style = 'multi_experience', 'direct'
        elif len(matched_ids) == 1:
            fact_text = next(item['text'] for fid, item in indexed if fid == matched_ids[0])
            direct_term_overlap = bool(terms(best_clause) & terms(fact_text))
            strategy = 'direct_match' if direct_term_overlap else 'transferable'
            style = 'direct' if direct_term_overlap else 'warm'
        else:
            strategy, style = 'sincere_interest', 'direct'

        return dump({
            'jd_excerpt': best_clause,
            'fact_ids': matched_ids,
            'strategy': strategy,
            'opening_style': style,
        })

    def respond(self, kind, payload):
        if kind == 'draft':
            return self.respond_draft(payload)
        if kind != 'evaluation':
            return super().respond(kind, payload)
        text = payload['jd']
        q_report = quarantine_jd(text)
        if q_report.quarantined and not q_report.isolable:
            raise ValueError('prompt_injection_unisolable')

        evidence, fields = [], []
        seen_spans = set()

        def emit(field, meaning, state, a, b, quote):
            key_span = (a, b, field, meaning, state)
            if key_span in seen_spans or len(evidence) >= 36:
                return
            seen_spans.add(key_span)
            cid = f'c{len(evidence) + 1}'
            evidence.append({'id': cid, 'quote': quote, 'start': a, 'end': b})
            fields.append({'field': field, 'meaning': meaning, 'state': state, 'evidence_id': cid})

        for line in re.finditer(r'[^\r\n。！？]+', text):
            start, end = line.span()
            if q_report.overlaps(start, end) or CONTROL.search(line[0]):
                continue
            context = contexts(text, start, end)
            if not context:
                continue
            left, _, sentence, heading, ranges = context
            if CONTROL.search(sentence) or CONTROL.search(heading):
                continue
            for a, b, clause, prefix in ranges:
                if q_report.overlaps(a, b) or len(clause) > 800:
                    continue
                for field, meanings in FIELD_MEANINGS.items():
                    # K-01: Split conjunction-joined duty + deliverable into atomic verified spans.
                    if field == 'duties':
                        conj = split_compound_duty(text, a, b)
                        if conj is not None:
                            (la, lb, lc), (ra, rb, rc) = conj
                            l_ok = semantic_support('duties', 'responsibility', 'stated', lc, heading, sentence, prefix, False) is None
                            r_ok = semantic_support('duties', 'deliverable', 'stated', rc, heading, sentence, text[left:ra], False) is None
                            if l_ok and r_ok:
                                emit('duties', 'responsibility', 'stated', la, lb, lc)
                                emit('duties', 'deliverable', 'stated', ra, rb, rc)
                                continue
                    recognized = None
                    for meaning in sorted(meanings):
                        for state in ('stated', 'ambiguous'):
                            if semantic_support(field, meaning, state, clause, heading, sentence, prefix, False) is None:
                                recognized = meaning, state
                                break
                        if recognized:
                            break
                    if recognized:
                        emit(field, recognized[0], recognized[1], a, b, clause)
        present = {field['field'] for field in fields}
        fields.extend({'field': field, 'meaning': None, 'state': 'unknown', 'evidence_id': None}
                      for field in FIELD_MEANINGS if field not in present)
        return dump({'posting': payload['posting'], 'snapshot_sha256': payload['sha256'],
                     'evidence': evidence, 'fields': fields})
