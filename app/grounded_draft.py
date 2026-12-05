"""Constrained hybrid-AI rendering and versioned replay for model-selected draft evidence."""
import re

from adapters.openai_compatible import DraftChoice
from core.evidence import Snapshot
from .db import digest
from .extraction import CandidateAnchor, CONTROL, semantic_support
from .quarantine import detect_control_instruction, quarantine_jd
from .semantic_context import contexts, resolve

RENDER_VERSION_V1 = 'grounded-render-1'
RENDER_VERSION_V2 = 'grounded-render-2'
RENDER_VERSION = 'grounded-render-3'
SUPPORTED_RENDER_VERSIONS = frozenset({RENDER_VERSION_V1, RENDER_VERSION_V2, RENDER_VERSION})

QUESTIONS_V1 = {
    'general': '你好，请问这个岗位目前最希望新同事解决什么问题？',
    'priorities': '想请教，JD 中提到的「{excerpt}」目前最优先关注哪一部分？',
    'deliverable': '想请教，JD 中提到的「{excerpt}」通常以什么成果来验收？',
}

STOP_TERMS = frozenset({
    '负责', '参与', '协助', '整理', '完成', '进行', '团队', '公司', '相关', '工作',
    '岗位', '经验', '业务', '部门', '日常', '推动', '支持', '内容', '项目', '部分',
})

# Domain synonym & concept groups for cross-sentence / semantic-equivalent relevance checks.
# Still strictly deterministic: unrelated career facts have zero concept or term overlap.
CONCEPT_PATTERNS = (
    ('concept:rag_kb', re.compile(r'rag|检索增强|知识库|向量检索|召回|语义检索|文档问答|知识图谱', re.I)),
    ('concept:prompt', re.compile(r'prompt|提示词|指令调优|大模型应用|llm|智能体|agent', re.I)),
    ('concept:eval_qa', re.compile(r'评测|评估|抽样|质检|质量检测|质控|品控|质量分析|访谈质量|检验|测试验证')),
    ('concept:color_qc', re.compile(r'色差|色牢度|外观检测|陶瓷样品|织物检测|样品留档|色彩')),
    ('concept:prod_planning', re.compile(r'排产|换线|生产计划|产能|库存平衡|物料计划|齐套|供需计划|排程|窑炉计划|工单')),
    ('concept:equip_calib', re.compile(r'校准|标定|巡检|仪器维护|热工仪器|设备点检|计量|设备档案|故障排查')),
    ('concept:data_sql', re.compile(r'sql|数据分析|报表|指标看板|数据清洗|数据统计|excel|bi|python', re.I)),
    ('concept:research_interview', re.compile(r'竞品调研|竞品分析|用户访谈|智能访谈|需求调研|市场调研')),
    ('concept:voice_ui', re.compile(r'语音交互|语音识别|对话体验|asr|tts|语音评测', re.I)),
    ('concept:port_logistics', re.compile(r'装船|吊装|港口|码头|班次|物流调度|仓储|航运')),
    ('concept:process_ie', re.compile(r'流程优化|精益改善|工业工程|节拍|产线改善|制造数字化|mes|erp|aps', re.I)),
    ('concept:exhibition_guide', re.compile(r'展馆|讲解|观众预约|导览|场馆接待')),
    ('concept:materials_lab', re.compile(r'新材料|配方实验|失效分析|理化实验|实验室|验证报告')),
)

_VERB_HEADED = re.compile(
    r'^(?:负责|承担|开展|制定|安排|维护|协调|设计|梳理|推进|搭建|提交|交付|按[周日月]|每[周日月]|'
    r'撰写|编写|组织|推动|落实|实施|构建|开发|优化|分析|管理|检验|检测|跟踪|对接|向)'
)
_ASSISTIVE_LEAD = re.compile(r'^(?:协助|参与|配合|整理|记录|辅助|支持)')
_LEADING_DUTY = re.compile(r'制定|主导|统筹|搭建|牵头|设计|规划|负责.{0,10}(?:计划|架构|体系)')

