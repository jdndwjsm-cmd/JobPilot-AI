"""Interpret verified requirements against explicitly supplied profile fields.

Supports versioned dispatch so `general-release-1` reproduces exact historical behavior
while `general-release-2` adds:
- K-04: Pure generic soft competency layering (never downgrading mixed hard requirements).
- K-07: Independent degree-level / schooling / first-degree / major / degree-title / years /
  certificate verification, strict 1:1 skill synonyms separated from transferable skill hints,
  and CJK-aware Latin boundary matching (adapted from Resume-Matcher text_match.py, Apache-2.0).
"""
import re
from unicodedata import normalize

DEGREES = ('博士', '硕士', '本科', '大专', '高中')

# Legacy general-release-1 regexes (preserved for exact historical reproducibility).
SOFT_V1 = re.compile(
    r'^(?:需)?具备(?:良好(?:的)?|较强(?:的)?)?(?:跨部门沟通|沟通协调|沟通|团队合作|团队协作|协作|学习|抗压|表达)(?:能力|精神)?$|'
    r'^(?:责任心强|认真负责|积极主动)$'
)
EXPLICIT = re.compile(r'必须|硬性|必备|持证|不得|强制')
YEAR = re.compile(
    r'(?<![\d.])(\d{1,2})\s*年(?:经验|工作经验|相关经验|及以上|以上)|'
    r'(?:至少|不少于|不低于)\s*(\d{1,2})\s*年(?![半零又\d])'
)
DEGREE = re.compile('|'.join(DEGREES))
CERT = re.compile(
    r'(?:必[须需]持有|须持有|需持有|要求持有|持有|持)\s*([^，,；;。、]{2,40}?(?:证书|资格证|证|执照|资质))(?=$|[，,；;。、\s])'
)
SKILL = re.compile(
    r'(?:掌握|熟悉|精通|会使用|能使用|熟练使用|熟练掌握)\s*([A-Za-z][A-Za-z0-9+#._-]*(?: [A-Za-z0-9+#._-]+){0,2})'
)
ALIASES_V1 = {'powerbi': 'power bi', 'ms excel': 'excel', 'microsoft excel': 'excel'}

# CJK character class for boundary-aware Latin skill matching (inspired by Resume-Matcher text_match.py).
_CJK_CLASS = r'[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]'
_CJK_RE = re.compile(_CJK_CLASS)

# K-07: Strict 1:1 orthographic / abbreviation synonyms ONLY.
# Explicitly excludes non-equivalent pairs: Excel!=表格, CAD!=制图, Prompt!=Prompt Engineering, PRD!=需求文档.
STRICT_SKILL_SYNONYMS = {
    'powerbi': 'power bi',
    'power-bi': 'power bi',
    'power bi': 'power bi',
    'ms excel': 'excel',
    'microsoft excel': 'excel',
    '大语言模型': 'llm',
    'large language model': 'llm',
    'llm': 'llm',
    '检索增强生成': 'rag',
    'retrieval augmented generation': 'rag',
    'retrieval-augmented generation': 'rag',
    'rag': 'rag',
    '智能体': 'agent',
    'ai agent': 'agent',
    'agent': 'agent',
    '制造执行系统': 'mes',
    'mes': 'mes',
    '企业资源计划': 'erp',
    'erp': 'erp',
    '高级计划与排程': 'aps',
    'aps': 'aps',
    '商业智能': 'bi',
    '结构化查询语言': 'sql',
    '自然语言处理': 'nlp',
    'nlp': 'nlp',
    '光学字符识别': 'ocr',
    'ocr': 'ocr',
    '语音识别': 'asr',
    'asr': 'asr',
    '语音合成': 'tts',
    'tts': 'tts',
    'autocad': 'autocad',
    'prompt engineering': 'prompt engineering',
    '提示词工程': 'prompt engineering',
    'langchain': 'langchain',
    'langgraph': 'langgraph',
    'llamaindex': 'llamaindex',
    'dify': 'dify',
    'coze': 'coze',
    '扣子': 'coze',
    'finebi': 'finebi',
    '帆软bi': 'finebi',
}

