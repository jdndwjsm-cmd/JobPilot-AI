/* 100% Synthetic Public Demo Fixtures for JobPilot V2.0 Static Edition
 * Profile fields strictly aligned with RelayPreview synthetic values:
 *   name: '演示用户'
 *   target_roles: 'AI 应用实施 / 数字化产品经理 / 业务分析'
 *   background: '合成示例：业务流程梳理、数据分析与项目协作'
 *   target_cities: '城市 A / 城市 B / 城市 C'
 */
(() => {
  'use strict';

  function fakeSha256(seed) {
    let h1 = 0xdeadbeef ^ seed.length;
    let h2 = 0x41c6ce57 ^ seed.length;
    for (let i = 0; i < seed.length; i++) {
      const ch = seed.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    const parts = [];
    for (let k = 0; k < 8; k++) {
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      parts.push((((h1 >>> 0) ^ (k * 0x9e3779b9)) >>> 0).toString(16).padStart(8, '0'));
    }
    return parts.join('').slice(0, 64);
  }

  const SYNTHETIC_PROFILE = Object.freeze({
    profile_version: 'pub-syn-profile-v2.0',
    synthetic: true,
    name: '演示用户',
    background: '合成示例：业务流程梳理、数据分析与项目协作',
    target_roles: 'AI 应用实施 / 数字化产品经理 / 业务分析',
    target_cities: '城市 A / 城市 B / 城市 C',
    skills: [
      '业务流程梳理',
      '需求分析',
      'SQL 数据分析',
      '跨部门项目协作',
      'AI 工作流编排',
      'MES / 数字化上线验证',
      'Python 脚本自动化',
    ],
    verified_experiences: [
      {
        id: 'exp-1',
        label: '制造流程数字化与需求验证',
        summary: '主导业务需求梳理、流程建模、原型验证与跨团队上线协作（合成示例）',
      },
      {
        id: 'exp-2',
        label: 'SQL 与 Python 指标分析与自动化',
        summary: '使用 SQL 和 Python 构建业务指标看板与自动化校验脚本，降低人工核对耗时（合成示例）',
      },
      {
        id: 'exp-3',
        label: 'AI 应用落地与提示词评测',
        summary: '设计结构化提示词、人工标注基准与多维评测闭环，保障输出可追溯（合成示例）',
      },
    ],
  });

  // 18 rich synthetic historical JDs used by KB (history query, similar jobs, full-cohort capability analysis, gap analysis) & RAG Eval discovery
  const KB_CORPUS_RAW = [
    {
      detail_id: 1001, posting_id: 101, platform: 'boss', city: '城市 A', company: '云帆智造科技（合成）',
      title: 'AI 应用实施顾问（制造数字化）', salary: '20-30K·14薪', scale: '500-999人', experience: '1-3年',
      observed_at: '2026-12-10', effective_status: 'active_historical', version: 'v2',
      jd: '岗位职责：\n1. 面向制造与供应链客户推进 AI 应用实施与业务流程梳理，将大模型工作流嵌入既有 MES / ERP 场景。\n2. 负责客户需求分析、Prompt 工程与评测用例设计，组织跨部门项目协作与 UAT 验收。\n3. 运用 SQL 与 Python 搭建数据质量核验脚本，输出可复核的效果报告。\n任职要求：\n1. 熟悉业务流程梳理、需求分析及数字化项目交付方法。\n2. 具备 SQL 数据分析、Python 脚本自动化或 AI 工作流编排经验优先；有 RAG 检索评测经验加分。\n3. 良好的客户沟通与文档撰写能力。',
      capabilities: ['AI 工作流编排', '业务流程梳理', '需求分析', 'SQL 数据分析', 'Python 脚本自动化', 'MES / 数字化上线验证', 'RAG 检索与评测', 'Prompt 工程'],
    },
    {
      detail_id: 1002, posting_id: 102, platform: 'zhaopin', city: '城市 A', company: '岚桥精密工业（合成）',
      title: '制造数字化产品经理（MES / 计划排程）', salary: '18-28K·13薪', scale: '1000-9999人', experience: '3-5年',
      observed_at: '2026-12-11', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责工厂 MES 与生产计划排程系统的需求分析、原型设计与迭代规划。\n2. 深入车间开展业务流程梳理，推动跨部门项目协作与现场上线验证。\n3. 建立关键交付指标体系，使用 SQL 数据分析定位产线瓶颈。\n任职要求：\n1. 熟悉 MES / 数字化上线验证流程，具备独立撰写 PRD 与验收标准的能力。\n2. 掌握 SQL 数据分析与基础可视化工具；了解工业大数据或 APS 排程优先。\n3. 无需 Kubernetes 底层运维经验。',
      capabilities: ['需求分析', '业务流程梳理', 'MES / 数字化上线验证', 'SQL 数据分析', '跨部门项目协作', 'PRD 原型设计'],
      negated: ['Kubernetes'],
    },
    {
      detail_id: 1003, posting_id: 103, platform: 'boss', city: '城市 B', company: '青藤智能系统（合成）',
      title: 'FDE 前置部署工程师 / AI 解决方案实施', salary: '22-35K·15薪', scale: '500-999人', experience: '1-3年',
      observed_at: '2026-12-12', effective_status: 'active_historical', version: 'v2',
      jd: '岗位职责：\n1. 驻场或远程协同大客户完成 AI Agent 与企业知识库 RAG 检索系统的集成落地。\n2. 拆解复杂业务需求，设计 AI 工作流编排与人审确认节点，保障数据边界与安全合规。\n3. 使用 Python 与 SQL 快速验证数据接口、构建离线评测集并跟踪指标收敛。\n任职要求：\n1. 熟悉 Python 脚本自动化、SQL 数据分析及 REST API 联调。\n2. 具备 RAG 检索与评测、Prompt 工程与跨部门项目协作经验。\n3. 熟悉 Docker 容器部署与 FastAPI 服务排查者加分。',
      capabilities: ['AI 工作流编排', 'RAG 检索与评测', 'Python 脚本自动化', 'SQL 数据分析', 'Prompt 工程', '需求分析', '跨部门项目协作', 'Docker 容器部署'],
    },
    {
      detail_id: 1004, posting_id: 104, platform: 'boss', city: '城市 A', company: '星辰装备集团（合成）',
      title: '工业工程与数字化改善工程师', salary: '16-24K·14薪', scale: '1000-9999人', experience: '1-3年',
      observed_at: '2026-12-09', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责装配产线标准工时、线平衡与业务流程梳理，制定数字化改善方案。\n2. 协同 IT 团队完成 MES / 数字化上线验证与异常处理闭环。\n3. 利用 SQL 数据分析与看板工具持续跟踪效率、良率与在制品指标。\n任职要求：\n1. 工业工程、自动化或信息管理相关背景，熟悉精益改善与业务流程梳理。\n2. 熟练使用 SQL 数据分析、Excel/Python 数据处理，具备跨部门项目协作能力。',
      capabilities: ['业务流程梳理', 'MES / 数字化上线验证', 'SQL 数据分析', 'Python 脚本自动化', '跨部门项目协作', '精益生产改善'],
    },
    {
      detail_id: 1005, posting_id: 105, platform: 'zhaopin', city: '城市 B', company: '明远数科软件（合成）',
      title: '高级业务分析师（供应链数字化）', salary: '20-28K·14薪', scale: '500-999人', experience: '3-5年',
      observed_at: '2026-12-08', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责供应链与计划模块的需求分析与业务流程梳理，输出数据字典与规则说明。\n2. 开展 SQL 数据分析、异常根因排查与指标体系建设，支持管理层决策。\n3. 协调研发、测试与业务方推进跨部门项目协作与版本验收。\n任职要求：\n1. 精通 SQL 数据分析，熟悉 Python 脚本自动化与 BI 报表设计。\n2. 具备供应链或制造行业需求分析及 PRD 原型设计经验。',
      capabilities: ['需求分析', '业务流程梳理', 'SQL 数据分析', 'Python 脚本自动化', '跨部门项目协作', 'PRD 原型设计', 'BI 指标看板'],
    },
    {
      detail_id: 1006, posting_id: 106, platform: 'boss', city: '城市 C', company: '启航云智科技（合成）',
      title: 'AI 产品经理（企业知识库与 Agent）', salary: '25-38K·15薪', scale: '1000-9999人', experience: '3-5年',
      observed_at: '2026-12-13', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责企业级知识库问答与多步骤 AI Agent 工作台的产品规划与 PRD 原型设计。\n2. 定义 RAG 检索与评测指标、人工标注规范与拒答安全边界，驱动检索召回与引用准确率提升。\n3. 与算法、前后端团队紧密开展跨部门项目协作，推动灰度发布与版本验收。\n任职要求：\n1. 深入理解 RAG 检索与评测、AI 工作流编排与 Prompt 工程。\n2. 具备优秀的需求分析、业务流程梳理与数据复盘能力（熟悉 SQL 数据分析优先）。',
      capabilities: ['PRD 原型设计', 'RAG 检索与评测', 'AI 工作流编排', 'Prompt 工程', '需求分析', '业务流程梳理', '跨部门项目协作', 'SQL 数据分析'],
    },
    {
      detail_id: 1007, posting_id: 107, platform: 'zhaopin', city: '城市 A', company: '恒通新能源制造（合成）',
      title: 'PMC 数字化与计划优化专员', salary: '15-22K·13薪', scale: '1000-9999人', experience: '1-3年',
      observed_at: '2026-12-07', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责主生产计划排程规则梳理与异常追踪，参与 MES / 数字化上线验证。\n2. 运用 SQL 数据分析与 BI 指标看板监控齐套率、交付周期与库存周转。\n3. 协助推进跨部门项目协作，固化标准化作业流程。\n任职要求：\n1. 具备业务流程梳理、需求分析及 SQL 数据分析能力。\n2. 熟悉精益生产改善或计划排程工具者优先。',
      capabilities: ['业务流程梳理', 'MES / 数字化上线验证', 'SQL 数据分析', 'BI 指标看板', '跨部门项目协作', '需求分析', '精益生产改善'],
    },
    {
      detail_id: 1008, posting_id: 108, platform: 'boss', city: '城市 B', company: '数智工场网络（合成）',
      title: 'AI 评测与数据运营专家', salary: '18-26K·14薪', scale: '100-499人', experience: '1-3年',
      observed_at: '2026-12-06', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 搭建大模型与 RAG 检索与评测体系，制定人工标注指南与双盲复核流程。\n2. 使用 Python 脚本自动化处理评测集切分、错误归因与版本回归对比。\n3. 配合产品与研发团队完成 Prompt 工程调优及业务流程梳理。\n任职要求：\n1. 熟悉 RAG 检索与评测、Prompt 工程、Python 脚本自动化与 SQL 数据分析。\n2. 严谨细致，具备高质量需求分析与跨部门项目协作经验。',
      capabilities: ['RAG 检索与评测', 'Python 脚本自动化', 'Prompt 工程', 'SQL 数据分析', '业务流程梳理', '需求分析', '跨部门项目协作'],
    },
    {
      detail_id: 1009, posting_id: 109, platform: 'boss', city: '城市 C', company: '智汇供应链科技（合成）',
      title: '数字化交付项目经理', salary: '22-32K·14薪', scale: '1000-9999人', experience: '5-10年',
      observed_at: '2026-12-05', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 统筹大型制造客户数字化平台（MES/WMS/BI）的端到端交付，把控里程碑与风险。\n2. 组织高层访谈、需求分析与业务流程梳理，管理跨部门项目协作与客户验收。\n3. 沉淀交付方法论并推进标准化工具复用。\n任职要求：\n1. 5年以上 B 端数字化交付管理经验，熟悉 MES / 数字化上线验证与 BI 指标看板。\n2. 持有 PMP 认证优先，具备出色沟通与风险管控能力。',
      capabilities: ['需求分析', '业务流程梳理', '跨部门项目协作', 'MES / 数字化上线验证', 'BI 指标看板', 'PMP 项目管理'],
    },
    {
      detail_id: 1010, posting_id: 110, platform: 'zhaopin', city: '城市 A', company: '华科智能检测（合成）',
      title: '业务数据分析师（产品与运营）', salary: '17-25K·14薪', scale: '500-999人', experience: '1-3年',
      observed_at: '2026-12-04', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 基于 SQL 数据分析与 Python 脚本自动化，搭建核心漏斗与留存监控体系。\n2. 构建 BI 指标看板，围绕异常波动开展专题分析并输出可执行建议。\n3. 参与产品需求分析与 A/B 实验方案设计，推动跨部门项目协作。\n任职要求：\n1. 精通 SQL 数据分析、Python 脚本自动化与 BI 指标看板工具。\n2. 具备良好的业务流程梳理能力与逻辑表达能力。',
      capabilities: ['SQL 数据分析', 'Python 脚本自动化', 'BI 指标看板', '需求分析', '业务流程梳理', '跨部门项目协作'],
    },
    {
      detail_id: 1011, posting_id: 111, platform: 'boss', city: '城市 B', company: '辰光工业软件（合成）',
      title: '工业 AI 实施工程师（售前与交付）', salary: '20-30K·14薪', scale: '500-999人', experience: '3-5年',
      observed_at: '2026-12-03', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责工业知识问答与质检辅助系统的方案演示、PoC 验证与 AI 工作流编排落地。\n2. 深入现场完成需求分析、业务流程梳理及 MES / 数字化上线验证。\n3. 编写 Python 脚本自动化完成数据清洗，配合研发排查 Docker 容器部署问题。\n任职要求：\n1. 熟悉 AI 工作流编排、Prompt 工程、Python 脚本自动化与 SQL 数据分析。\n2. 具备 Docker 容器部署基础及制造行业交付经验优先。',
      capabilities: ['AI 工作流编排', '需求分析', '业务流程梳理', 'MES / 数字化上线验证', 'Python 脚本自动化', 'SQL 数据分析', 'Prompt 工程', 'Docker 容器部署'],
    },
    {
      detail_id: 1012, posting_id: 112, platform: 'zhaopin', city: '城市 C', company: '极光智能设备（合成）',
      title: '现场工艺与纯手工工时专员（三班倒）', salary: '10-14K·12薪', scale: '100-499人', experience: '1-3年',
      observed_at: '2026-12-02', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责车间一线手工测时、作业指导书打印张贴及夜班倒班现场巡检。\n2. 统计每日人工工时表并上报班组长，配合完成精益生产改善基础台账。\n任职要求：\n1. 接受三班倒与长期驻厂倒班安排，吃苦耐劳。\n2. 熟练使用基础办公表格，无需编程或系统开发。',
      capabilities: ['精益生产改善'],
      negated: ['Python 脚本自动化'],
    },
    {
      detail_id: 1013, posting_id: 113, platform: 'boss', city: '城市 A', company: '睿思企业服务（合成）',
      title: 'B 端产品经理（工作流与审批引擎）', salary: '21-30K·14薪', scale: '500-999人', experience: '3-5年',
      observed_at: '2026-12-01', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 主导审批工作流、状态机与权限隔离系统的 PRD 原型设计与需求分析。\n2. 结合 AI 工作流编排能力探索智能辅助决策体验，确保关键动作人工确认。\n3. 跨部门项目协作推进研发交付、UAT 测试与数据指标跟踪。\n任职要求：\n1. 具备复杂 B 端业务流程梳理、PRD 原型设计与需求分析经验。\n2. 熟悉 SQL 数据分析，了解 AI 工作流编排者优先。',
      capabilities: ['PRD 原型设计', '需求分析', 'AI 工作流编排', '业务流程梳理', '跨部门项目协作', 'SQL 数据分析'],
    },
    {
      detail_id: 1014, posting_id: 114, platform: 'zhaopin', city: '城市 B', company: '瀚海数字制造（合成）',
      title: '智能工厂数字化解决方案专家', salary: '26-40K·15薪', scale: '1000-9999人', experience: '5-10年',
      observed_at: '2026-11-28', effective_status: 'expired_historical', version: 'v1',
      jd: '岗位职责：\n1. 面向大型离散制造企业提供智能工厂顶层设计与 MES / 数字化上线验证蓝图。\n2. 主导售前需求分析、业务流程梳理、架构选型与跨部门项目协作。\n3. 结合工业 AI 与 RAG 检索与评测能力打造行业标杆方案。\n任职要求：\n1. 5年以上制造数字化与 PMP 项目管理经验，熟悉精益生产改善与 BI 指标看板。',
      capabilities: ['MES / 数字化上线验证', '需求分析', '业务流程梳理', '跨部门项目协作', 'RAG 检索与评测', 'PMP 项目管理', '精益生产改善', 'BI 指标看板'],
    },
    {
      detail_id: 1015, posting_id: 115, platform: 'boss', city: '城市 C', company: '新纪元云原生（合成）',
      title: 'LLM 应用交付工程师', salary: '24-34K·15薪', scale: '500-999人', experience: '1-3年',
      observed_at: '2026-11-27', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责企业知识库 RAG 检索与评测流水线部署、Prompt 工程调优与自动化回归。\n2. 使用 Python 脚本自动化构建数据清洗与向量入库工具，使用 Docker 容器部署服务。\n3. 与业务方开展需求分析与业务流程梳理，明确拒答边界与可观测性指标。\n任职要求：\n1. 熟练掌握 Python 脚本自动化、SQL 数据分析与 Docker 容器部署。\n2. 有 RAG 检索与评测及 AI 工作流编排实战经验。',
      capabilities: ['RAG 检索与评测', 'Prompt 工程', 'Python 脚本自动化', 'Docker 容器部署', '需求分析', '业务流程梳理', 'SQL 数据分析', 'AI 工作流编排'],
    },
    {
      detail_id: 1016, posting_id: 116, platform: 'zhaopin', city: '城市 A', company: '科润物流科技（合成）',
      title: '运营流程分析与自动化专员', salary: '16-23K·13薪', scale: '500-999人', experience: '1-3年',
      observed_at: '2026-11-25', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 梳理仓储与配送环节的业务流程梳理痛点，提出系统改造需求分析方案。\n2. 通过 SQL 数据分析、Python 脚本自动化和 BI 指标看板提升异常响应效率。\n3. 协调技术与运营团队完成跨部门项目协作及上线验收。\n任职要求：\n1. 熟练使用 SQL 数据分析、Python 脚本自动化与 BI 指标看板。',
      capabilities: ['业务流程梳理', '需求分析', 'SQL 数据分析', 'Python 脚本自动化', 'BI 指标看板', '跨部门项目协作'],
    },
    {
      detail_id: 1017, posting_id: 117, platform: 'boss', city: '城市 B', company: '领航数据科技（合成）',
      title: '数据产品经理（指标平台与分析）', salary: '22-32K·14薪', scale: '1000-9999人', experience: '3-5年',
      observed_at: '2026-11-22', effective_status: 'active_historical', version: 'v1',
      jd: '岗位职责：\n1. 负责企业指标口径治理、BI 指标看板与自助分析平台的 PRD 原型设计。\n2. 深入业务方进行需求分析与业务流程梳理，定义可复核统计口径。\n3. 协同数仓与前端团队完成跨部门项目协作及质量验收。\n任职要求：\n1. 精通 SQL 数据分析、BI 指标看板及 PRD 原型设计。',
      capabilities: ['BI 指标看板', 'PRD 原型设计', '需求分析', '业务流程梳理', '跨部门项目协作', 'SQL 数据分析'],
    },
    {
      detail_id: 1018, posting_id: 118, platform: 'boss', city: '城市 C', company: '智联协同创新中心（合成）',
      title: 'AI 业务架构与评测顾问', salary: '24-36K·15薪', scale: '500-999人', experience: '3-5年',
      observed_at: '2026-11-20', effective_status: 'expired_historical', version: 'v1',
      jd: '岗位职责：\n1. 为企业客户规划 AI 工作流编排与 RAG 检索与评测体系，输出验收标准。\n2. 带领交付团队完成需求分析、业务流程梳理、Prompt 工程优化与跨部门项目协作。\n3. 建立离线指标回放与人工标注闭环，杜绝无依据幻觉结论。\n任职要求：\n1. 熟悉 RAG 检索与评测、AI 工作流编排、Prompt 工程与 SQL 数据分析。',
      capabilities: ['AI 工作流编排', 'RAG 检索与评测', '需求分析', '业务流程梳理', 'Prompt 工程', '跨部门项目协作', 'SQL 数据分析'],
    },
  ].map((item) => ({
    ...item,
    jd_sha256: fakeSha256(`jd:${item.detail_id}:${item.jd}`),
    jd_hash: fakeSha256(`jd:${item.detail_id}:${item.jd}`),
    record_version: 1,
    synthetic: true,
    negated: item.negated || [],
    versions: [
      {
        snapshot_id: item.detail_id * 10 + 1,
        detail_id: item.detail_id,
        version_label: item.version,
        observed_at: item.observed_at,
        jd_hash: fakeSha256(`jd:${item.detail_id}:${item.jd}`),
        jd_text: item.jd,
      },
      ...(item.version === 'v2' ? [{
        snapshot_id: item.detail_id * 10,
        detail_id: item.detail_id - 500,
        version_label: 'v1（早期快照）',
        observed_at: '2026-11-18',
        jd_hash: fakeSha256(`jd_old:${item.detail_id}`),
        jd_text: item.jd.replace('任职要求：', '（历史旧版快照）\n任职要求：'),
      }] : []),
    ],
  }));

  // 12 evaluation rows covering BOSS/Zhaopin and all buckets (直接沟通/备选/暂缓/不考虑/待评)
  const EVAL_META = [
    { idx: 0, bucket: '直接沟通', action: '直接沟通', fit: 'A', fit_label: 'A · 高度适配', score: 84.6, range: '78.2–91.0', eval_id: 5001, summary: '业务流程梳理与 AI 应用实施高度重合，SQL/Python 自动化直接加分（合成模拟）。', day: '2026-12-14' },
    { idx: 1, bucket: '直接沟通', action: '直接沟通', fit: 'A', fit_label: 'A · 高度适配', score: 81.2, range: '74.5–87.9', eval_id: 5002, summary: 'MES 与生产计划需求分析完全匹配核心经历，明示无需底层运维（合成模拟）。', day: '2026-12-14' },
    { idx: 2, bucket: '直接沟通', action: '直接沟通', fit: 'A', fit_label: 'A · 高度适配', score: 83.4, range: '76.8–90.0', eval_id: 5003, summary: 'FDE 前置部署与 AI Agent/RAG 评测能力高度契合，成长空间高（合成模拟）。', day: '2026-12-14' },
    { idx: 5, bucket: '直接沟通', action: '直接沟通', fit: 'B', fit_label: 'B · 正常竞争', score: 79.5, range: '72.0–87.0', eval_id: 5004, summary: '企业知识库与 Agent 产品规划匹配度强，竞争维度偏资深产品交付（合成模拟）。', day: '2026-12-13' },
    { idx: 3, bucket: '备选', action: '备选', fit: 'B', fit_label: 'B · 正常竞争', score: 73.8, range: '66.4–81.2', eval_id: 5005, summary: '工业工程与 MES 数字化改善吻合，AI 场景占比略低可作稳健备选（合成模拟）。', day: '2026-12-13' },
    { idx: 4, bucket: '备选', action: '备选', fit: 'B', fit_label: 'B · 正常竞争', score: 74.9, range: '68.1–81.7', eval_id: 5006, summary: '供应链业务分析与 SQL/指标体系高度相关，薪酬与平台稳定（合成模拟）。', day: '2026-12-12' },
    { idx: 7, bucket: '备选', action: '备选', fit: 'A', fit_label: 'A · 高度适配', score: 76.2, range: '69.0–83.4', eval_id: 5007, summary: 'AI 评测与标注规范高度贴合，企业规模偏中小型可列备选（合成模拟）。', day: '2026-12-12' },
    { idx: 10, bucket: '备选', action: '备选', fit: 'B', fit_label: 'B · 正常竞争', score: 75.4, range: '68.0–82.8', eval_id: 5008, summary: '工业 AI 实施与售前交付兼顾，需补充 Docker 容器实战案例（合成模拟）。', day: '2026-12-11' },
    { idx: 6, bucket: '暂缓', action: '暂缓', fit: 'C', fit_label: 'C · 存在差距', score: 63.5, range: '56.0–71.0', eval_id: 5009, summary: '偏传统计划排程执行，数字化与 AI 创新空间有限，建议暂缓观察（合成模拟）。', day: '2026-12-11' },
    { idx: 8, bucket: '暂缓', action: '暂缓', fit: 'C', fit_label: 'C · 存在差距', score: 68.0, range: '60.5–75.5', eval_id: 5010, summary: '要求 5 年以上大型交付统筹经验（在“不限经验”策略下保留供参考，合成模拟）。', day: '2026-12-10' },
    { idx: 11, bucket: '不考虑', action: '不考虑', fit: 'D', fit_label: 'D · 不适配', score: 42.1, range: '36.0–48.2', eval_id: 5011, summary: '岗位要求三班倒与纯一线手工测时，明确无需数字化/系统能力，不符合目标（合成模拟）。', day: '2026-12-10' },
    { idx: 12, bucket: '待评', action: '待评', fit: 'U', fit_label: 'U · 待评估', score: null, range: '—', eval_id: null, summary: '新近采集入库的完整 JD，尚未执行模拟评估（evaluation_id 为空）。', day: '2026-12-14' },
  ];

  function createInitialEvaluationRows() {
    return EVAL_META.map((m) => {
      const src = KB_CORPUS_RAW[m.idx];
      const hasEval = m.eval_id !== null;
      return {
        id: src.posting_id,
        posting_id: src.posting_id,
        detail_id: src.detail_id,
        jd_hash: src.jd_hash,
        evaluation_id: m.eval_id,
        platform: src.platform,
        job_id: `${src.platform}_${src.posting_id}`,
        company: src.company,
        title: src.title,
        city: src.city,
        salary: src.salary,
        scale: src.scale,
        experience: src.experience,
        jd_text: src.jd,
        bucket: m.bucket,
        action: m.action,
        contact_action: m.action,
        fit: m.fit,
        fit_grade: m.fit,
        fit_label: m.fit_label,
        score: m.score,
        value_score: m.score,
        value_range: m.range,
        evaluated_at: hasEval ? `${m.day} 10:20:00` : '',
        evaluated_day: m.day,
        summary: m.summary,
        tags: src.capabilities.slice(0, 4),
        synthetic: true,
        user_state: '',
        result: hasEval ? {
          evaluation_id: m.eval_id,
          contact_action: m.action,
          personal_fit: m.fit,
          personal_fit_label: m.fit_label,
          value_score: m.score,
          value_range: m.range,
          summary: m.summary,
          dimensions: [
            { code: 'A', name: '核心职责与专业积累', verdict: m.fit === 'A' ? '强匹配' : (m.fit === 'D' ? '偏离目标' : '中等匹配'), evidence: src.jd.split('\n')[1] || src.jd.slice(0, 70) },
            { code: 'B', name: '具体产品与赛道', verdict: m.fit === 'D' ? '传统纯现场' : '数字化 / AI 应用', evidence: src.jd.split('\n')[2] || src.jd.slice(0, 70) },
            { code: 'C', name: '企业平台', verdict: `${src.scale} · 合成样本`, evidence: `${src.company}（${src.scale}）` },
            { code: 'D', name: '薪酬价值', verdict: src.salary, evidence: `公开标注范围：${src.salary}` },
            { code: 'E', name: '城市与产业就业机会', verdict: src.city, evidence: `工作城市：${src.city}` },
          ],
          simulated_note: '公开模拟评估结果（合成数据，非真实模型实测）',
        } : null,
        history: src.versions,
      };
    });
  }

  function createInitialFavorites() {
    const picked = [0, 1, 2, 3, 4, 5].map((idx, i) => {
      const src = KB_CORPUS_RAW[idx];
      return {
        id: 3001 + i,
        jd_id: 3001 + i,
        posting_id: src.posting_id,
        detail_id: src.detail_id,
        job_id: `${src.platform}_fav_${src.posting_id}`,
        platform: src.platform,
        company: src.company,
        title: src.title,
        job: src.title,
        city: src.city,
        salary: src.salary,
        jd_text: src.jd,
        jd_hash: src.jd_hash,
        version_token: `${3001 + i}:${src.jd_hash}`,
        observed_at: src.observed_at,
        captured_at: `${src.observed_at}T09:30:00+08:00`,
        run_id: i < 4 ? 12 : 11,
        communicated: false,
        excluded: i === 4,
        synthetic: true,
      };
    });
    return {
      snapshot_token: 'fav-snap-v2-1',
      cutoff_date: '2026-12-01',
      runs: [
        { id: 12, created_at: '2026-12-14T10:00:00+08:00', source: 'BOSS 演示收藏', total_count: 4, new_count: 4, status: 'COMPLETED' },
        { id: 11, created_at: '2026-12-11T15:20:00+08:00', source: 'BOSS 演示收藏', total_count: 2, new_count: 2, status: 'COMPLETED' },
      ],
      items: picked,
      exclusions: [
        { id: 401, jd_id: 3005, company: picked[4].company, title: picked[4].title, job: picked[4].title, key: `${picked[4].company}::${picked[4].title}`, synced: true, updated_at: '2026-12-13T11:00:00+08:00' },
      ],
      export_batches: [
        {
          batch_id: 1,
          id: 1,
          kind: 'md',
          scope: 'selected',
          client_request_id: 'fav-seed-req-001',
          request_hash: fakeSha256('fav-seed-req-001:md:3001'),
          filename: 'favorites-selected-seed01.md',
          relative_path: 'favorites-selected-seed01.md',
          file_sha256: fakeSha256('favorites-selected-seed01.md'),
          byte_size: 420,
          registration_status: 'REGISTERED',
          authoritative_state: 'REGISTERED',
          status: 'COMPLETE',
          recovery_id: 'rec_seed_001',
          created_at: '2026-12-14T11:00:00+08:00',
          jd_ids: [3001],
          count: 1,
          requested_count: 1,
          exported_count: 1,
          failed_count: 0,
          duplicate_count: 0,
          retryable_jd_ids: [],
          content: `# 收藏 JD 合成档案导出\n\n## ${picked[0].company} · ${picked[0].title}\n\n${picked[0].jd_text}\n`,
        },
      ],
    };
  }

  function createInitialGreetings(evalRows) {
    const g0 = evalRows[0];
    const g1 = evalRows[1];
    const g2 = evalRows[2];
    const draft0 = '您好，看到贵司在推进制造数字化与 AI 应用实施，这与我过往在业务流程梳理、需求分析及 SQL/Python 自动化校验上的实践高度贴合。我曾参与多阶段流程建模与 AI 工作流评测闭环落地，希望进一步沟通该岗位的核心落地场景，期待回复。';
    const draft1 = '您好，关注到贵司 MES 与生产计划排程产品经理岗位。我具备扎实的业务流程梳理、需求分析及 SQL 数据分析实践，熟悉制造数字化上线验证与跨部门协作流程，希望有机会进一步交流岗位目前的迭代重点与团队方向。';
    return {
      batches: [
        {
          batch_id: 'batch-seed-ev-001',
          id: 'batch-seed-ev-001',
          source: 'EV',
          source_round_id: 'round-demo-1',
          request_id: 'req-seed-ev-001',
          state: 'AWAITING_AUTHORIZATION',
          created_at: '2026-12-14T14:00:00+08:00',
          rules_version: 'comm-public-sim-v2',
          rules_hash: fakeSha256('comm-public-sim-v2'),
          fact_version: SYNTHETIC_PROFILE.profile_version,
          word: null,
          items: [g0.id, g1.id, g2.id],
        },
      ],
      word_exports: [],
      model_config: {
        model: 'public-rule-simulator-v2',
        effort: 'standard',
        models: [
          { id: 'public-rule-simulator-v2', label: '公开规则模拟生成器（零付费 · 无外部模型）' },
        ],
        efforts: [
          { id: 'standard', label: '标准规则校验（120–160 字）' },
        ],
      },
      rows: [
        {
          id: g0.id,
          posting_id: g0.id,
          detail_id: g0.detail_id,
          jd_hash: g0.jd_hash,
          evaluation_id: g0.evaluation_id,
          platform: g0.platform,
          company: g0.company,
          title: g0.title,
          city: g0.city,
          salary: g0.salary,
          source: 'EV',
          batch_id: 'batch-seed-ev-001',
          state: 'CONFIRMED',
          review_state: 'CONFIRMED',
          confirmed: true,
          approved: true,
          current: true,
          version_id: 9001,
          version_number: 1,
          text: draft0,
          jd_text: g0.jd_text,
          synthetic: true,
          clauses: [
            { label: '固定开头', ok: true, detail: '匹配岗位主题（制造数字化与 AI 应用实施）' },
            { label: '已核实经历句段', ok: true, detail: '引用合成已核实经历：业务流程梳理、SQL/Python 自动化校验' },
            { label: '字数规则', ok: true, detail: `${Array.from(draft0).length} 字（处于 120–160 目标区间附近）` },
          ],
          versions: [
            { id: 9001, version_number: 1, text: draft0, approved: true, current: true, created_at: '2026-12-14T14:05:00+08:00', origin: 'generated', rule_version: 'comm-public-sim-v2', prompt_version: 'prompt-v2', rules_hash: fakeSha256('comm-public-sim-v2'), evaluation_id: g0.evaluation_id, clauses: ['固定开头', '制造数字化流程梳理', 'SQL/Python 自动化核验'], model: { model: 'public-rule-simulator-v2', reasoning_effort: 'standard' } },
          ],
        },
        {
          id: g1.id,
          posting_id: g1.id,
          detail_id: g1.detail_id,
          jd_hash: g1.jd_hash,
          evaluation_id: g1.evaluation_id,
          platform: g1.platform,
          company: g1.company,
          title: g1.title,
          city: g1.city,
          salary: g1.salary,
          source: 'EV',
          batch_id: 'batch-seed-ev-001',
          state: 'DRAFT',
          approved: false,
          current: true,
          version_id: 9002,
          version_number: 1,
          text: draft1,
          jd_text: g1.jd_text,
          synthetic: true,
          clauses: [
            { label: '固定开头', ok: true, detail: '匹配岗位主题（MES 与生产计划排程）' },
            { label: '已核实经历句段', ok: true, detail: '引用合成已核实经历：业务流程梳理、SQL 数据分析、上线验证' },
            { label: '人审状态', ok: false, detail: '尚未人工勾选确认，保存草稿不等于定稿' },
          ],
          versions: [
            { id: 9002, version_number: 1, text: draft1, approved: false, current: true, created_at: '2026-12-14T14:08:00+08:00', model: 'public-rule-simulator-v2' },
          ],
        },
        {
          id: g2.id,
          posting_id: g2.id,
          detail_id: g2.detail_id,
          jd_hash: g2.jd_hash,
          evaluation_id: g2.evaluation_id,
          platform: g2.platform,
          company: g2.company,
          title: g2.title,
          city: g2.city,
          salary: g2.salary,
          source: 'EV',
          batch_id: 'batch-seed-ev-001',
          state: 'PENDING',
          approved: false,
          current: true,
          version_id: null,
          version_number: 0,
          text: '',
          jd_text: g2.jd_text,
          synthetic: true,
          clauses: [],
          versions: [],
        },
      ],
    };
  }

  function createInitialRagEval() {
    const cases = [
      {
        id: 'syn-eval-01',
        query: '城市 A 制造数字化 AI 应用实施',
        category: 'technical',
        split: 'dev',
        case_revision: 2,
        human_confirmed: true,
        candidate_queue: [
          { detail_id: 1001, judgment: 'relevant', discovery_origin: 'sqlite_substring_filter', note: '职责与技能双匹配' },
          { detail_id: 1002, judgment: 'ordinary_negative', discovery_origin: 'sqlite_substring_filter', note: '偏 MES 排程，无 AI 应用实施要求' },
          { detail_id: 1012, judgment: 'forbidden', discovery_origin: 'sqlite_independent_contrast', note: '三班倒纯现场测时，严格禁止召回' },
        ],
        queue_cursor: 0,
        relevant_detail_ids: [1001],
        forbidden_detail_ids: [1012],
        notes: '已确认的合成开发集基线用例',
        updated_at: '2026-12-14T12:00:00+08:00',
      },
      {
        id: 'syn-eval-02',
        query: 'RAG 检索评测与 Prompt 工程岗位',
        category: 'synonym',
        split: 'dev',
        case_revision: 1,
        human_confirmed: false,
        candidate_queue: [
          { detail_id: 1003, judgment: 'relevant', discovery_origin: 'sqlite_substring_filter', note: '含 FDE / RAG 评测' },
          { detail_id: 1006, judgment: 'uncertain', discovery_origin: 'active_search', note: '偏产品规划，待复核是否归为正例' },
          { detail_id: 1008, judgment: 'unlabelled', discovery_origin: 'sqlite_substring_filter', note: '' },
          { detail_id: 1012, judgment: 'forbidden', discovery_origin: 'sqlite_independent_contrast', note: '明显无关负例' },
        ],
        queue_cursor: 1,
        relevant_detail_ids: [1003],
        forbidden_detail_ids: [1012],
        notes: '含未标注与不确定条目，用于演示确认门禁拦截',
        updated_at: '2026-12-14T13:15:00+08:00',
      },
      {
        id: 'syn-eval-03',
        query: '历史已归档高阶制造数字化方案岗位',
        category: 'expired',
        split: 'holdout',
        case_revision: 1,
        human_confirmed: false,
        candidate_queue: [
          { detail_id: 1014, judgment: 'relevant', discovery_origin: 'sqlite_substring_filter', note: '历史失效岗位，仅历史查询可命中' },
          { detail_id: 1018, judgment: 'unlabelled', discovery_origin: 'active_search', note: '' },
        ],
        queue_cursor: 0,
        relevant_detail_ids: [1014],
        forbidden_detail_ids: [],
        notes: '保留集草稿示例（公网仅模拟演示，不启用真实执行与冻结）',
        updated_at: '2026-12-14T13:45:00+08:00',
      },
    ];
    return {
      workspace_revision: 4,
      frozen: false,
      candidate_frozen: false,
      dataset_identity: 'synthetic_public_eval_v2',
      workspace_schema_version: 'w3b-annotation-workspace-v2',
      cases,
      runs: [
        {
          run_id: 'sim-run-demo-001',
          split: 'dev',
          state: 'SIMULATED_SAMPLE',
          verdict: 'SIMULATED_ONLY',
          business_effect_status: 'NOT_PROVEN_SYNTHETIC_DEMO',
          created_at: '2026-12-14T11:30:00+08:00',
          note: '公开模拟示例报告（非真实语料评测通过，真实评测仅在本地受控环境执行）',
          metrics: {
            recall_at_5_demo: '0.86（合成样本示意）',
            forbidden_hit_rate_demo: '0.00（合成样本示意）',
            citation_alignment_demo: '100%（确定性原文区间校验）',
          },
        },
      ],
    };
  }

  function createInitialState() {
    const evalRows = createInitialEvaluationRows();
    const favorites = createInitialFavorites();
    const greetings = createInitialGreetings(evalRows);
    const ragEval = createInitialRagEval();

    return {
      schema_version: 'jp-public-v2-sandbox-20261215',
      profile: { ...SYNTHETIC_PROFILE },
      agent: {
        seq: 1,
        tasks: [
          {
            task_id: 'agt-demo-001',
            request_id: 'req-demo-001',
            goal: '寻找城市 A 与城市 B 的 AI 应用实施 / 数字化产品经理岗位，评估后整理沟通草稿',
            goal_text: '寻找城市 A 与城市 B 的 AI 应用实施 / 数字化产品经理岗位，评估后整理沟通草稿',
            goal_summary: 'AI 应用实施与制造数字化岗位全流程演示任务',
            state: 'WAIT_HUMAN_SELECTION',
            status: 'WAIT_HUMAN_SELECTION',
            plan_version: 1,
            generation: 2,
            plan_hash: fakeSha256('agt-demo-001:v1'),
            approval_id: 'apr-demo-001',
            created_at: '2026-12-14T10:00:00+08:00',
            updated_at: '2026-12-14T10:12:00+08:00',
            simulated: true,
            summary: '模拟双岗探与模拟岗评已完成，当前停在人工选岗门禁，等待你在「岗位评估」勾选拟沟通岗位。',
            plan: {
              cities: ['城市 A', '城市 B'],
              keywords: ['AI 应用实施', '数字化产品经理'],
              limit_per_platform: 30,
              platforms: [
                { platform: 'boss', cities: ['城市 A', '城市 B'], keywords: ['AI 应用实施'] },
                { platform: 'zhaopin', cities: ['城市 A', '城市 B'], keywords: ['数字化产品经理'] },
              ],
            },
            steps: [
              { stage: 1, title: '制定模拟执行计划', status: 'DONE', detail: '已绑定计划版本 v1 与请求 ID（模拟）' },
              { stage: 2, title: '双平台模拟岗位探索', status: 'DONE', detail: 'BOSS 与智联共入库 12 条合成完整 JD' },
              { stage: 3, title: '模拟五维岗评', status: 'DONE', detail: '已完成 11 岗模拟评估，1 岗待评' },
              { stage: 4, title: '人工选岗确认（必经门禁）', status: 'WAITING_HUMAN', detail: '默认零预选，请前往岗位评估人工确认名单' },
              { stage: 5, title: '沟通草稿准备（不自动发送）', status: 'PENDING', detail: '待人工确认名单并授权生成合成草稿' },
            ],
          },
        ],
        audit: [
          { id: 1, at: '2026-12-14T10:00:00+08:00', module: 'Agent 工作台', event: '生成模拟求职计划 agt-demo-001（未自动执行）', status: 'OK' },
          { id: 2, at: '2026-12-14T10:03:00+08:00', module: 'Agent 工作台', event: '用户确认模拟执行（审批 apr-demo-001）', status: 'OK' },
          { id: 3, at: '2026-12-14T10:08:00+08:00', module: '双岗探（模拟）', event: '合成采集完成：BOSS 7 岗 / 智联 5 岗，已去重', status: 'OK' },
          { id: 4, at: '2026-12-14T10:12:00+08:00', module: '岗位评估（模拟）', event: '模拟评估完成，停在人工选岗门禁（零预选）', status: 'WAITING' },
        ],
      },
      boss: {
        connected: true,
        paired: true,
        bound: true,
        identity_checked: true,
        pair_code: 'DEMO-BOSS-2026',
        config: {
          cities: ['城市 A', '城市 B'],
          keywords: ['AI 应用实施', '制造数字化'],
          company_scales: ['304', '305', '306'],
          experience_filter: 'within_5_years',
          target_limit: 10,
          wave_size: 10,
          session_batches: 1,
          session_start_full_jds: 0,
          navigation_interval_seconds: 10,
          navigation_limit: 200,
        },
        next_scope: null,
        run: {
          run_id: 'scout_boss_demo_01',
          state: 'PARTIAL_COMPLETE',
          reason_code: 'USER_ENDED_UNFINISHED_SCOPE',
          scope_complete: false,
          config: {
            cities: ['城市 A', '城市 B'],
            keywords: ['AI 应用实施', '制造数字化'],
            company_scales: ['304', '305', '306'],
            experience_filter: 'within_5_years',
            target_limit: 10,
            wave_size: 10,
            session_batches: 1,
            session_start_full_jds: 0,
            navigation_interval_seconds: 10,
            navigation_limit: 200,
          },
          counts: { full: 7, pending: 1, skipped: 4, error: 0, target: 10 },
          decisions: [
            { id: 1, company: '云帆智造科技（合成）', title: 'AI 应用实施顾问（制造数字化）', city: '城市 A', state: 'FULL_JD', reason: '完整 JD 已入库（模拟）', experience: '1-3年' },
            { id: 2, company: '青藤智能系统（合成）', title: 'FDE 前置部署工程师 / AI 解决方案实施', city: '城市 B', state: 'FULL_JD', reason: '完整 JD 已入库（模拟）', experience: '1-3年' },
            { id: 3, company: '启航云智科技（合成）', title: 'AI 产品经理（企业知识库与 Agent）', city: '城市 C', state: 'FULL_JD', reason: '完整 JD 已入库（模拟）', experience: '3-5年' },
            { id: 4, company: '智汇供应链科技（合成）', title: '数字化交付项目经理', city: '城市 C', state: 'SKIPPED', reason: 'EXPERIENCE_OVER_FIVE（≤5年策略已过滤，切换不限可入库）', experience: '5-10年' },
            { id: 5, company: '极光智能设备（合成）', title: '现场工艺与纯手工工时专员（三班倒）', city: '城市 C', state: 'FULL_JD', reason: '已采完整 JD，交由岗评核验', experience: '1-3年' },
          ],
        },
      },
      zhaopin: {
        connected: true,
        paired: true,
        pair_code: 'DEMO-ZL-2026',
        settings: {
          cities: ['城市 A', '城市 B'],
          keywords: ['数字化产品经理', '业务分析'],
          companyScales: ['4', '5', '6'],
          experience_filter: 'within_5_years',
          target_limit: 25,
        },
        run: {
          id: 'zl_demo_run_01',
          state: 'COMPLETED',
          reasonCode: 'COMPLETED',
          config: {
            cities: ['城市 A', '城市 B'],
            keywords: ['数字化产品经理', '业务分析'],
            companyScales: ['4', '5', '6'],
            experience_filter: 'within_5_years',
            target_limit: 25,
          },
          counts: { full: 5, pending: 0, skipped: 2, error: 0, target: 25 },
          rows: [
            { id: 1, company: '岚桥精密工业（合成）', title: '制造数字化产品经理（MES / 计划排程）', city: '城市 A', state: 'FULL_JD', reason: '完整 JD 已捕获（模拟）' },
            { id: 2, company: '明远数科软件（合成）', title: '高级业务分析师（供应链数字化）', city: '城市 B', state: 'FULL_JD', reason: '完整 JD 已捕获（模拟）' },
            { id: 3, company: '恒通新能源制造（合成）', title: 'PMC 数字化与计划优化专员', city: '城市 A', state: 'FULL_JD', reason: '完整 JD 已捕获（模拟）' },
          ],
        },
      },
      evaluation_rows: evalRows,
      evaluation_engine: {
        state: 'PAUSED',
        paused: true,
      },
      favorites,
      greetings,
      rag_eval: ragEval,
      history_snapshots: [
        {
          snapshot_id: 'snap-20261214-01',
          day: '2026-12-14',
          created_at: '2026-12-14T10:15:00+08:00',
          title: '2026-12-14 合成评估快照（11 岗已评）',
          total: 11,
          recommend: 4,
          backup: 4,
          hold: 2,
          reject: 1,
          synthetic: true,
          summary: '包含城市 A / B / C 的合成 AI 应用实施与数字化产品评估快照。',
          items: evalRows.slice(0, 6).map((r) => ({
            posting_id: r.id,
            detail_id: r.detail_id,
            jd_hash: r.jd_hash,
            company: r.company,
            title: r.title,
            city: r.city,
            platform: r.platform,
            action: r.action,
            fit: r.fit,
            score: r.score,
          })),
        },
        {
          snapshot_id: 'snap-20261211-01',
          day: '2026-12-11',
          created_at: '2026-12-11T16:40:00+08:00',
          title: '2026-12-11 合成评估快照（7 岗已评）',
          total: 7,
          recommend: 2,
          backup: 3,
          hold: 1,
          reject: 1,
          synthetic: true,
          summary: '历史对照轮次快照（只读留痕，用于回看同版 JD 与评分依据）。',
          items: evalRows.slice(3, 8).map((r) => ({
            posting_id: r.id,
            detail_id: r.detail_id,
            jd_hash: r.jd_hash,
            company: r.company,
            title: r.title,
            city: r.city,
            platform: r.platform,
            action: r.action,
            fit: r.fit,
            score: r.score,
          })),
        },
      ],
      research_board: [
        {
          id: 7001,
          company: '云帆智造科技（合成）',
          title: 'AI 应用实施顾问（制造数字化）',
          city: '城市 A',
          platform: 'boss',
          state: 'FROZEN_READONLY',
          note: '历史岗证补证已按产品取舍冻结为只读档案，本页仅展示合成留痕。',
          updated_at: '2026-12-10 14:20',
          synthetic: true,
        },
        {
          id: 7002,
          company: '岚桥精密工业（合成）',
          title: '制造数字化产品经理（MES / 计划排程）',
          city: '城市 A',
          platform: 'zhaopin',
          state: 'FROZEN_READONLY',
          note: '只读档案示例：不发起外部搜索，不调用真实模型。',
          updated_at: '2026-12-09 17:05',
          synthetic: true,
        },
      ],
    };
  }

  globalThis.JobPilotPublicFixtures = Object.freeze({
    fakeSha256,
    SYNTHETIC_PROFILE,
    KB_CORPUS: Object.freeze(KB_CORPUS_RAW),
    createInitialState,
  });
})();