# Templates use `{lead}` (verb-aware natural Chinese phrase containing `「{excerpt}」`) so
# verb-headed excerpts never create awkward verb doubling such as `涉及「负责…」`.
OPENING_TEMPLATES = {
    'direct_match': {
        'direct': '您好，看到贵司岗位{lead}，我在相关方向有过实际经验。{facts}如方便沟通，期待进一步交流岗位详情。',
        'warm': '您好！关注到贵司岗位{lead}，与我过往的工作方向较为贴近。{facts}如果合适，很期待与您进一步交流。',
        'concise': '您好，留意到贵司岗位{lead}，我有直接相关的实践积累。{facts}方便的话可进一步沟通了解。',
    },
    'direct_match_partial': {
        'direct': '您好，看到贵司岗位{lead}，我在其中相关环节有过一定实践基础。{facts}如方便沟通，期待进一步了解岗位侧重点。',
        'warm': '您好！关注到贵司岗位{lead}，我在部分关联环节有过实际参与。{facts}如有机会，希望能进一步了解具体职责。',
        'concise': '您好，留意到贵司岗位{lead}，我在相关环节有实践积累可供参考。{facts}方便的话可进一步了解岗位需求。',
    },
    'multi_experience': {
        'direct': '您好，看到贵司岗位{lead}，我有两段相关实践可以对应。{facts}如有机会，希望能进一步聊下具体契合点。',
        'warm': '您好！留意到贵司岗位{lead}，结合我过往的实践经历，在相关环节都有过实际积累。{facts}期待与您进一步交流。',
        'concise': '您好，针对贵司岗位{lead}，我有两段可呼应的经历：{facts}如方便可进一步沟通。',
    },
    'transferable': {
        'direct': '您好，看到贵司岗位{lead}，我此前在相近场景下积累了可迁移的实践基础。{facts}希望能有机会沟通，看看能否为团队带来支持。',
        'warm': '您好！很认可贵司岗位{lead}的方向，我过往的相关项目经历有一定迁移基础。{facts}如果方便，期待进一步交流。',
        'concise': '您好，关注到贵司岗位{lead}，我有相近场景的实践经历可作参考。{facts}期待进一步了解岗位需求。',
    },
    'sincere_interest': {
        'direct': '您好，仔细看过贵司岗位{lead}的介绍，对这个方向很有兴趣。目前暂未附上直接对应的过往案例，希望能进一步了解岗位看重的核心能力。',
        'warm': '您好！看到贵司在招聘{lead}的岗位，对这部分工作很感兴趣，希望有机会了解更具体的任职期待。',
        'concise': '您好，对贵司{lead}相关岗位很感兴趣，想进一步了解岗位侧重点与团队情况。',
    },
    'clarify_anchored': {
        'direct': '您好，关注到贵司岗位{lead}，对这一工作方向有兴趣。当前暂未附上直接对应的过往经历，希望能进一步了解岗位具体要求。',
        'warm': '您好！看到贵司岗位{lead}，对这个方向比较感兴趣，希望能进一步了解岗位的具体工作内容。',
        'concise': '您好，留意到贵司岗位{lead}，对这一方向有兴趣，希望能进一步了解岗位详情。',
    },
    'skip_cautious_with_facts': {
        'direct': '您好，关注到贵司岗位{lead}。{facts}目前我仍在结合自身条件评估岗位适配情况，如方便可先进一步了解岗位详情。',
        'warm': '您好！留意到贵司岗位{lead}。{facts}当前还在对照任职要求评估匹配度，如方便希望能进一步了解岗位具体情况。',
        'concise': '您好，看到贵司岗位{lead}。{facts}目前仍在评估条件匹配情况，如方便可进一步了解岗位详情。',
    },
    'skip_cautious_no_facts': {
        'direct': '您好，关注到贵司岗位{lead}，当前暂未附上直接对应的过往经历，仍在对照岗位要求评估适配性，如方便可进一步了解岗位详情。',
        'warm': '您好！留意到贵司岗位{lead}，目前还在结合岗位条件做匹配评估，如方便希望能进一步了解具体要求。',
        'concise': '您好，看到贵司岗位{lead}，目前仍在对照条件评估适配情况，如方便可进一步了解岗位详情。',
    },
    'clarify_info': {
        'direct': '您好，看到贵司发布的这个岗位，目前岗位介绍比较简略，希望能进一步了解日常核心工作内容和团队需求。',
        'warm': '您好！对贵司这个岗位比较感兴趣，希望能进一步了解目前最核心的工作方向。',
        'concise': '您好，想进一步了解这个岗位目前的主要工作内容和重点方向。',
    },
    'general': {
        'direct': '您好，看到贵司发布的这个岗位，希望能进一步了解日常核心工作内容和目前重点推进的方向。',
        'warm': '您好！对贵司这个岗位比较感兴趣，希望能进一步了解目前团队最看重的工作内容。',
        'concise': '您好，想进一步了解这个岗位目前的核心职责与沟通重点。',
    },
    'priorities': {
        'direct': '您好，看到贵司岗位{lead}。{facts}希望能进一步交流这部分工作当前最优先推进的重点。',
        'warm': '您好！留意到贵司岗位{lead}。{facts}希望能进一步了解这部分工作目前最优先关注的方向。',
        'concise': '您好，围绕贵司岗位{lead}，{facts}想进一步了解当前最优先推进的事项。',
    },
    'deliverable': {
        'direct': '您好，关注到贵司岗位{lead}。{facts}希望能进一步了解这部分工作通常侧重哪些核心成果或交付物。',
        'warm': '您好！看到贵司岗位{lead}。{facts}希望能进一步了解这部分工作一般以什么成果作为主要衡量标准。',
        'concise': '您好，针对贵司岗位{lead}，{facts}想进一步了解日常最核心的产出要求。',
    },
}