# Extended canonical skill list for general-release-2 detection (hard skills only).
KNOWN_SKILLS_V2 = (
    'SQL', 'Excel', 'Python', 'Power BI', 'ERP', 'APS', 'MES', 'LLM', 'RAG', 'Agent',
    'Prompt Engineering', 'Dify', 'Coze', 'LangChain', 'LangGraph', 'LlamaIndex',
    'FastGPT', 'RAGFlow', 'AutoGen', 'CrewAI', 'Tableau', 'FineBI', 'Quick BI',
    'MySQL', 'PostgreSQL', 'Oracle', 'ClickHouse', 'PyTorch', 'TensorFlow', 'Docker',
    'Kubernetes', 'Linux', 'Git', 'Java', 'Go', 'TypeScript', 'JavaScript', 'React', 'Vue',
    'AutoCAD', 'SolidWorks', 'CAD', 'PRD', 'Axure', 'Figma', 'SAP', 'SPSS', 'SAS',
    'NLP', 'OCR', 'ASR', 'TTS',
    '数据分析', '项目管理', '生产计划', '现场改善', '客户沟通', '英文沟通',
    '工业工程', '精益改善', '质量管理', '供应链管理', '需求分析', '产品规划', '竞品分析',
    '模型评测', '提示词工程', '大语言模型', '检索增强生成', '智能体', '制造执行系统',
)

# K-07: Transferable / sibling tool groups (ONLY generate hints; NEVER satisfy hard skill requirement!).
TRANSFERABLE_GROUPS = (
    ('AI 智能体/工作流编排框架', frozenset({'dify', 'coze', 'langchain', 'langgraph', 'llamaindex', 'fastgpt', 'ragflow', 'autogen', 'crewai'})),
    ('BI 可视化分析工具', frozenset({'power bi', 'tableau', 'finebi', 'quick bi', 'superset', 'metabase'})),
    ('关系型/分析型数据库', frozenset({'mysql', 'postgresql', 'sql server', 'oracle', 'clickhouse', 'hive sql', 'sqlite'})),
    ('企业 ERP 套件', frozenset({'sap', '金蝶', '用友', 'oracle erp'})),
    ('深度学习框架', frozenset({'pytorch', 'tensorflow', 'paddlepaddle', 'jax'})),
    ('工业制图软件', frozenset({'autocad', 'solidworks', 'catia', 'ug', 'proe'})),
)

# K-04: Anti-downgrade guard for soft requirement detection.
# Any clause containing ANY hard/verifiable cue is NEVER classified as pure soft.
_HARD_GUARD_RE = re.compile(
    r'必须|硬性|必备|持证|不得|强制|仅限|只接受|'
    r'\d+\s*年|经验|年限|以上|'
    r'学历|本科|硕士|博士|大专|高中|全日制|统招|第一学历|985|211|双一流|专业|学位|双证|'
    r'证书|资格证|资质|执照|认证|上岗|驾照|'
    r'英语|英文|日语|韩语|德语|法语|俄语|外语|CET|四级|六级|雅思|托福|IELTS|TOEFL|N1|N2|读写|口语流利|工作语言|'
    r'[A-Za-z]{2,}|C\+\+|C#|R语言|'
    r'编程|算法|模型|数据库|数据分析|数据挖掘|数据清洗|产品设计|原型设计|需求文档|项目管理|'
    r'生产计划|排产|供应链|财务|会计|审计|法务|销售业绩|客户资源|驾驶|'
    r'机电|电气|热工|化工|仪器|校准|检测|检验|巡检|代码|开发|架构|运维|测试|部署|调优|'
    r'绘图|制图|建模|工艺|品质|质量体系|精益|工业工程|现场改善|客户沟通',
    re.I,
)

# Pure generic soft competency trait atoms (only matched AFTER _HARD_GUARD_RE is negative).
_SOFT_TRAIT = (
    r'(?:跨部门|跨团队|内外部)?(?:沟通协调|沟通表达|沟通协作|沟通|表达|协同|协作)'
    r'|团队(?:合作|协作|精神|意识|沟通)'
    r'|自驱力?|自我驱动|主动性|积极主动|主观能动性'
    r'|责任心强?|认真负责|踏实负责|敬业精神?|高度负责|有责任感'
    r'|抗压|承压|心理素质'
    r'|学习(?:能力|意愿|热情)?|快速学习|持续学习|善于学习|好奇心'
    r'|执行力|落[实]执行|结果导向|目标导向'
    r'|逻辑思维|思维清晰|条理清晰|分析思考|问题解决(?:意识|思维|能力)?'
    r'|服务意识|客户意识|用户思维|大局观|同理心'
    r'|细致|细心|耐心|严谨|认真细致|细心严谨'
    r'|适应能力|拥抱变化|开放心态|创新意识|热爱(?:工作|学习|探索|科技|行业)'
)
_SOFT_PREFIX = r'(?:(?:需|需要|须|要)?(?:具备|具有|拥有|有|富有|保持|善于|擅长)|良好的?|较强的?|优秀的?|出色的?|高度的?|极强的?|一定的?)*'
_SOFT_SUFFIX = r'(?:能力|精神|意识|素质|心态|习惯|品质|强|好|佳)?'
_SOFT_ATOM_RE = re.compile(rf'^{_SOFT_PREFIX}(?:{_SOFT_TRAIT}){_SOFT_SUFFIX}$')
_SOFT_CLAUSE_SPLIT = re.compile(r'[、，,；;和与及并且]+')

