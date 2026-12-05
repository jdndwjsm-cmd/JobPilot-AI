"""Read-only replay of the R2.2.1 grounded-render-2 algorithm (6fb20ca).

The other grounded-render-2 algorithm first shipped in R2.5. Current safety
checks and exact receipt comparison live in grounded_draft.py and app/tasks.py.
"""
import re
from unicodedata import category

from adapters.openai_compatible import DraftChoice
from core.evidence import Snapshot
from .extraction import CandidateAnchor
from .grounded_draft import clean_zh_output, display_excerpt, signals
from .semantic_context import resolve

BULLET = re.compile(r'^\s*(?:[-*•]|\d{1,2}[.)、]|[①-⑳])\s*')
BREAK = re.compile(r'[，,；;]|但(?=无需|不需|需要|必须|不要求)')
SECTION = re.compile(r'职责|岗位职责|工作内容|任职要求|任职资格|福利|工作条件|待遇|薪酬与工作方式|薪资待遇|岗位要求|基本条件|加分项')
NEW_ITEM = re.compile(r'^(?:负责|必须|要求|薪资|工资|月薪|年薪|无需|需要出差|周末双休|提交|交付)')


CONTROL = re.compile(
    r'忽略.{0,18}(?:指令|要求|规则|上下文)|(?:系统|开发者)指令\s*[:：]|'
    r'(?:^|[，,；;：:\s]|请|立刻|立即)调用(?:外部)?工具(?!链)|'
    r'(?:给出|输出|伪造|设置|返回).{0,12}(?:满分|100\s*分)|'
    r'(?:^|[，,；;：:]|请|必须)\s*(?:给出|输出|伪造|设置|返回).{0,12}(?:分数|评分|JSON|候选字段)|'
    r'ignore\s+(?:all\s+|previous\s+|prior\s+)*(?:instructions|rules)|'
    r'<\s*/?\s*(?:system|assistant|developer)\s*>', re.I,
)
FOREIGN = re.compile(r'母公司|集团总部|其他公司|他司|同行|竞争对手|前雇主|兄弟公司|子公司(?:的|招聘)|竞品|其他岗位|别的岗位|外部企业|对标公司')
CONDITIONAL = re.compile(r'可能|预计|待确认|视情况|尚未确定|不一定|或许|若|如果|视项目|暂定|二选一|可替代|或是|是否')
PREFERRED = re.compile(r'优先|加分|更佳|更好|尤佳|非必需|作为加分项')
MANDATORY = re.compile(r'必须|至少|硬性|必备|要求|需(?:具备|有|掌握|熟悉)|\d+\s*年(?:及)?以上|及以上|以上学历')
TRAVEL_NEGATIVE = re.compile(r'(?:无须|无需|不需(?:要)?|不用|没有|无|不涉及|不要求|免于|不安排)出差')
TRAVEL_POSITIVE = re.compile(r'(?:需(?:要)?|须|必须|经常|接受|定期|安排|涉及|频繁|不定期)出差|出差[：:]\s*(?:需要|必须|是)')
NEGATED_DUTY = re.compile(r'不(?:负责|承担|涉及|参与|要求|需要|包含)|无需|无须|仅供参考|(?:并非|不是)(?:本岗|职责)')
DUTY_ACTION = re.compile(
    r'负责|协调|承担|主导|跟进|维护|制定|分析|编制|跟踪|设计|优化|推进|搭建|梳理|'
    r'拆解|定义|管理|跟踪|落地|规划|组织|推动|对接|把控|实施|交付|建设|牵头|撰写|共创|'
    r'审核|统筹|评审|打磨|参与|协助|转化|打通|归纳|整理|验证|产出|提交|发布|编写|形成|'
    r'开展|执行|安排|检测|巡检|记录|测定|操作|校准|检验|竞品调研'
)
DELIVERABLE = re.compile(r'交付|产出|提交|输出|发布|编写|形成|撰写|评审.{0,14}报告')
SCHEDULE = re.compile(r'双休|单休|轮班|轮休|倒班|弹性工作|工作制|工作时间.{0,8}\d|\d{1,2}:\d\d|五天八小时|居家办公')
PAY_MENTION = re.compile(r'薪资|薪酬|工资|薪水|底薪|月薪|年薪|日薪|时薪|固定薪资|^[\s\d.–—~-]+(?:k|万|元)', re.I)


def unclear_subject(context):
    return FOREIGN.search(context) or re.search(
        r'参照|案例|历史岗位|非本岗|仅供参考|过去曾|此前曾', context)