PRIORITIES_NO_FACT = {
    'direct': '您好，看到贵司岗位{lead}，很感兴趣，想进一步了解这部分工作目前最优先关注的方向。',
    'warm': '您好！留意到贵司岗位{lead}，对这个方向很感兴趣，希望能进一步了解目前最优先推进的重点。',
    'concise': '您好，对贵司岗位{lead}很感兴趣，想进一步了解目前最优先的事项。',
}

DELIVERABLE_NO_FACT = {
    'direct': '您好，关注到贵司岗位{lead}，想进一步了解这部分工作通常会关注哪些核心产出。',
    'warm': '您好！看到贵司岗位{lead}，很感兴趣，希望能进一步了解这部分工作通常侧重哪些交付成果。',
    'concise': '您好，对贵司岗位{lead}很感兴趣，想进一步了解主要产出要求。',
}


def terms(text):
    tokens = set(re.findall(r'[a-zA-Z][a-zA-Z0-9+#.-]+', text.casefold()))
    for run in re.findall(r'[\u4e00-\u9fff]+', text):
        tokens.update(run[index:index + 2] for index in range(len(run) - 1))
    return tokens - STOP_TERMS


def concepts(text):
    return {name for name, pattern in CONCEPT_PATTERNS if pattern.search(text)}


def signals(text):
    return terms(text) | concepts(text)


def verified_duty_clauses(text):
    """Collect all verified legal duty clauses across the entire JD, excluding
    quarantined spans, control instructions, third-party attributions and negated duties."""
    q_report = quarantine_jd(text)
    if q_report.quarantined and not q_report.isolable:
        return []
    clauses = []
    seen = set()
    for line in re.finditer(r'[^\r\n。！？]+', text):
        start, end = line.span()
        if q_report.overlaps(start, end) or CONTROL.search(line[0]):
            continue
        context = contexts(text, start, end)
        if not context:
            continue
        _, _, sentence, heading, ranges = context
        if CONTROL.search(sentence) or CONTROL.search(heading):
            continue
        for a, b, clause, prefix in ranges:
            if q_report.overlaps(a, b) or len(clause) > 800:
                continue
            lead_hd = re.match(r'^\s*(?:岗位职责|工作职责|主要职责|核心职责|职责描述)\s*[:：]\s*', clause)
            if lead_hd and len(clause) - lead_hd.end() >= 4:
                a_clean = a + lead_hd.end()
                clause_clean = text[a_clean:b]
            else:
                a_clean = a
                clause_clean = clause
            if (a_clean, b) in seen:
                continue
            for meaning in ('responsibility', 'deliverable'):
                if semantic_support('duties', meaning, 'stated', clause_clean, heading, sentence, prefix, False) is None:
                    clauses.append((a_clean, b, clause_clean))
                    seen.add((a_clean, b))
                    break
    return clauses