# K-07: Education / schooling / major / degree-title parsing regexes.
_EXACT_DEGREE_RE = re.compile(r'(?:仅限|只接受|限)\s*(?:全日制\s*)?(博士|硕士|本科|大专|高中)(?!及以上|以上|或以上)')
_NON_FULLTIME_RE = re.compile(r'非全日制|自考|成考|成人|函授|在职|电大|网教|夜大')
_FULLTIME_RE = re.compile(r'(?<!非)全日制|统招')
_FIRST_DEGREE_RE = re.compile(r'第一学历|985|211|双一流|海外名校|QS\s*前?\d+', re.I)
_DEGREE_TITLE_RE = re.compile(r'(博士学位|硕士学位|学士学位|双证|学位证?)')
_MAJOR_REQ_RE = re.compile(
    r'((?:[A-Za-z\u4e00-\u9fff/、和与及]{2,28}?)(?:等相关|相关|类)?专业|理工科(?:背景|专业)?|工科(?:背景|专业)?|商科(?:背景|专业)?)'
)
_MAJOR_PREFERRED_RE = re.compile(r'(?:专业|背景)\s*(?:优先|加分|更佳|者优先)')

# Discipline family mapping for deterministic major matching/mismatching (never guesses unknown majors).
_MAJOR_FAMILIES = (
    ('cs_ai', ('计算机', '软件工程', '人工智能', '数据科学', '信息工程', '电子信息', '自动化', '通信工程', '网络工程', '信息管理', '智能科学')),
    ('math_stat', ('数学', '统计学', '应用数学', '信息与计算科学', '概率')),
    ('industrial_mfg', ('工业工程', '机械', '机械工程', '智能制造', '制造工程', '自动化', '测控', '材料', '热能', '热工', '电气', '机电', '过程装备')),
    ('econ_mgmt', ('经济', '金融', '管理', '工商管理', '供应链', '物流管理', '市场营销', '财务', '会计')),
    ('humanities', ('汉语言', '中文', '历史', '哲学', '新闻', '法学', '外语', '英语', '艺术', '设计', '音乐', '教育', '心理学')),
)

_REQUIREMENT_GROUP_BREAK = re.compile(r'[,;。\n]+')
_AND_REQUIREMENT = re.compile(
    r'以及|而且|并且|(?<![合兼一])并(?!发|行|购|非|不|网|联|且|无|未|列|存|重|入|轨)|'
    r'同时|还(?:需|须|要)(?=\s*[^,;])|另(?:需|须|外需)(?=\s*[^,;])|兼备|'
    r'和|与|及(?!以上|以下|格)|且|、|(?<!\w)and(?!\w)|&|(?<!\+)\+(?!\+)',
    re.I,
)
_OR_REQUIREMENT = re.compile(r'或者|或(?!以上|以下|更)|二选一|可替代|(?<!\w)or(?!\w)', re.I)
_LEADING_REQUIREMENT = re.compile(r'^(?:并且|以及|同时|且|而且)\s*')
_PAREN_CLAUSE = re.compile(r'\(([^()]{2,80})\)')
_PAREN_EXAMPLE = re.compile(r'^(?:如|例如|比如|包括|含|即|指|熟练|精通|熟悉|了解|初级|中级|高级|相关|及以上|以上)')
_NAMED_DISCIPLINES = (
    '计算机科学与技术', '信息与计算科学', '机械设计制造及其自动化',
    '电气工程及其自动化', '测控技术与仪器', '工业工程与管理',
)
_MAJOR_LIST_ITEM = '|'.join(re.escape(item) for item in sorted(
    set(_NAMED_DISCIPLINES).union(*(terms for _, terms in _MAJOR_FAMILIES)),
    key=lambda term: (-len(term), term),
))
_MAJOR_NAME_OR_LIST = re.compile(
    rf'(?:{"|".join(_NAMED_DISCIPLINES)})|'
    rf'(?:{_MAJOR_LIST_ITEM})(?:\s*[、和与及]\s*(?:{_MAJOR_LIST_ITEM}))+(?=(?:等相关|相关|类)?专业)'
)