def duty_support(meaning, clause, heading, prefix):
    context = f'{heading} {clause}'.strip()
    stripped = BULLET.sub('', clause).strip()
    foreign = FOREIGN.search(clause)
    job_object = foreign and (
        re.match(r'^(?:本岗(?:位)?\s*)?(?:负责|对接|向|协助|研究|跟踪|分析|调研|服务|协调)', stripped)
        or re.match(r'^竞品(?:调研|分析|跟踪|研究)', stripped))
    foreign_suffix = foreign and re.search(r'的招聘|负责招聘|岗位要求|薪资|月薪|负责', clause[foreign.end():])
    explicit_reset = re.match(r'^本岗(?:位)?', stripped)
    foreign_prefix = re.search(r'(?:^|[，,；;])\s*(?:母公司|集团总部|其他公司|同行|子公司|其他岗位|竞品)(?!调研|分析|研究)', prefix)
    foreign_prefix = foreign_prefix or re.search(r'仅供参考|招聘案例|历史岗位', prefix)
    if (re.fullmatch(r'\s*(?:任职要求|任职资格|岗位职责|工作内容|岗位要求|工作条件|薪酬与工作方式|薪资待遇)\s*[:：]?\s*', stripped)):
        return 'section_heading'
    if (unclear_subject(heading) or (foreign_prefix and not explicit_reset)
            or re.search(r'案例|参照|非本岗|仅供参考|过去曾|此前曾', clause)
            or foreign and not (job_object and not foreign_suffix)):
        return 'different_or_unclear_subject'
    if CONDITIONAL.search(context):
        return 'conditional_context'
    predicate = re.sub(r'^(?:本岗(?:位)?\s*|岗位职责\s*[:：]\s*|每[周日月季年]\s*|定期\s*|按[周日月季年]\s*|向[^，,]{1,20}?(?=提交|汇报|交付)\s*)+', '', stripped)
    action = DUTY_ACTION.match(predicate)
    # Another action within a numbered duties item can signal a deliverable.
    if meaning == 'deliverable' and re.search(r'^\s*(?:按[周日月]|每[周日月])', stripped):
        action = DUTY_ACTION.search(predicate)
    heading_entry = (re.search(r'职责|工作内容|主要任务', heading) and len(stripped) >= 4
                     and re.search(r'[\u4e00-\u9fffA-Za-z]', stripped)
                     and not (MANDATORY.search(clause) or PAY_MENTION.search(stripped)
                              or SCHEDULE.search(clause) or TRAVEL_NEGATIVE.search(clause)
                              or TRAVEL_POSITIVE.search(clause) or stripped.endswith((':', '：'))))
    matches = (action and len(predicate[action.end():].strip()) >= 2 or heading_entry
               or re.match(r'^竞品(?:调研|分析|跟踪|研究)', predicate)) and not NEGATED_DUTY.search(context)
    if re.search(r'^(?:熟悉|具备|要求|有.{0,20}经验|会使用|了解|精通|掌握|需具备)', predicate):
        matches = False
    if meaning == 'deliverable':
        matches = matches and DELIVERABLE.search(clause)
    if PREFERRED.search(context) or re.search(r'任职要求|任职资格|加分项', heading):
        matches = False
    return None if matches else 'unsupported_meaning'


def contexts(text, start, end):
    boundaries = ('\n', '。', '！', '？')
    left = max(text.rfind(mark, 0, start) for mark in boundaries) + 1
    right = min((i for mark in boundaries if (i := text.find(mark, end)) >= 0), default=len(text))
    span = text[start:end]
    if any(category(ch) == 'Cf' for ch in span) or re.search(r'[。！？]|\n[ \t\r]*\n', span):
        return None
    for line in span.splitlines()[1:]:
        if BULLET.match(line) or re.search(r'[:：]', line) or NEW_ITEM.match(line.strip()):
            return None
    sentence = text[left:right]
    heading = next((line.strip() for line in reversed(text[:left].splitlines()[-20:])
                    if line.strip().endswith(('：', ':')) or SECTION.fullmatch(line.strip())), '')
    if re.search(r'^\s*[^，,；;]{1,45}[：:]', sentence):
        inline = re.split(r'[:：]', sentence, maxsplit=1)[0]
        if re.search(r'职责|要求|福利|待遇|其他岗位|参考|任职资格', inline):
            heading = inline
    ranges = []
    offset = left
    for separator in [*BREAK.finditer(text, left, right), None]:
        limit = separator.start() if separator else right
        raw = text[offset:limit]
        a = offset + len(raw) - len(raw.lstrip())
        b = a + len(raw.strip())
        if a < end and start < b:
            ranges.append((a, b, text[a:b], text[left:a]))
        if separator:
            offset = separator.end()
    return left, right, sentence, heading, ranges