def fact_is_relevant(fact_text, excerpt_clause, all_duty_clauses):
    """Check relevance against the cited duty clause or any verified legal duty in the JD."""
    if CONTROL.search(fact_text):
        return False
    fact_sig = signals(fact_text)
    if not fact_sig:
        return False
    if fact_sig & signals(excerpt_clause):
        return True
    for _, _, clause in all_duty_clauses:
        if fact_sig & signals(clause):
            return True
    return False


def display_excerpt(raw_excerpt):
    """Clean display spacing/trailing punctuation without altering the literal JD anchor."""
    cleaned = re.sub(r'[\s\u3000]+', ' ', raw_excerpt).strip()
    cleaned = re.sub(r'(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])', '', cleaned)
    cleaned = re.sub(r'\s*([，。；：、！？「」])\s*', r'\1', cleaned)
    cleaned = cleaned.rstrip('。；;，,：:、')
    return cleaned or raw_excerpt.strip()


def format_excerpt_lead(shown_excerpt: str) -> str:
    """Format a natural Chinese quoting lead without verb doubling (`涉及「负责…」`)."""
    if _VERB_HEADED.match(shown_excerpt):
        return f'职责写明「{shown_excerpt}」'
    return f'涉及「{shown_excerpt}」'


def clean_zh_output(text):
    """Remove awkward spaces around Chinese punctuation while preserving verbatim fact text."""
    text = re.sub(r'[ \t\u3000]+', ' ', text).strip()
    text = re.sub(r'(?<=[\u4e00-\u9fff，。；：、！？「」])\s+(?=[\u4e00-\u9fff，。；：、！？「」])', '', text)
    text = re.sub(r'。{2,}', '。', text)
    return text


def format_facts_block(cited):
    """Integrate every cited fact verbatim into natural Chinese without rewriting roles, verbs or numbers."""
    parts = []
    for index, fact in enumerate(cited):
        raw_fact = fact['text'].strip()
        if not raw_fact:
            continue
        piece = raw_fact if raw_fact[-1] in '。！？；!?' else raw_fact + '。'
        has_subject = bool(re.match(r'^(?:我|本人|个人|此前|过往|曾经)', piece))
        starts_prep = bool(re.match(r'^(?:在|用|通过|基于|针对)', piece))
        if index == 0:
            if has_subject:
                parts.append(piece)
            elif starts_prep:
                parts.append('过往实践中，我' + piece)
            else:
                parts.append('我此前' + piece)
        else:
            if has_subject:
                parts.append('另外，' + piece)
            elif starts_prep:
                parts.append('另外，我也' + piece)
            else:
                parts.append('另外，我还' + piece)
    return ''.join(parts)


def _is_partial_or_assistive(cited, clause: str) -> bool:
    """Detect partial overlap or assistive-vs-leading role gap so phrasing stays restrained."""
    if not cited:
        return False
    clause_sig = signals(clause)
    fact_sig = set().union(*(signals(f['text']) for f in cited))
    overlap = len(clause_sig & fact_sig)
    ratio = overlap / max(1, len(clause_sig))
    all_assistive = all(bool(_ASSISTIVE_LEAD.search(f['text'].strip())) for f in cited)
    if overlap == 0:
        return True
    if all_assistive and (_LEADING_DUTY.search(clause) or ratio < 0.35):
        return True
    return False