def _split_parenthetical_requirements(group):
    """Extract non-example parenthetical requirements so '(需适应高温作业)' cannot hide inside a matched clause."""
    extras = []
    def _collect(match):
        inner = match.group(1).strip()
        if not inner or _PAREN_EXAMPLE.match(inner):
            return match.group(0)
        # Keep education/major/year parentheticals inline so the parent clause parses them natively.
        if DEGREE.search(inner) or _FULLTIME_RE.search(inner) or _MAJOR_REQ_RE.search(inner) or YEAR.search(inner):
            return match.group(0)
        extras.append(inner)
        return ''
    cleaned = _PAREN_CLAUSE.sub(_collect, group).strip()
    return [item for item in (cleaned, *extras) if item]


def _required_parts(group):
    """Split conjunctions while retaining recognized names and lists of majors."""
    major_spans = [match.span() for match in _MAJOR_NAME_OR_LIST.finditer(group)]
    start = 0
    parts = []
    for connector in _AND_REQUIREMENT.finditer(group):
        if any(left <= connector.start() < right for left, right in major_spans):
            continue
        parts.append(group[start:connector.start()].strip())
        start = connector.end()
    parts.append(group[start:].strip())
    return [part for part in parts if part]


def key(value, *, strict_v2=False):
    normalized = ' '.join(normalize('NFKC', value).casefold().split())
    table = STRICT_SKILL_SYNONYMS if strict_v2 else ALIASES_V1
    return table.get(normalized, normalized)


def inventory(profile, name, *, strict_v2=False):
    return {key(piece, strict_v2=strict_v2) for piece in re.split(r'[,，;；、\n/]', profile.get(name, '')) if piece.strip()}


def contains(text, skill, *, strict_v2=False):
    norm_skill = key(skill, strict_v2=strict_v2)
    norm_text = ' '.join(normalize('NFKC', text).casefold().split())
    if not norm_skill:
        return False
    # Check both canonical skill and any strict synonym pointing to the same canonical key.
    candidates = [norm_skill]
    if strict_v2:
        for alias, target in STRICT_SKILL_SYNONYMS.items():
            if target == norm_skill and alias not in candidates:
                candidates.append(alias)
    for token in candidates:
        if _CJK_RE.search(token):
            if token in norm_text:
                return True
        else:
            escaped = re.escape(token)
            if strict_v2:
                pattern = rf'(?:(?<![a-z0-9+#._-])|(?<={_CJK_CLASS})){escaped}(?:(?![a-z0-9+#._-])|(?={_CJK_CLASS}))'
            else:
                pattern = rf'(?<![a-z0-9+#._-]){escaped}(?![a-z0-9+#._-])'
            if re.search(pattern, norm_text):
                return True
    return False


def is_pure_soft_requirement(raw: str) -> bool:
    """Return True ONLY when a requirement clause consists exclusively of generic soft traits.

    Mixed hard + soft clauses return False so hard requirements can never be downgraded.
    """
    cleaned = raw.strip().strip('。；;，,')
    if not cleaned or len(cleaned) > 80:
        return False
    if _HARD_GUARD_RE.search(cleaned):
        return False
    if SOFT_V1.fullmatch(cleaned):
        return True
    parts = [p.strip() for p in _SOFT_CLAUSE_SPLIT.split(cleaned) if p.strip()]
    if not parts:
        return False
    return all(bool(_SOFT_ATOM_RE.fullmatch(part)) for part in parts)