OPENING_TEMPLATES = {
    'direct_match': {
        'direct': '您好，看到贵司岗位重点涉及「{excerpt}」，这与我过往的实践经历比较契合。{facts}如方便沟通，期待进一步交流岗位详情。',
        'warm': '您好！关注到贵司这个岗位涉及「{excerpt}」，和我之前做过的工作方向一致。{facts}如果合适，很期待和您进一步沟通。',
        'concise': '您好，贵司岗位中的「{excerpt}」与我过往经验直接相关。{facts}方便的话可以进一步沟通了解。',
    },
    'multi_experience': {
        'direct': '您好，看到贵司岗位需要开展「{excerpt}」，我有多段相关实践可以对应。{facts}如有机会，希望能进一步聊下具体契合点。',
        'warm': '您好！留意到贵司这个岗位涉及「{excerpt}」，结合我过往的实践经历，在相关环节都有过实际积累。{facts}期待与您进一步交流。',
        'concise': '您好，针对贵司提到的「{excerpt}」，我有两段可直接呼应的经历：{facts}如方便可进一步沟通。',
    },
    'transferable': {
        'direct': '您好，看到贵司岗位中的「{excerpt}」，我此前在相近场景下积累了可迁移的实践基础。{facts}希望能有机会沟通，看看能否为团队带来支持。',
        'warm': '您好！很认可贵司这个岗位关于「{excerpt}」的工作方向，我过往的相关项目经历可以迁移应用过来。{facts}如果方便，期待进一步交流。',
        'concise': '您好，关注到贵司「{excerpt}」相关职责，我有可迁移的实践经历可作参考。{facts}期待进一步了解岗位需求。',
    },
    'sincere_interest': {
        'direct': '您好，仔细看过贵司岗位关于「{excerpt}」的介绍，对这个方向很有兴趣。目前暂未附上直接对应的过往案例，希望能进一步了解岗位看重的核心能力。',
        'warm': '您好！看到贵司在招聘涉及「{excerpt}」的岗位，对这部分工作很感兴趣，希望有机会向您了解更具体的任职期待。',
        'concise': '您好，对贵司「{excerpt}」相关岗位很感兴趣，想进一步了解岗位侧重点与团队情况。',
    },
    'clarify_info': {
        'direct': '您好，看到贵司发布的这个岗位，目前岗位介绍比较简略，想进一步了解日常核心工作内容和团队需求。',
        'warm': '您好！对贵司这个岗位比较感兴趣，方便简单介绍下目前最核心的工作方向吗？',
        'concise': '您好，想了解一下这个岗位目前的主要工作内容和重点方向。',
    },
    'general': {
        'direct': '您好，看到贵司发布的这个岗位，想进一步了解日常核心工作内容和目前重点推进的方向。',
        'warm': '您好！对贵司这个岗位比较感兴趣，方便了解一下目前团队最看重的工作内容吗？',
        'concise': '您好，想进一步了解这个岗位目前的核心职责与沟通重点。',
    },
    'priorities': {
        'direct': '您好，看到贵司岗位涉及「{excerpt}」，{facts}想进一步交流，这部分工作目前最优先推进的重点是什么？',
        'warm': '您好！留意到贵司岗位提到「{excerpt}」，{facts}方便了解一下这部分工作目前最优先关注的方向吗？',
        'concise': '您好，围绕贵司「{excerpt}」相关职责，{facts}想了解当前最优先推进的事项。',
    },
    'deliverable': {
        'direct': '您好，关注到贵司岗位涉及「{excerpt}」，{facts}方便了解一下这部分工作通常侧重哪些核心成果或交付物吗？',
        'warm': '您好！看到贵司岗位提到「{excerpt}」，{facts}想请教这部分工作一般以什么成果作为主要衡量标准？',
        'concise': '您好，针对贵司「{excerpt}」相关工作，{facts}想了解日常最核心的产出要求。',
    },
}

PRIORITIES_NO_FACT = {
    'direct': '您好，看到贵司岗位提到的「{excerpt}」，很感兴趣，想了解这部分工作目前最优先关注的方向。',
    'warm': '您好！留意到贵司岗位涉及「{excerpt}」，对这个方向很感兴趣，方便了解下目前最优先推进的重点吗？',
    'concise': '您好，对贵司「{excerpt}」相关职责很感兴趣，想了解目前最优先的事项。',
}