def render_v1(text, raw, selected):
    """Exact R2 grounded-render-1 replay implementation for historical drafts."""
    choice = DraftChoice.model_validate_json(raw)
    quote = choice.jd_excerpt
    if not quote:
        if choice.strategy != 'general' or choice.fact_ids:
            raise ValueError('draft_unbound_choice')
        return QUESTIONS_V1['general'], [], None
    if choice.strategy not in ('priorities', 'deliverable') or CONTROL.search(quote):
        raise ValueError('draft_unbound_choice')
    span, mode, _ = resolve(Snapshot(text, 'draft'), CandidateAnchor(id='c1', quote=quote), False)
    context = contexts(text, *span) if span else None
    if context is None:
        raise ValueError('draft_unverified_quote')
    left, right, sentence, heading, ranges = context
    if (CONTROL.search(sentence) or CONTROL.search(heading) or len(ranges) != 1 or
            semantic_support('duties', 'responsibility', 'stated', ranges[0][2], heading, sentence, ranges[0][3], False)):
        raise ValueError('draft_unverified_duty')
    excerpt = text[slice(*span)]
    if len(excerpt) < 4 or len(excerpt) > 80 or re.search(r'[\r\n「」]', excerpt):
        raise ValueError('draft_excerpt_length')
    offered = {f'f{i}': fact for i, fact in enumerate(selected, 1)}
    ids = choice.fact_ids
    if len(set(ids)) != len(ids) or not set(ids) <= offered.keys():
        raise ValueError('invalid_draft_evidence')
    cited = [offered[item] for item in ids]
    if any(CONTROL.search(fact['text']) or not (terms(ranges[0][2]) & terms(fact['text'])) for fact in cited):
        raise ValueError('draft_unrelated_fact')
    question = QUESTIONS_V1[choice.strategy].format(excerpt=excerpt)
    intro = '你好。' + ' '.join(fact['text'] for fact in cited) if cited else '你好。'
    return intro + ' ' + question, cited, {
        'start': span[0], 'end': span[1], 'raw': excerpt, 'match_mode': mode,
        'context_start': left, 'context_end': right, 'submitted_excerpt': quote,
    }