def _parse_profile_education(edu_text: str) -> dict:
    """Parse explicitly supplied profile education without fabricating missing attributes."""
    raw = normalize('NFKC', edu_text or '').strip()
    if not raw or re.search(r'在读|非(?:本科|硕士|博士|大专)|或|预计|肄业|结业', raw):
        return {'level': None, 'schooling': None, 'major': None, 'degree_title': None, 'first_degree': None}
    levels = DEGREE.findall(raw)
    unique_levels = list(dict.fromkeys(levels))
    level = unique_levels[0] if len(unique_levels) == 1 else None
    schooling = None
    if _NON_FULLTIME_RE.search(raw):
        schooling = '非全日制'
    elif _FULLTIME_RE.search(raw):
        schooling = '全日制'
    title_match = _DEGREE_TITLE_RE.search(raw)
    degree_title = title_match.group(1) if title_match else None
    first_degree = 'declared' if _FIRST_DEGREE_RE.search(raw) else None
    # Optional explicit major after separator or inside parentheses (e.g. '全日制本科·计算机科学与技术' or '硕士（工业工程专业）').
    major = None
    m_paren = re.search(r'[（(]([^()（）]{2,24})[)）]', raw)
    if m_paren and not _NON_FULLTIME_RE.search(m_paren.group(1)):
        major = m_paren.group(1).strip()
    else:
        parts = [p.strip() for p in re.split(r'[·•|/，,\s]+', raw) if p.strip()]
        for part in parts:
            if not DEGREE.search(part) and not _FULLTIME_RE.search(part) and not _NON_FULLTIME_RE.search(part) and not _DEGREE_TITLE_RE.search(part):
                if len(part) >= 2 and re.search(r'[\u4e00-\u9fff]', part):
                    major = part
                    break
    return {
        'level': level,
        'schooling': schooling,
        'major': major,
        'degree_title': degree_title,
        'first_degree': first_degree,
    }


def _major_families_of(text: str) -> set[str]:
    found = set()
    for fam, terms in _MAJOR_FAMILIES:
        if any(t in text for t in terms):
            found.add(fam)
    if re.search(r'理工科|工科', text):
        found.update({'cs_ai', 'math_stat', 'industrial_mfg'})
    if '商科' in text:
        found.add('econ_mgmt')
    return found


def _compare_major(req_major: str, actual_major: str | None) -> str:
    """Return 'match', 'gap', or 'unknown' conservatively."""
    if not actual_major:
        return 'unknown'
    clean_req = re.sub(r'(?:等相关|相关|类)?专业$', '', req_major).strip()
    clean_act = re.sub(r'专业$', '', actual_major).strip()
    if clean_act and (clean_act in clean_req or any(tok in clean_act for tok in re.split(r'[/、和与及]', clean_req) if len(tok) >= 2)):
        return 'match'
    req_fams = _major_families_of(req_major)
    act_fams = _major_families_of(actual_major)
    if req_fams and act_fams:
        if req_fams & act_fams:
            return 'match'
        return 'gap'
    return 'unknown'


def _transferable_hint(missing_skill: str, declared: set[str], raw_declared_map: dict[str, str]) -> str | None:
    ckey = key(missing_skill, strict_v2=True)
    for group_label, members in TRANSFERABLE_GROUPS:
        if ckey in members:
            overlap = sorted(declared & members)
            if overlap:
                shown = '、'.join(raw_declared_map.get(item, item) for item in overlap[:2])
                return f'已有相近{group_label}经验（{shown}），与岗位要求的 {missing_skill} 存在迁移参考，但不能替代硬要求'
    return None