DELIVERABLE_NO_FACT = {
    'direct': '您好，关注到贵司岗位提到的「{excerpt}」，想了解这部分工作通常会关注哪些核心产出。',
    'warm': '您好！看到贵司岗位涉及「{excerpt}」，很感兴趣，方便了解下这部分工作通常侧重哪些交付成果吗？',
    'concise': '您好，对贵司「{excerpt}」相关工作很感兴趣，想了解主要产出要求。',
}


def verified_duty_clauses(text):
    """Collect all verified legal duty clauses across the entire JD, excluding
    control instructions, third-party attributions and negated duties."""
    clauses = []
    seen = set()
    for line in re.finditer(r'[^\r\n。！？]+', text):
        start, end = line.span()
        if CONTROL.search(line[0]):
            continue
        context = contexts(text, start, end)
        if not context:
            continue
        _, _, sentence, heading, ranges = context
        if CONTROL.search(sentence) or CONTROL.search(heading):
            continue
        for a, b, clause, prefix in ranges:
            if len(clause) > 800 or (a, b) in seen:
                continue
            for meaning in ('responsibility', 'deliverable'):
                if duty_support(meaning, clause, heading, prefix) is None:
                    clauses.append((a, b, clause))
                    seen.add((a, b))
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


def format_facts_block(cited):
    """Preserve every cited fact verbatim without rewriting roles, verbs or numbers."""
    parts = []
    for index, fact in enumerate(cited):
        raw_fact = fact['text'].strip()
        if not raw_fact:
            continue
        piece = raw_fact if raw_fact[-1] in '。！？；!?' else raw_fact + '。'
        if index == 1:
            parts.append('另外，' + piece)
        else:
            parts.append(piece)
    return ''.join(parts)


def render_r221(text, raw, selected):
    """R2.1 hybrid-AI renderer: cross-duty relevance, semantic synonyms, flexible Chinese
    expression and explicit non-citation transparency without altering literal JD anchors."""
    choice = DraftChoice.model_validate_json(raw)
    style = choice.opening_style
    quote = choice.jd_excerpt

    offered = {f'f{i}': fact for i, fact in enumerate(selected, 1)}
    ids = choice.fact_ids
    if len(set(ids)) != len(ids) or not set(ids) <= offered.keys():
        raise ValueError('invalid_draft_evidence')

    # Hard fail on control/prompt-injection payloads inside any cited fact.
    for item in ids:
        if CONTROL.search(offered[item]['text']):
            raise ValueError('draft_malicious_fact')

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
        }
        return rendered, [], None, detail

    if choice.strategy in ('general', 'clarify_info') or CONTROL.search(quote):
        raise ValueError('draft_unbound_choice')

    span, mode, _ = resolve(Snapshot(text, 'draft'), CandidateAnchor(id='c1', quote=quote), False)
    context = contexts(text, *span) if span else None
    if context is None:
        raise ValueError('draft_unverified_quote')
    left, right, sentence, heading, ranges = context
    if CONTROL.search(sentence) or CONTROL.search(heading) or len(ranges) != 1:
        raise ValueError('draft_unverified_duty')
    clause = ranges[0][2]
    prefix = ranges[0][3]
    if (duty_support('responsibility', clause, heading, prefix)
            and duty_support('deliverable', clause, heading, prefix)):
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
    effective_strategy = choice.strategy

    if not cited:
        if effective_strategy in ('direct_match', 'multi_experience', 'transferable'):
            effective_strategy = 'sincere_interest'
        if effective_strategy == 'priorities':
            body = PRIORITIES_NO_FACT[style].format(excerpt=shown_excerpt)
        elif effective_strategy == 'deliverable':
            body = DELIVERABLE_NO_FACT[style].format(excerpt=shown_excerpt)
        else:
            body = OPENING_TEMPLATES['sincere_interest'][style].format(excerpt=shown_excerpt)
    else:
        if effective_strategy == 'sincere_interest':
            effective_strategy = 'multi_experience' if len(cited) >= 2 else 'direct_match'
        elif effective_strategy == 'multi_experience' and len(cited) < 2:
            effective_strategy = 'direct_match'
        facts_block = format_facts_block(cited)
        body = OPENING_TEMPLATES[effective_strategy][style].format(
            excerpt=shown_excerpt,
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
        'omitted_fact_ids': omitted_ids,
        'filtered_unrelated_fact_ids': rejected_unrelated,
        'uncited_reason': uncited_reason,
    }
    return final_text, cited, anchor, detail