def render_v3_detailed(text, raw, selected, *, evaluation_context=None):
    """R2.5/R2.6/HRA-FIX grounded-render-3 hybrid-AI renderer:
    - Quarantine-aware (refuses unisolable injection and rejects any excerpt overlapping quarantined text).
    - Supports safe no-fact anchored inquiry (harbor combination: valid JD duty anchor + fact_ids=[] +
      clarify_info/general) without bypassing contract validation or implying experience.
    - Avoids verb doubling, choppy isolated facts, overclaiming assistive/partial facts, and default HR questions.
    - Switches to a restrained risk-aware template when evaluation_context indicates hard-gate skip.
    """
    q_report = quarantine_jd(text)
    if q_report.quarantined and not q_report.isolable:
        raise ValueError('draft_unisolable_injection')

    choice = DraftChoice.model_validate_json(raw)
    style = choice.opening_style
    quote = choice.jd_excerpt

    offered = {f'f{i}': fact for i, fact in enumerate(selected, 1)}
    ids = choice.fact_ids
    if len(set(ids)) != len(ids) or not set(ids) <= offered.keys():
        raise ValueError('invalid_draft_evidence')

    # Hard fail on control/prompt-injection payloads inside any cited or selected fact.
    for item in ids:
        if CONTROL.search(offered[item]['text']):
            raise ValueError('draft_malicious_fact')

    eval_ctx = evaluation_context if isinstance(evaluation_context, dict) else {}
    is_skip = eval_ctx.get('action') == 'skip' or eval_ctx.get('gate') == 'fail'
    hard_reasons = list(eval_ctx.get('reasons') or [])
    pending_facts = list(eval_ctx.get('unknown') or [])
    caution_notice = (
        '当前岗位存在已确认的硬门槛差距'
        + (f'（{"；".join(hard_reasons)}）' if hard_reasons else '')
        + '，已切换为克制了解版文案，不建议默认积极自荐；如需继续了解，请人工核对后再手动发送。'
    ) if is_skip else None

    if not quote:
        if choice.strategy not in ('general', 'clarify_info') or choice.fact_ids:
            raise ValueError('draft_unbound_choice')
        notice = None
        if selected:
            notice = '当前岗位说明缺少明确的本岗职责信息，暂未引用已选经历；可先沟通确认岗位内容，或在编辑框中手动补充。'
        rendered = OPENING_TEMPLATES[choice.strategy][style]
        detail = {
            'strategy': choice.strategy,
            'opening_style': style,
            'omitted_fact_ids': [fact['id'] for fact in selected],
            'uncited_reason': notice,
            'hard_gate_warning': is_skip,
            'caution_notice': caution_notice,
            'pending_facts': pending_facts,
        }
        return rendered, [], None, detail

    # K-08: When quote is present with clarify_info/general, ONLY allow the verified-anchor no-fact
    # branch when fact_ids is strictly empty; non-empty fact_ids with clarify_info/general still fails closed.
    if CONTROL.search(quote):
        raise ValueError('draft_unbound_choice')
    if choice.strategy in ('general', 'clarify_info') and choice.fact_ids:
        raise ValueError('draft_unbound_choice')

    span, mode, _ = resolve(Snapshot(text, 'draft'), CandidateAnchor(id='c1', quote=quote), False)
    context = contexts(text, *span) if span else None
    if context is None:
        raise ValueError('draft_unverified_quote')
    if q_report.overlaps(*span):
        raise ValueError('draft_malicious_excerpt')
    left, right, sentence, heading, ranges = context
    if CONTROL.search(sentence) or CONTROL.search(heading) or len(ranges) != 1:
        raise ValueError('draft_unverified_duty')
    clause = ranges[0][2]
    prefix = ranges[0][3]
    if (semantic_support('duties', 'responsibility', 'stated', clause, heading, sentence, prefix, False)
            and semantic_support('duties', 'deliverable', 'stated', clause, heading, sentence, prefix, False)):
        raise ValueError('draft_unverified_duty')

    excerpt = text[slice(*span)]
    if len(excerpt) < 4 or len(excerpt) > 80 or re.search(r'[\r\n「」]', excerpt):
        raise ValueError('draft_excerpt_length')

    all_duties = verified_duty_clauses(text)
    cited = []
    rejected_unrelated = []
    for item in ids:
        fact = offered[item]
        if fact_is_relevant(fact['text'], clause, all_duties):
            cited.append(fact)
        else:
            rejected_unrelated.append(fact['id'])

    shown_excerpt = display_excerpt(excerpt)
    lead = format_excerpt_lead(shown_excerpt)
    effective_strategy = choice.strategy
    relevance_tier = 'no_fact'
    no_fact_anchored = False

    if not cited:
        if effective_strategy in ('direct_match', 'multi_experience', 'transferable'):
            effective_strategy = 'sincere_interest'
        if is_skip:
            body = OPENING_TEMPLATES['skip_cautious_no_facts'][style].format(lead=lead)
            no_fact_anchored = effective_strategy in ('clarify_info', 'general')
        elif effective_strategy in ('clarify_info', 'general'):
            body = OPENING_TEMPLATES['clarify_anchored'][style].format(lead=lead)
            no_fact_anchored = True
        elif effective_strategy == 'priorities':
            body = PRIORITIES_NO_FACT[style].format(lead=lead)
        elif effective_strategy == 'deliverable':
            body = DELIVERABLE_NO_FACT[style].format(lead=lead)
        else:
            body = OPENING_TEMPLATES['sincere_interest'][style].format(lead=lead)
    else:
        if effective_strategy == 'sincere_interest':
            effective_strategy = 'multi_experience' if len(cited) >= 2 else 'direct_match'
        elif effective_strategy == 'multi_experience' and len(cited) < 2:
            effective_strategy = 'direct_match'
        facts_block = format_facts_block(cited)
        partial = _is_partial_or_assistive(cited, clause)
        relevance_tier = 'partial_support' if partial else 'strong_direct'
        if is_skip:
            template_key = 'skip_cautious_with_facts'
        elif effective_strategy == 'direct_match' and partial:
            template_key = 'direct_match_partial'
        else:
            template_key = effective_strategy
        body = OPENING_TEMPLATES[template_key][style].format(
            lead=lead,
            facts=facts_block,
        )

    final_text = clean_zh_output(body)
    cited_ids = {fact['id'] for fact in cited}
    omitted_ids = [fact['id'] for fact in selected if fact['id'] not in cited_ids]
    uncited_reason = None
    if selected and not cited:
        uncited_reason = (
            '所选经历与当前岗位已核验职责未确认直接关联，系统未强行引用以避免失真；'
            '如你确认相关，可在编辑框中手动补充。'
        )
    elif omitted_ids:
        uncited_reason = (
            f'本次已引用 {len(cited)} 条高相关经历，其余 {len(omitted_ids)} 条未确认与当前岗位职责直接相关故未引用；'
            '如需补充可手动编辑。'
        )

    anchor = {
        'start': span[0],
        'end': span[1],
        'raw': excerpt,
        'match_mode': mode,
        'context_start': left,
        'context_end': right,
        'submitted_excerpt': quote,
    }
    detail = {
        'strategy': effective_strategy,
        'requested_strategy': choice.strategy,
        'opening_style': style,
        'relevance_tier': relevance_tier,
        'no_fact_anchored': no_fact_anchored,
        'omitted_fact_ids': omitted_ids,
        'filtered_unrelated_fact_ids': rejected_unrelated,
        'uncited_reason': uncited_reason,
        'hard_gate_warning': is_skip,
        'caution_notice': caution_notice,
        'pending_facts': pending_facts,
    }
    return final_text, cited, anchor, detail