def _assess_atomic_clause_v2(raw, profile, declared, raw_declared_map, qualifications, known_pool):
    """Evaluate one non-alternative requirement clause under general-release-2 rules."""
    match_items, gaps, unknown, hints = [], [], [], []
    if is_pure_soft_requirement(raw):
        hints.append(raw)
        return match_items, gaps, unknown, hints, True

    identified = False

    # 1. Years of experience
    years = YEAR.search(raw)
    if years and not re.search(r'\d\s*年?\s*[-–—~至到]\s*\d|约\s*\d|\d\s*年半|不满|最多|不足', raw):
        value = next(x for x in years.groups() if x is not None)
        actual = re.fullmatch(r'(\d{1,2})\s*年?', normalize('NFKC', profile.get('years', '')).strip())
        target = unknown if actual is None else match_items if int(actual[1]) >= int(value) else gaps
        target.append(f'{value} 年经验')
        identified = True
    elif re.search(r'\d\s*年', raw):
        unknown.append('年限条件待确认')
        identified = True

    # 2. Education level + schooling + first-degree + degree title + major (INDEPENDENT checks!)
    edu = _parse_profile_education(profile.get('education', ''))
    degrees = list(dict.fromkeys(DEGREE.findall(raw)))
    if degrees:
        exact_hit = _EXACT_DEGREE_RE.search(raw)
        if exact_hit:
            req_degree = exact_hit.group(1)
            if edu['level'] is None:
                unknown.append(f'仅限{req_degree}学历待确认')
            elif edu['level'] == req_degree:
                match_items.append(req_degree)
            else:
                gaps.append(f'仅限{req_degree}')
            identified = True
        elif len(degrees) == 1:
            req_degree = degrees[0]
            if edu['level'] is None:
                unknown.append(req_degree)
            elif DEGREES.index(edu['level']) <= DEGREES.index(req_degree):
                match_items.append(req_degree)
            else:
                gaps.append(req_degree)
            identified = True
        elif len(degrees) == 2 and re.search(r'或|及以上|以上|/|、', raw):
            # e.g. '硕士或博士学历' -> lowest accepted is the higher index in DEGREES.
            min_degree = max(degrees, key=lambda d: DEGREES.index(d))
            if edu['level'] is None:
                unknown.append(f'{min_degree}及以上学历待确认')
            elif DEGREES.index(edu['level']) <= DEGREES.index(min_degree):
                match_items.append(min_degree)
            else:
                gaps.append(min_degree)
            identified = True
        else:
            unknown.append('学历条件待确认')
            identified = True

    # 2b. Schooling (全日制 / 统招) checked independently (does NOT suppress degree gap!)
    if _FULLTIME_RE.search(raw):
        if edu['schooling'] == '全日制':
            match_items.append('全日制学历')
        elif edu['schooling'] == '非全日制':
            gaps.append('全日制学历')
        else:
            unknown.append('全日制/统招学制待确认')
        identified = True

    # 2c. First-degree / school tier (第一学历 / 985 / 211 / 双一流)
    if _FIRST_DEGREE_RE.search(raw):
        unknown.append('第一学历/院校背景待确认')
        identified = True

    # 2d. Academic degree title (学士/硕士/博士学位 / 双证)
    title_req = _DEGREE_TITLE_RE.search(raw)
    if title_req:
        req_title = title_req.group(1)
        if edu['degree_title'] and (edu['degree_title'] == req_title or req_title == '学位'):
            match_items.append(req_title)
        else:
            unknown.append('学位条件待确认')
        identified = True

    # 2e. Major requirement (mandatory vs preferred; '相关专业' is STILL mandatory unless marked 优先!)
    major_hit = _MAJOR_REQ_RE.search(raw)
    if major_hit:
        req_major = major_hit.group(1).strip()
        if _MAJOR_PREFERRED_RE.search(raw[major_hit.start():]):
            hints.append(f'{req_major}优先')
        else:
            outcome = _compare_major(req_major, edu['major'])
            if outcome == 'match':
                match_items.append(req_major)
            elif outcome == 'gap':
                gaps.append(f'专业要求（{req_major}）')
            else:
                unknown.append(f'专业要求待确认（{req_major}）')
        identified = True

    # 3. Certificates / licenses
    certs = [hit[1].strip() for hit in CERT.finditer(raw)]
    for cert in certs:
        target = match_items if key(cert, strict_v2=True) in qualifications else gaps if profile.get('qualifications_complete') else unknown
        target.append(cert)
        identified = True

    # 4. Hard skills (strict synonyms ONLY; transferable skills produce hints, never match!)
    skills = {}
    for skill in known_pool:
        if contains(raw, skill, strict_v2=True):
            ck = key(skill, strict_v2=True)
            skills.setdefault(ck, skill)
    for hit in SKILL.finditer(raw):
        token = hit[1].strip()
        ck = key(token, strict_v2=True)
        if ck not in skills and not any(contains(token, existing, strict_v2=True) for existing in skills.values()):
            skills[ck] = token
    for ck, skill in sorted(skills.items(), key=lambda pair: pair[0]):
        if ck in declared:
            match_items.append(skill)
        else:
            target = gaps if profile.get('skills_complete') else unknown
            target.append(skill)
            hint = _transferable_hint(skill, declared, raw_declared_map)
            if hint:
                hints.append(hint)
        identified = True

    # 5. Language level guard (never silently ignored)
    if re.search(r'英语|英文|日语|韩语|德语|法语|CET|四级|六级|雅思|托福|IELTS|TOEFL|N1|N2', raw, re.I) and '英文沟通' not in skills.values():
        unknown.append('语言能力要求待确认')
        identified = True

    if not identified or (not certs and re.search(r'资质|证书|执照|资格证', raw)):
        unknown.append('需人工核对必需条件')

    return match_items, gaps, unknown, hints, identified