render_v2_detailed = render_v3_detailed


def _render_r221_checked(text, raw, selected):
    """Replay the historical R2.1-R2.2.1 grounded-render-2 algorithm while preserving current injection guards."""
    from . import grounded_draft_r221

    q_report = quarantine_jd(text)
    if q_report.quarantined and not q_report.isolable:
        raise ValueError('draft_unisolable_injection')
    draft_text, cited, anchor, detail = grounded_draft_r221.render_r221(text, raw, selected)
    if anchor and q_report.overlaps(anchor['start'], anchor['end']):
        raise ValueError('draft_malicious_excerpt')
    if any(detect_control_instruction(item['text']) for item in cited):
        raise ValueError('draft_malicious_fact')
    return draft_text, cited, anchor, detail


def render_detailed(text, raw, selected, *, version=RENDER_VERSION, evaluation_context=None):
    if version == RENDER_VERSION_V1:
        draft_text, cited, anchor = render_v1(text, raw, selected)
        return draft_text, cited, anchor, {'strategy': None, 'opening_style': None, 'uncited_reason': None}
    if version == RENDER_VERSION_V2:
        return _render_r221_checked(text, raw, selected)
    if version == RENDER_VERSION:
        return render_v3_detailed(text, raw, selected, evaluation_context=evaluation_context)
    raise ValueError('unsupported_render_version')


def render(text, raw, selected, *, version=RENDER_VERSION, evaluation_context=None):
    draft_text, cited, anchor, _ = render_detailed(
        text, raw, selected, version=version, evaluation_context=evaluation_context
    )
    return draft_text, cited, anchor


def _expression_matches(expr, detail):
    if not isinstance(expr, dict):
        return True
    if (expr.get('strategy') != detail.get('strategy')
            or expr.get('opening_style') != detail.get('opening_style')
            or expr.get('omitted_fact_ids', []) != detail.get('omitted_fact_ids', [])
            or expr.get('uncited_reason') != detail.get('uncited_reason')
            or bool(expr.get('hard_gate_warning')) != bool(detail.get('hard_gate_warning'))):
        return False
    if 'caution_notice' in expr and expr.get('caution_notice') != detail.get('caution_notice'):
        return False
    if 'relevance_tier' in expr and expr.get('relevance_tier') != detail.get('relevance_tier'):
        return False
    if 'no_fact_anchored' in expr and bool(expr.get('no_fact_anchored')) != bool(detail.get('no_fact_anchored')):
        return False
    return True