def _assess_alternatives_v2(raw, profile, declared, raw_declared_map, qualifications, known_pool):
    branches = [branch.strip() for branch in _OR_REQUIREMENT.split(raw)]
    # A trailing 二选一 labels the list. An empty operand elsewhere has unknown scope.
    if raw.endswith('二选一'):
        branches.pop()
    if len(branches) < 2 or not all(branches):
        return [], [], ['需核对替代条件的适用范围'], []

    skill_lead = re.match(r'^(?:必须|需要|需|要求)?(?:掌握|熟悉|精通|具备|持有)\s*', branches[0])
    degree_lead = re.match(
        r'^((?:仅限|只接受|限)\s*)?((?:全日制|统招)\s*)?(?:博士|硕士|本科|大专|高中)',
        branches[0],
    )
    major_tail = re.search(r'((?:等相关|相关|类)?专业(?:\s*(?:优先|加分|更佳|者优先))?)$', branches[-1])
    for index in range(1, len(branches)):
        branch = branches[index]
        if degree_lead and DEGREE.match(branch):
            prefix = ''
            if degree_lead.group(1) and not _EXACT_DEGREE_RE.match(branch):
                prefix += degree_lead.group(1)
            if degree_lead.group(2) and not _FULLTIME_RE.search(branch) and not _NON_FULLTIME_RE.search(branch):
                prefix += degree_lead.group(2)
            if prefix:
                branches[index] = prefix + branch
        elif skill_lead and re.fullmatch(r'[A-Za-z][A-Za-z0-9+#._ -]*', branch):
            branches[index] = skill_lead[0] + branch
        elif skill_lead and '持有' in skill_lead[0] and re.fullmatch(r'[^\s]{2,40}(?:证书|证|执照|资质)', branch):
            branches[index] = '持有' + branch

    if major_tail:
        tail = major_tail.group(1)
        for index in range(len(branches) - 1):
            branch = branches[index]
            if (not _MAJOR_REQ_RE.search(branch) and not DEGREE.search(branch)
                    and not YEAR.search(branch) and not CERT.search(branch)
                    and re.fullmatch(r'[A-Za-z\u4e00-\u9fff/、]{2,20}', branch)):
                branches[index] = branch + tail

    results = [_assess_atomic_clause_v2(branch, profile, declared, raw_declared_map, qualifications, known_pool)
               for branch in branches]
    for matches, gaps, unknown, hints, _ in results:
        if matches and not gaps and not unknown:
            return matches, [], [], hints
    if all(hints and not matches and not gaps and not unknown for matches, gaps, unknown, hints, _ in results):
        return [], [], [], list(dict.fromkeys(hint for _, _, _, hints, _ in results for hint in hints))
    if all(gaps for _, gaps, _, _, _ in results):
        gap_labels = list(dict.fromkeys(gaps[0] for _, gaps, _, _, _ in results))
        return [], [' / '.join(gap_labels)], [], []
    return [], [], ['需核对替代条件满足情况'], [hint for _, _, _, hints, _ in results for hint in hints]


def assess_v1(quotes, preferred, profile, known_skills):
    """Exact general-release-1 implementation preserved for historical policy replay."""
    declared = inventory(profile, 'skills', strict_v2=False)
    qualifications = inventory(profile, 'qualifications', strict_v2=False)
    match_items, gaps, unknown, hints = [], [], [], []
    for quote in quotes:
        raw = normalize('NFKC', quote).strip().strip('。')
        raw = re.sub(r'^(?:[-*•]|\d+[.)、]|[①-⑳])\s*', '', raw)
        raw = re.sub(r'^(?:任职要求|任职资格)\s*[:：]\s*', '', raw)
        if not EXPLICIT.search(raw) and SOFT_V1.fullmatch(raw):
            hints.append(raw)
            continue
        if re.search(r'或|二选一|除外|但需|不强制|优先|加分|视情况', raw):
            unknown.append('需核对条件的适用范围')
            continue
        identified = False
        years = YEAR.search(raw)
        if years and not re.search(r'\d\s*年?\s*[-–—~至到]\s*\d|约\s*\d|\d\s*年半|不满|最多|不足', raw):
            value = next(x for x in years.groups() if x is not None)
            actual = re.fullmatch(r'(\d{1,2})\s*年?', normalize('NFKC', profile.get('years', '')).strip())
            target = unknown if actual is None else match_items if int(actual[1]) >= int(value) else gaps
            target.append(f'{value} 年经验')
            identified = True
        degrees = DEGREE.findall(raw)
        if len(degrees) == 1 and not re.search(r'仅限|只接受|全日制|第一学历|统招|学位|专业', raw):
            degree = degrees[0]
            actual = re.fullmatch(r'(?:全日制\s*)?(' + '|'.join(DEGREES) + ')', profile.get('education', '').strip())
            target = unknown if actual is None else match_items if DEGREES.index(actual[1]) <= DEGREES.index(degree) else gaps
            target.append(degree)
            identified = True
        certs = [hit[1].strip() for hit in CERT.finditer(raw)]
        for cert in certs:
            target = match_items if key(cert) in qualifications else gaps if profile.get('qualifications_complete') else unknown
            target.append(cert)
            identified = True
        skills = {key(skill): skill for skill in (*sorted(declared), *known_skills) if contains(raw, skill)}
        for hit in SKILL.finditer(raw):
            if not any(contains(hit[1], skill) for skill in skills):
                skills[key(hit[1])] = hit[1]
        for skill in sorted(skills.values(), key=key):
            target = match_items if key(skill) in declared else gaps if profile.get('skills_complete') else unknown
            target.append(skill)
            identified = True
        mixed = re.search(r'和|以及|且|同时|及(?!以上|以下)', raw)
        if mixed and len(skills) + len(certs) + bool(years) + bool(degrees) < 2:
            unknown.append('需核对复合任职条件')
        if (not identified or re.search(r'并(?:且|需|须|具备|持有|拥有)|同时|资质|证书|执照|资格证', raw) and not certs):
            unknown.append('需人工核对必需条件')
    preference_match = any(contains(text, skill) for text in preferred for skill in declared)
    return match_items, gaps, unknown, [*hints, *preferred], preference_match


def assess_v2(quotes, preferred, profile, known_skills):
    """general-release-2 requirement evaluator (K-04 + K-07)."""
    raw_declared_pieces = [piece.strip() for piece in re.split(r'[,，;；、\n/]', profile.get('skills', '')) if piece.strip()]
    raw_declared_map = {key(piece, strict_v2=True): piece for piece in raw_declared_pieces}
    declared = set(raw_declared_map.keys())
    qualifications = inventory(profile, 'qualifications', strict_v2=True)
    known_pool = list(dict.fromkeys([*raw_declared_pieces, *known_skills, *KNOWN_SKILLS_V2]))

    match_items, gaps, unknown, hints = [], [], [], []
    for quote in quotes:
        raw = normalize('NFKC', quote).strip().strip('。')
        raw = re.sub(r'^(?:[-*•·]|\d+[.)、]|[①-⑳])\s*', '', raw)
        raw = re.sub(r'^(?:任职要求|任职资格|任职条件|岗位要求)\s*[:：]\s*', '', raw)

        # Conditional / exception clauses stay conservative unknown.
        if re.search(r'除外|但需|不强制|视情况|优先|加分', raw) and not _MAJOR_PREFERRED_RE.search(raw):
            unknown.append('需核对条件的适用范围')
            continue

        if is_pure_soft_requirement(raw):
            hints.append(raw)
            continue

        groups = [
            item
            for chunk in _REQUIREMENT_GROUP_BREAK.split(raw)
            if chunk.strip()
            for item in _split_parenthetical_requirements(chunk.strip())
        ]
        for group in groups:
            group = _LEADING_REQUIREMENT.sub('', group)
            parts = _required_parts(group)
            if not parts:
                unknown.append('需核对复合任职条件')
                continue
            if _OR_REQUIREMENT.search(group):
                # An ungrouped mixture of AND and OR has no reliable substitution scope.
                if len(parts) != 1:
                    unknown.append('需核对替代条件的适用范围')
                    continue
                bm, bg, bu, bh = _assess_alternatives_v2(
                    group, profile, declared, raw_declared_map, qualifications, known_pool,
                )
                match_items.extend(bm)
                gaps.extend(bg)
                unknown.extend(bu)
                hints.extend(bh)
                continue

            for part in parts:
                bm, bg, bu, bh, identified = _assess_atomic_clause_v2(
                    part, profile, declared, raw_declared_map, qualifications, known_pool,
                )
                match_items.extend(bm)
                gaps.extend(bg)
                unknown.extend(bu if identified or len(parts) == len(groups) == 1
                               else ['需核对复合任职条件'])
                hints.extend(bh)

        if not groups:
            unknown.append('需人工核对必需条件')

    preference_match = any(contains(text, skill, strict_v2=True) for text in preferred for skill in raw_declared_pieces)
    dedup_hints = list(dict.fromkeys([*hints, *preferred]))
    return list(dict.fromkeys(match_items)), list(dict.fromkeys(gaps)), list(dict.fromkeys(unknown)), dedup_hints, preference_match


def assess(quotes, preferred, profile, known_skills, *, policy_version='general-release-2'):
    if policy_version == 'general-release-1':
        return assess_v1(quotes, preferred, profile, known_skills)
    return assess_v2(quotes, preferred, profile, known_skills)