def _replay_algorithms(render_version, provenance, task_payload):
    if render_version == RENDER_VERSION_V1:
        return ('v1',)
    if render_version == RENDER_VERSION:
        return ('v3',)
    if render_version != RENDER_VERSION_V2:
        return ()
    # R2.1-R2.2.1 and R2.5/R2.6 both emitted 'grounded-render-2' with different renderers.
    # Narrow by verifiable provenance markers and reject contradictory provenance.
    expr = provenance.get('expression') if isinstance(provenance.get('expression'), dict) else {}
    model_receipt = provenance.get('model_receipt') if isinstance(provenance.get('model_receipt'), dict) else {}
    metadata = model_receipt.get('metadata') if isinstance(model_receipt.get('metadata'), dict) else {}
    prompt_version = metadata.get('prompt_version')
    has_v3_markers = bool(
        provenance.get('deterministic_local_demo')
        or provenance.get('mode') == 'local-mock'
        or 'evaluation_context' in task_payload
        or any(key in expr for key in ('relevance_tier', 'hard_gate_warning', 'caution_notice', 'no_fact_anchored'))
        or prompt_version == 'grounded-draft-6'
    )
    has_r221_markers = bool(prompt_version and prompt_version != 'grounded-draft-6')
    if has_v3_markers and has_r221_markers:
        return ()
    if has_v3_markers:
        return ('v3',)
    if has_r221_markers:
        return ('r221',)
    return ('r221', 'v3')


def verify_replay(text, raw, selected, *, provenance, task_payload, expected_text, expected_cited, expected_anchor):
    """Exact deterministic replay verification for v1, legacy collided v2 (R2.2.1 or B1-A/B1-B), and v3."""
    render_version = provenance.get('render_version')
    text_sha256 = provenance.get('text_sha256')
    if digest(expected_text) != text_sha256:
        return False
    eval_ctx = task_payload.get('evaluation_context') if isinstance(task_payload, dict) else None
    for algo in _replay_algorithms(render_version, provenance, task_payload if isinstance(task_payload, dict) else {}):
        try:
            if algo == 'v1':
                replayed_text, replayed_cited, replayed_anchor = render_v1(text, raw, selected)
                detail = None
            elif algo == 'r221':
                replayed_text, replayed_cited, replayed_anchor, detail = _render_r221_checked(text, raw, selected)
            else:
                replayed_text, replayed_cited, replayed_anchor, detail = render_v3_detailed(
                    text, raw, selected, evaluation_context=eval_ctx,
                )
        except (ValueError, TypeError, KeyError):
            continue
        if (replayed_text == expected_text
                and replayed_cited == expected_cited
                and replayed_anchor == expected_anchor
                and digest(replayed_text) == text_sha256
                and (detail is None or _expression_matches(provenance.get('expression'), detail))):
            return True
    return False


def receipt(payload, raw, text, anchor, detail=None):
    record = {
        'mode': payload.get('source_mode', 'local-mock'),
        'render_version': RENDER_VERSION,
        'snapshot': payload['snapshot'],
        'jd_sha256': payload['sha256'],
        'structured_sha256': digest(raw),
        'text_sha256': digest(text),
        'anchor': anchor,
    }
    profile_info = payload.get('profile')
    if isinstance(profile_info, dict) and profile_info.get('version') is not None:
        record['profile_version'] = profile_info['version']
    if payload.get('evaluation_id') is not None:
        record['evaluation_id'] = payload['evaluation_id']
    if detail:
        expr = {
            'strategy': detail.get('strategy'),
            'opening_style': detail.get('opening_style'),
            'omitted_fact_ids': detail.get('omitted_fact_ids', []),
            'uncited_reason': detail.get('uncited_reason'),
        }
        if detail.get('hard_gate_warning'):
            expr['hard_gate_warning'] = True
            expr['caution_notice'] = detail.get('caution_notice')
        if detail.get('relevance_tier'):
            expr['relevance_tier'] = detail['relevance_tier']
        if detail.get('no_fact_anchored'):
            expr['no_fact_anchored'] = True
        record['expression'] = expr
    return record
