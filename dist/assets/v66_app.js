(function () {
      'use strict';

      /* ==================== SYNTHETIC MOCK DATA ==================== */
      const MOCK_JOBS = [
        {
          id: 'job-01', period: 'recent',
          company: '联科智造科技', title: '制造数字化与 AI 应用实施专家',
          city: '苏州', source: 'BOSS', salary: '28-38K', scale: '1000-4999人',
          bucket: 'recommended', fit: '高适配', score: 91,
          evalDate: '2026-12-12', evalVersion: 'v2.0-eval-1212',
          historyVersions: ['v2.0-eval-1212（当前）', 'v1.9-eval-1205'],
          snapshotDate: '2026-12-11', inKB: true,
          quickMatch: '苏州工业园区，主导 MES/APS 与大模型工艺知识库落地。',
          confirmedFacts: [
            '苏州工业园区办公，负责离散制造 MES/APS 与 AI 知识库交付落地',
            '明确要求工业工程（IE）或生产计划（PMC）一线数字化改造经验',
            '历史快照日期 2026-12-11，不代表当前实时在招状态'
          ],
          semanticClues: [
            '语义召回（0.89）：提及“多工厂工艺文档检索与排产异常归因”，与个人背景高度契合',
            '待核实：汇报线偏向交付总监，产品规划职责占比需沟通确认'
          ],
          jdHighlight: '负责离散制造客户的 MES/APS 与 AI 工艺知识库落地实施，梳理产线排产瓶颈，推动跨部门流程重构与交付验收。',
          fullJd: '【岗位职责】\n1. 深入离散制造与装备制造客户现场，诊断生产计划（PMC）、排产调度及工艺流转痛点。\n2. 负责离散制造客户的 MES/APS 与 AI 工艺知识库落地实施，梳理产线排产瓶颈，推动跨部门流程重构与交付验收。\n3. 联动算法与研发团队，将客户真实业务规则沉淀为可复用的行业模板与 Agent 工作流。\n\n【任职要求】\n1. 工业工程、智能制造、自动化或相关专业背景，熟悉制造数字化全流程。\n2. 具备较强的跨团队推动力与方案拆解能力，能独立完成客户高层汇报与上线验收。\n3. 有 AI 应用落地、RAG 知识库或大模型场景探索经验者优先。',
          feedback: null
        },
        {
          id: 'job-02', period: 'recent',
          company: '汇川生态伙伴·精工数智', title: 'FDE 前置部署工程师（工业 AI）',
          city: '苏州', source: 'BOSS', salary: '25-35K', scale: '300-499人',
          bucket: 'recommended', fit: '高适配', score: 89,
          evalDate: '2026-12-12', evalVersion: 'v2.0-eval-1212',
          historyVersions: ['v2.0-eval-1212（当前）'],
          snapshotDate: '2026-12-12', inKB: true,
          quickMatch: '汽配与电子产线，工业 AI 原型现场部署与闭环。',
          confirmedFacts: [
            '汽车零部件与电子制造场景，主导设备运维助手与质检方案部署',
            '公司规模 300–499 人，符合 AI 岗不限规模的筛选条件'
          ],
          semanticClues: [
            '岗位强调把产线需求转化为可落地的工程方案，沟通时可进一步核实具体交付范围'
          ],
          jdHighlight: '作为客户现场与核心研发的桥梁，快速验证工业 AI 原型并推动产线级稳定运行。',
          fullJd: '【岗位职责】\n1. 作为客户现场与核心研发的桥梁，快速验证工业 AI 原型并推动产线级稳定运行。\n2. 梳理产线数据流、异常工单与工艺 SOP，配置企业级知识库检索与工单辅助诊断流程。\n3. 跟踪上线后采纳率与业务指标，持续迭代现场工作流。\n\n【任职要求】\n1. 熟悉制造业现场流程（生产、质量、设备维护至少其一）。\n2. 具备良好的工程理解力，能与研发团队高效对齐接口、数据结构和验收标准。',
          feedback: null
        },
        {
          id: 'job-03', period: 'recent',
          company: '云帆工业软件', title: 'AI 产品经理（供应链与排产）',
          city: '杭州', source: '智联', salary: '30-42K', scale: '500-999人',
          bucket: 'recommended', fit: '高适配', score: 87,
          evalDate: '2026-12-11', evalVersion: 'v2.0-eval-1211',
          historyVersions: ['v2.0-eval-1211（当前）'],
          snapshotDate: '2026-12-10', inKB: true,
          quickMatch: '杭州滨江，智能排产与异常预警 Agent 产品设计。',
          confirmedFacts: [
            '主导供应链协同与智能排产助手产品规划，明确人工确认与回滚机制',
            '偏好懂 PMC 与库存周转逻辑且能输出交互原型的复合背景'
          ],
          semanticClues: ['语义召回（0.83）：与历史高分制造数字化产品岗位技能图谱高度接近'],
          jdHighlight: '主导智能排产与异常预警 Agent 产品设计，明确人工确认边界与业务回滚机制。',
          fullJd: '【岗位职责】\n1. 主导智能排产与异常预警 Agent 产品设计，明确人工确认边界与业务回滚机制。\n2. 深入标杆制造企业调研计划员与物控员日常操作瓶颈，输出高保真交互方案。\n3. 与算法、前后端团队协作推进版本交付与客户留存。\n\n【任职要求】\n1. 3年以上 B 端工业软件、供应链或制造数字化产品/实施经验。\n2. 逻辑清晰，能用业务语言与客户和内部团队高效对齐。',
          feedback: null
        },
        {
          id: 'job-04', period: 'recent',
          company: '华东精密电子集团', title: '数字化转型项目经理（IE/MES）',
          city: '苏州', source: '智联', salary: '24-32K', scale: '2000人以上',
          bucket: 'recommended', fit: '高适配', score: 85,
          evalDate: '2026-12-10', evalVersion: 'v2.0-eval-1210',
          historyVersions: ['v2.0-eval-1210（当前）', 'v1.8-eval-1128'],
          snapshotDate: '2026-12-09', inKB: true,
          quickMatch: '甲方集团统筹 3 厂精益改善与 MES 升级。',
          confirmedFacts: [
            '大型制造甲方，负责下属 3 个工厂精益标准化与 MES 升级',
            '非 AI 岗规模规则与 5 年经验口径尚待决，按现行基线展示'
          ],
          semanticClues: ['语义召回（0.79）：IE 与数字化结合紧密，纯 AI 场景占比相对偏低'],
          jdHighlight: '统筹工厂精益流程标准化与 MES 升级改造，建立跨车间生产异常看板。',
          fullJd: '【岗位职责】\n1. 统筹工厂精益流程标准化与 MES 升级改造，建立跨车间生产异常看板。\n2. 协调 IT 部门、外部供应商与生产厂长，确保项目里程碑按期交付。\n\n【任职要求】\n1. 具备扎实工业工程或制造数字化项目落地背景。\n2. 熟悉精益生产、IE 改善及常见制造系统集成流程。',
          feedback: null
        },
        {
          id: 'job-05', period: 'recent',
          company: '星辰智能装备', title: 'AI 解决方案架构师（制造交付）',
          city: '上海', source: 'BOSS', salary: '32-45K', scale: '500-999人',
          bucket: 'recommended', fit: '中适配', score: 82,
          evalDate: '2026-12-10', evalVersion: 'v2.0-eval-1210',
          historyVersions: ['v2.0-eval-1210（当前）'],
          snapshotDate: '2026-12-10', inKB: true,
          quickMatch: '覆盖长三角装备客户，大模型知识库与工单方案交付。',
          confirmedFacts: ['售前与标杆交付并重，需每周约 2 天长三角短途出差'],
          semanticClues: ['语义召回（0.77）：售前占比约一半，需确认个人接受度'],
          jdHighlight: '面向装备制造客户输出大模型知识库与售后工单自动化整体解决方案。',
          fullJd: '【岗位职责】\n1. 面向装备制造客户输出大模型知识库与售后工单自动化整体解决方案。\n2. 配合销售团队完成高层宣讲、POC 验证及交付交接。\n\n【任职要求】\n1. 熟悉制造业业务流，具备优秀的方案撰写与现场演示能力。',
          feedback: null
        },
        {
          id: 'job-06', period: 'recent',
          company: '明远自动化系统', title: '工业工程与数字化改善专家',
          city: '杭州', source: 'BOSS', salary: '22-30K', scale: '1000-4999人',
          bucket: 'recommended', fit: '中适配', score: 80,
          evalDate: '2026-12-09', evalVersion: 'v2.0-eval-1209',
          historyVersions: ['v2.0-eval-1209（当前）'],
          snapshotDate: '2026-12-09', inKB: true,
          quickMatch: '产线节拍平衡、物流优化与车间数字化看板落地。',
          confirmedFacts: ['传统 IE 职责清晰，车间数字化看板推行经验匹配'],
          semanticClues: ['语义召回（0.74）：AI 场景属于加分项而非主职责'],
          jdHighlight: '推进产线工时测定、瓶颈改善及车间级数字化看板落地。',
          fullJd: '【岗位职责】\n1. 推进产线工时测定、瓶颈改善及车间级数字化看板落地。\n2. 协同生产与质量部门降低在制品库存并提升准交率。',
          feedback: null
        },
        {
          id: 'job-07', period: 'recent',
          company: '启航数科', title: '企业级 Agent 实施顾问',
          city: '上海', source: 'BOSS', salary: '26-36K', scale: '100-499人',
          bucket: 'backup', fit: '中适配', score: 76,
          evalDate: '2026-12-09', evalVersion: 'v2.0-eval-1209',
          historyVersions: ['v2.0-eval-1209（当前）'],
          snapshotDate: '2026-12-08', inKB: true,
          quickMatch: '跨行业企业 Agent 实施，制造业客户占比约 30%。',
          confirmedFacts: ['负责企业知识库与审批流 Agent 配置上线与培训'],
          semanticClues: ['行业垂直度偏弱，建议放备选池观察'],
          jdHighlight: '负责企业知识库与审批流 Agent 的需求调研、配置上线与培训。',
          fullJd: '【岗位职责】\n1. 负责企业知识库与审批流 Agent 的需求调研、配置上线与培训。\n2. 总结客户共性需求反馈给研发团队。',
          feedback: null
        },
        {
          id: 'job-08', period: 'recent',
          company: '新维智能', title: '制造行业客户成功经理',
          city: '深圳', source: 'BOSS', salary: '22-30K', scale: '500-999人',
          bucket: 'hold', fit: '中适配', score: 71,
          evalDate: '2026-12-08', evalVersion: 'v2.0-eval-1208',
          historyVersions: ['v2.0-eval-1208（当前）'],
          snapshotDate: '2026-12-07', inKB: true,
          quickMatch: '深圳地区，偏重华南制造大客户续费与增购。',
          confirmedFacts: ['工作地点深圳，暂与优先城市苏州/杭州不一致'],
          semanticClues: ['续费指标权重较高'],
          jdHighlight: '负责华南制造大客户续费、活跃度运营与二次增购推进。',
          fullJd: '【岗位职责】\n1. 负责华南制造大客户续费、活跃度运营与二次增购推进。\n2. 定期组织客户业务复盘与高层拜访。',
          feedback: null
        },
        {
          id: 'job-09', period: 'recent',
          company: '瀚海工业互联网', title: '大模型行业应用架构师',
          city: '杭州', source: 'BOSS', salary: '面议', scale: '1000-4999人',
          bucket: 'pending', fit: '待评', score: null,
          evalDate: '2026-12-13', evalVersion: '待生成',
          historyVersions: ['待生成'],
          snapshotDate: '2026-12-13', inKB: false,
          quickMatch: '刚入池，岗评引擎暂停期间保留在待评队列。',
          confirmedFacts: ['尚未生成结构化评估'],
          semanticClues: ['待评估完成后生成'],
          jdHighlight: '负责制造业大模型应用落地与多系统集成架构设计。',
          fullJd: '【岗位职责】\n1. 负责制造业大模型应用落地与多系统集成架构设计。\n2. 推动标杆客户从试点到规模化复制。',
          feedback: null
        },
        {
          id: 'job-10', period: 'recent',
          company: '某隐身科技公司', title: 'AI 交付负责人',
          city: '上海', source: 'BOSS', salary: '30-45K', scale: '信息缺失',
          bucket: 'missing', fit: '缺行动依据', score: 68,
          evalDate: '2026-12-11', evalVersion: 'v2.0-eval-1211',
          historyVersions: ['v2.0-eval-1211（当前）'],
          snapshotDate: '2026-12-11', inKB: true,
          quickMatch: 'JD 过短，缺少行业场景与汇报线说明。',
          confirmedFacts: ['缺少具体行业与团队规模说明，需沟通补充核实'],
          semanticClues: ['无法确认是否涉及制造场景'],
          jdHighlight: '负责公司 AI 项目交付与客户管理，具体方向面议。',
          fullJd: '【岗位职责】\n负责公司 AI 项目交付与客户管理，具体方向面议。要求有 3 年以上交付经验。',
          feedback: null
        },
        {
          id: 'job-11', period: 'history',
          company: '苏工智能科技', title: '智能制造规划顾问',
          city: '苏州', source: '智联', salary: '26-34K', scale: '500-999人',
          bucket: 'recommended', fit: '高适配', score: 86,
          evalDate: '2026-11-28', evalVersion: 'v1.8-eval-1128',
          historyVersions: ['v1.8-eval-1128'],
          snapshotDate: '2026-11-27', inKB: true,
          quickMatch: '面向离散工厂输出精益数字化蓝图与实施路线。',
          confirmedFacts: ['历史周期记录（11 月底），不代表当前仍在招聘'],
          semanticClues: ['语义召回（0.84）：蓝图规划与工厂落地结合紧密'],
          jdHighlight: '面向装备制造客户输出精益数字化蓝图与分期实施路线图。',
          fullJd: '【岗位职责】\n1. 面向装备制造客户输出精益数字化蓝图与分期实施路线图。\n2. 指导交付团队完成首期核心车间试点验收。',
          feedback: null
        },
        {
          id: 'job-12', period: 'history',
          company: '博通精机', title: 'PMC 计划体系与系统优化主管',
          city: '苏州', source: '智联', salary: '20-28K', scale: '500-999人',
          bucket: 'backup', fit: '中适配', score: 74,
          evalDate: '2026-11-25', evalVersion: 'v1.8-eval-1125',
          historyVersions: ['v1.8-eval-1125'],
          snapshotDate: '2026-11-25', inKB: false,
          quickMatch: '偏传统 PMC 与 ERP 主数据治理。',
          confirmedFacts: ['历史周期备选记录，数字化升级空间中等'],
          semanticClues: ['未入向量索引'],
          jdHighlight: '优化主生产计划排程逻辑，推动 ERP/APS 系统数据准确率提升。',
          fullJd: '【岗位职责】\n1. 优化主生产计划排程逻辑，推动 ERP/APS 系统数据准确率提升。\n2. 监控物料齐套率与异常订单交付风险。',
          feedback: null
        },
        {
          id: 'job-13', period: 'history',
          company: '远景模具制造', title: '车间现场 IE 工程师',
          city: '苏州', source: '智联', salary: '14-18K', scale: '500-999人',
          bucket: 'reject', fit: '低适配', score: 52,
          evalDate: '2026-11-22', evalVersion: 'v1.8-eval-1122',
          historyVersions: ['v1.8-eval-1122'],
          snapshotDate: '2026-11-22', inKB: false,
          quickMatch: '纯现场工时测定，无数字化职责。',
          confirmedFacts: ['薪资与职责明显偏离目标方向'],
          semanticClues: ['无额外语义线索'],
          jdHighlight: '负责模具组装车间标准工时测定及夹具改善。',
          fullJd: '【岗位职责】\n1. 负责模具组装车间标准工时测定及夹具改善。\n2. 协助车间主任统计日产量与良率报表。',
          feedback: null
        },
        {
          id: 'job-14', period: 'history',
          company: '之江数智工厂', title: '制造 AI 场景产品专家',
          city: '杭州', source: 'BOSS', salary: '28-40K', scale: '1000-4999人',
          bucket: 'recommended', fit: '高适配', score: 88,
          evalDate: '2026-11-19', evalVersion: 'v1.7-eval-1119',
          historyVersions: ['v1.7-eval-1119'],
          snapshotDate: '2026-11-18', inKB: true,
          quickMatch: '杭州，聚焦工艺问答与质量异常归因助手。',
          confirmedFacts: ['11 月历史快照，用于与当前岗位对照参考'],
          semanticClues: ['语义召回（0.87）：工艺知识库与质量归因场景高度吻合'],
          jdHighlight: '梳理工厂工艺文档与质量客诉记录，设计可落地的 AI 问答与归因助手。',
          fullJd: '【岗位职责】\n1. 梳理工厂工艺文档与质量客诉记录，设计可落地的 AI 问答与归因助手。\n2. 建立业务验收标准并跟踪产线使用反馈。',
          feedback: null
        }
      ];

      const MOCK_FAVORITES = [
        { id: 'fav-1', stableId: 'BS-88201', account: 'BOSS 大号', listOrder: 1, company: '联科智造科技', title: '制造数字化与 AI 应用实施专家', city: '苏州·园区', archived: true, archivedAt: '12-13 19:20', exported: false, excluded: true, commStatus: 'uncommunicated', outOfRangePending: false, jdLen: '680字' },
        { id: 'fav-2', stableId: 'BS-88202', account: 'BOSS 大号', listOrder: 2, company: '汇川生态伙伴·精工数智', title: 'FDE 前置部署工程师（工业 AI）', city: '苏州', archived: true, archivedAt: '12-13 18:45', exported: false, excluded: true, commStatus: 'uncommunicated', outOfRangePending: false, jdLen: '540字' },
        { id: 'fav-3', stableId: 'BS-88203', account: 'BOSS 大号', listOrder: 3, company: '云帆工业软件', title: 'AI 产品经理（供应链与排产）', city: '杭州', archived: true, archivedAt: '12-12 21:10', exported: true, excluded: true, commStatus: 'communicated', outOfRangePending: false, jdLen: '610字' },
        { id: 'fav-4', stableId: 'BS-88204', account: 'BOSS 大号', listOrder: 4, company: '华东精密电子集团', title: '数字化转型项目经理（IE/MES）', city: '苏州', archived: true, archivedAt: '12-12 15:30', exported: true, excluded: true, commStatus: 'pending', outOfRangePending: false, jdLen: '490字' },
        { id: 'fav-5', stableId: 'BS-88205', account: 'BOSS 大号', listOrder: 5, company: '星辰智能装备', title: 'AI 解决方案架构师（制造交付）', city: '上海', archived: true, archivedAt: '12-11 11:05', exported: false, excluded: false, commStatus: 'communicated', outOfRangePending: false, jdLen: '430字' },
        { id: 'fav-6', stableId: 'BS-88206', account: 'BOSS 大号', listOrder: 6, company: '明远自动化系统', title: '工业工程与数字化改善专家', city: '杭州', archived: true, archivedAt: '12-10 16:40', exported: true, excluded: true, commStatus: 'uncommunicated', outOfRangePending: true, jdLen: '520字' },
        { id: 'fav-7', stableId: 'BS-88207', account: 'BOSS 大号', listOrder: 7, company: '苏工智能科技', title: '智能制造规划顾问', city: '苏州', archived: true, archivedAt: '11-28 14:12', exported: true, excluded: true, commStatus: 'communicated', outOfRangePending: false, jdLen: '510字' },
        { id: 'fav-8', stableId: 'BS-88208', account: 'BOSS 大号', listOrder: 8, company: '之江数智工厂', title: '制造 AI 场景产品专家', city: '杭州', archived: true, archivedAt: '11-19 10:05', exported: true, excluded: true, commStatus: 'skipped', outOfRangePending: false, jdLen: '560字' },
        { id: 'fav-9', stableId: 'BS-88209', account: 'BOSS 大号', listOrder: 9, company: '联科智造科技', title: '制造数字化与 AI 应用实施专家', city: '苏州·高新区', archived: true, archivedAt: '11-15 09:30', exported: true, excluded: true, commStatus: 'communicated', outOfRangePending: false, jdLen: '640字' }
      ];

      const MOCK_EXPLORE_FEED = [
        { id: 'exp-1', source: 'BOSS', company: '联科智造科技', title: '制造数字化与 AI 应用实施专家', city: '苏州', exp: '3-5年', scale: '100-499人', salary: '28-38K', isAi: true, excluded: true, added: false },
        { id: 'exp-2', source: 'BOSS', company: '汇川生态伙伴·精工数智', title: 'FDE 前置部署工程师（工业 AI）', city: '苏州', exp: '3-5年', scale: '50-99人', salary: '25-35K', isAi: true, excluded: false, added: false },
        { id: 'exp-3', source: '智联', company: '云帆工业软件', title: 'AI 产品经理（供应链与排产）', city: '杭州', exp: '3-5年', scale: '500-999人', salary: '30-42K', isAi: true, excluded: false, added: false },
        { id: 'exp-4', source: '智联', company: '长三角智造创新中心', title: '工业数字化咨询顾问（MES/APS）', city: '苏州', exp: '5年以上', scale: '100-499人', salary: '26-34K', isAi: false, excluded: false, added: false },
        { id: 'exp-5', source: 'BOSS', company: '启航数科', title: '企业级 Agent 实施顾问', city: '上海', exp: '3-5年', scale: '100-499人', salary: '24-32K', isAi: true, excluded: false, added: false }
      ];

      const MOCK_HISTORY_ITEMS = [
        { id: 'his-1', type: 'cycle', date: '2026-12-13 18:10', title: '最近有效评估周期（12-07 至 12-13）', status: '已完成', statusCls: 'state-green', detail: '共评估 10 个岗位：推荐 6、备选 2、暂缓 1、缺依据 1（默认 0 预选）', jobId: 'job-01' },
        { id: 'his-2', type: 'agent', date: '2026-12-13 17:42', title: 'Agent 任务：苏州/杭州制造数字化与 AI 实施', status: '待批准', statusCls: 'state-amber', detail: '停在阶段 1 计划审查，未自动启动采集或发送。', jobId: null },
        { id: 'his-3', type: 'agent', date: '2026-12-11 20:15', title: 'Agent 任务：长三角工业软件产品岗定向巡检', status: '已取消', statusCls: 'state-muted', detail: '用户主动取消，已保留 18 份本地快照。', jobId: null },
        { id: 'his-4', type: 'snapshot', date: '2026-11-27 14:12', title: '历史快照：苏工智能科技 · 智能制造规划顾问', status: '历史快照', statusCls: 'state-blue', detail: '苏州 · 智联 · 26-34K（历史岗位不等于当前在招）', jobId: 'job-11' },
        { id: 'his-5', type: 'snapshot', date: '2026-11-18 10:05', title: '历史快照：之江数智工厂 · 制造 AI 场景产品专家', status: '历史快照', statusCls: 'state-blue', detail: '杭州 · BOSS · 28-40K（历史岗位不等于当前在招）', jobId: 'job-14' }
      ];

      // Shared local operation logs (single source of truth for H1-B History & Diagnostics)
      const MOCK_OP_LOGS = [
        { date: '2026-12-13 19:20', action: '收藏管理：执行增量未沟通 JD 归档检查', status: '成功', cls: 'state-green' },
        { date: '2026-12-13 18:05', action: '岗位知识库：增量更新本地快照索引', status: '可用', cls: 'state-green' },
        { date: '2026-12-13 17:42', action: 'Agent 工作台：生成执行计划并停在人工批准边界', status: '待批准', cls: 'state-amber' }
      ];

      // Unevaluated Markdown-imported JDs (Source C: direct import without requiring Job Evaluation)
      const MOCK_MD_JOBS = [
        {
          id: 'md-job-01', company: '智联精工装备（MD 导入）', title: '产线 AI 质检与实施顾问',
          city: '苏州', source: 'Markdown 导入', salary: '24-32K', score: null, fit: null,
          evalVersion: null, snapshotDate: '2026-12-13',
          confirmedFacts: [],
          jdHighlight: '负责离散制造产线视觉质检与异常诊断方案落地，直接从收藏 Markdown 归档导入（未经岗评）。',
          fullJd: '【岗位职责】\n1. 负责离散制造产线视觉质检与异常诊断方案现场实施与验收。\n2. 梳理工厂质量异常工单，配合算法与工程团队完成数据回流与模型调优。\n3. 编写客户操作培训手册并跟踪上线后良率改善。\n\n【任职要求】\n1. 熟悉制造业车间质量或生产管理流程，具备数字化项目实施经验。\n2. 沟通清晰，能适应长三角短途现场交付。'
        }
      ];

      function findAnyJob(id) {
        return MOCK_JOBS.find(j => j.id === id) || MOCK_MD_JOBS.find(j => j.id === id) || null;
      }
      const WORKBENCH_PRESET_INPUTS = [
        '帮我寻找苏州或杭州的制造数字化 / AI 应用实施岗位，评估后整理沟通草稿',
        '帮我寻找苏州或杭州的 AI 应用实施 / FDE 岗位，评估后整理沟通草稿',
        '帮我寻找长三角制造数字化与 MES 升级岗位，按高适配优先排序',
        '筛选苏州工业工程与 PMC 数字化改善岗位，避开纯现场工时岗'
      ];

      const JOB_HISTORY_SNAPSHOTS = {
        'job-01': {
          'v1.9-eval-1205': {
            score: 86,
            fit: '高适配',
            evalDate: '2026-12-05',
            snapshotDate: '2026-12-05',
            confirmedFacts: [
              '苏州工业园区办公，早期版本侧重离散制造 MES/APS 需求调研与现场上线支持',
              '明确要求工业工程（IE）或生产计划（PMC）数字化项目交付经验',
              '历史评估快照日期 2026-12-05（该版尚未新增 AI 工艺知识库试点要求）'
            ],
            semanticClues: [
              '12-05 版本 JD 未明确提及大模型/Agent，12-12 修订版新增了 AI 知识库与排产问答场景',
              '建议沟通时确认最新汇报关系与 AI 场景落地占比'
            ],
            fullJd: '【历史快照 · 2026-12-05（v1.9 评估基线）】\n【岗位职责】\n1. 负责离散制造客户 MES/APS 项目现场需求调研、流程梳理与蓝图方案编制。\n2. 协调开发与现场实施团队推进排产模块上线，跟踪产线试运行与客户验收。\n3. 沉淀离散制造行业交付模板，支持区域内重点客户续约与二期扩展。\n\n【任职要求】\n1. 本科及以上学历，工业工程、自动化、信息管理相关专业优先。\n2. 具备制造现场精益改善或 PMC/MES 项目实施交付经验。\n3. 具备良好的跨部门沟通与文档沉淀能力。'
          }
        },
        'job-02': {
          'v1.9-eval-1206': {
            score: 84,
            fit: '高适配',
            evalDate: '2026-12-06',
            snapshotDate: '2026-12-06',
            confirmedFacts: [
              '苏州工业园区办公，聚焦装备制造客户现场数字化诊断与交付协调',
              '2026-12-06 历史快照未单列企业级知识库调优指标'
            ],
            semanticClues: [
              '后续 12-12 版本强化了 FDE 前置部署与上线采纳率复盘要求'
            ],
            fullJd: '【历史快照 · 2026-12-06（v1.9 评估基线）】\n【岗位职责】\n1. 驻场或高频拜访长三角装备制造客户，梳理车间排产与设备异常处置痛点。\n2. 配合研发团队完成原型功能验证、现场部署与客户关键用户培训。\n\n【任职要求】\n1. 熟悉制造业产线运营流程，能快速理解客户现场约束。\n2. 有数字化实施或解决方案交付经验者优先。'
          }
        }
      };


      /* ==================== STATE ==================== */
      const state = {
        activeNav: 'workbench',
        sidebarCollapsed: false,
        protoOpen: false,

        // Agent task lifecycle (strictly decoupled from background engine toggle!)
        // pending_approval | running | awaiting_human | paused | expired | recovered | degraded | cancelled
        agentScenario: 'idle',
        agentInput: '帮我寻找苏州或杭州的制造数字化 / AI 应用实施岗位，评估后整理沟通草稿',
        agentPlanExpanded: true,
        agentInputTouched: false,
        showTechDetails: false,
        ragQuery: '',

        kbStatus: 'ready',
        kbPermission: 'maintainer',
        kbBuildProgress: 68,
        kbTab: 'search',       // search | skills | gap
        kbQuery: '',
        kbSelectedId: 'job-01',
        kbSelectedSkill: '工业现场与 MES/ERP 流程落地',
        kbMaintOpen: false,
        kbEvalOpen: false,
        p3View: 'home',              // home | task | eval | result | history
        p3SimMode: 'normal',         // normal | ready | server_unknown | save_fail | gate_fail | holdout_interrupt
        p3ActiveCaseId: 'Q-030',
        p3CandidateCursor: 0,
        p3CaseCursors: {},
        p3ForcedDetailId: null,
        p3PickedFromSearch: false,
        p3PendingDraft: null,        // { case_id, detail_id, choice } when save_fail occurs (unsaved draft only)
        p3LastError: '',
        p3EditModalCase: null,
        p3DrawerKw: '',
        p3DrawerCity: 'all',
        p3DrawerPage: 1,
        p3FrozenSnapshots: [],
        p3ActiveFrozenId: null,
        p3HoldoutQuotaBySnapshot: {}, // keyed by immutable snapshot_uid (synthetic demo quota lock)
        p3HistoryRuns: [],
        p3ActiveResultId: null,
        p3RunSeq: 0,
        p3EvalState: {
          snapshotId: null,
          snapshotUid: null,
          devBaselineStatus: 'not_run',
          devBaselineReceipt: null,
          bizThresholdsApproved: false,
          bizThresholdTarget: { recall10: 85, mrr: 72, refusalAcc: 90 },
          devTuningUsed: false,
          devTuningStatus: 'not_run',
          devTunedReceipt: null,
          candidateFrozenId: null,
          candidateFrozenAt: null,
          holdoutStatus: 'not_run',
          holdoutReceipt: null
        },
        generatedDrafts: [],   // ONLY populated after explicit confirm -> generate drafts

        // Independent background runtime statuses (never falsely imply Agent stage completion)
        bossConnected: false,
        zhilianConnected: false,
        evalEnginePaused: true,

        evalSubTab: 'list',
        evalBucket: 'recommended',
        evalViewMode: 'list',
        evalTime: 'recent',
        evalSource: 'all',
        evalCity: 'all',
        evalFit: 'all',
        evalSearch: '',
        evalSort: 'fit',
        evalPage: 1,
        evalPageSize: 5,
        decisions: {},

        favTab: 'archives',
        favConnection: 'connected',
        favSearch: '',
        favExportFilter: 'all',
        favRestoredId: 'fav-4',
        favRestoredDismissed: false,
        favCollectMode: 'incremental',
        favExcludeMode: 'incremental',
        exportBatchCount: 2,
        // V1.6 Favorites Batch Cutoff Mechanism (Strictly separate from browse position & checkpoint)
        favCutoffId: 'fav-5',            // 星辰智能装备 · AI 解决方案架构师（BS-88205）
        favCutoffConfirmed: false,       // Must confirm or calibrate before incremental uncommunicated JD collection
        favCutoffScenario: 'normal',     // normal | first_time | missing
        favCollectCheckpoint: null,      // Preserved independently on disconnect
        favBatchNo: 3,
        favCalibSearch: '',
        favCalibDraftId: 'fav-5',
        favShowOutOfRangeOnly: false,
        favNextCandidateDismissed: false,

        // V1.7 Favorites production capabilities
        favShowMaintDrawer: false,
        favRunning: false,

        // V1.7 Explore (Single entry -> BOSS / 智联 Independent Tabs, grounded in 01_ENGINE_UI_FACTS.md)
        exploreTab: 'boss',              // boss | zhaopin
        bossPaired: false,
        bossBoundTab: false,
        bossPairCode: 'DEMO-BOSS-4829',
        bossEngineStatus: 'unknown',     // unknown | ready | running | stopped | error
        bossShowDetails: false,
        bossCities: '苏州、杭州',
        bossKeywords: '制造数字化、工业 AI、FDE',
        bossScale: '不限（AI 岗门槛取消待上线 · 模拟）',

        zhilianPaired: false,
        zhilianBoundTab: false,
        zhilianPairCode: 'DEMO-ZL-7315',
        zhilianEngineStatus: 'unknown',  // unknown | ready | running | pending_web | error
        zhilianShowDetails: false,
        zhilianCities: '苏州、杭州、上海',
        zhilianKeywords: '智能制造、AI 产品、MES',
        zhilianPace: '间隔 4s · 滚动 3 批 · 目标 25 岗',
        zlAdvancedOpen: false,
        favMoreMenuOpen: false,
        c9ModalOpen: false,
        c9SelectedFile: null,
        dualModalContext: 'eval',

        // V1.7 Comm (greetings.html facts: Markdown->Word, model/thinking, rule & fact verification, versions)
        commModel: '标准推理（模拟）',
        commThinking: '高',
        commDirty: false,
        commVersion: 'v1',

        // V1.8 Comm 3-Column Workbench (Grounded IE & Manufacturing Digitalization copy, zero fabricated enterprise AI history)
        commFilter: 'all',
        commSelectedId: 'job-02',
        commEmptyMode: false,
        commBatchSelected: {},
        commImportDraft: { company: '星辰智能装备', title: 'AI 解决方案架构师（制造交付）', city: '上海', salary: '32-45K', jobId: 'job-05' },
        commDrafts: {
          'job-01': { status: 'review', tone: '制造场景', text: '您好，看到贵司在招聘「制造数字化与 AI 应用实施专家」。我具备工业工程（IE）与制造现场数字化改善背景，熟悉生产计划（PMC）、排产瓶颈诊断与跨部门项目交付验收，希望能进一步了解该岗位的具体工厂落地场景。' },
          'job-02': { status: 'review', tone: '项目导向', text: '您好，关注到贵司「FDE 前置部署工程师（工业 AI）」岗位。我长期在制造业产线开展精益流程梳理、标准作业与数字化系统对接，能高效衔接现场需求与工程交付边界，期待交流具体产线场景与团队分工。' }
        },

        // V1.10-Final B9 Favorites selective batch state
        favSyncFilter: 'all',            // all | synced | unsynced
        favSelected: {},                 // Default 0 selected!
        favSimPartialFail: false,        // Demo toggle for partial failure & retry
        favLastPartialFail: null,        // { act, failedIds, successCount }
        favExportBatches: [
          { id: '#20261211-01', time: '2026-12-11 21:15', count: 2, scope: '联科智造科技 等 2 岗' },
          { id: '#20261209-02', time: '2026-12-09 16:45', count: 1, scope: '云帆工业软件 1 岗' }
        ],

        // V1.10-Final C6 Unified Batch Comm Workflow & 3-Source Linkage
        commBatch: [
          { jobId: 'job-02', source: 'eval', status: 'generated', version: 'v1', saveState: 'saved', text: '您好，关注到贵司「FDE 前置部署工程师（工业 AI）」岗位。我长期在制造业产线开展精益流程梳理、标准作业与数字化系统对接，能高效衔接客户现场需求与工程交付边界，也持续进行 AI 场景原型实践，期待进一步交流具体产线场景与团队分工，谢谢！', history: [{ ver: 'v1', time: '12-13 19:20', note: '首次批量生成', text: '您好，关注到贵司「FDE 前置部署工程师（工业 AI）」岗位。我长期在制造业产线开展精益流程梳理、标准作业与数字化系统对接，能高效衔接客户现场需求与工程交付边界，也持续进行 AI 场景原型实践，期待进一步交流具体产线场景与团队分工，谢谢！' }] },
          { jobId: 'job-14', source: 'agent', status: 'generated', version: 'v1', saveState: 'saved', text: '您好，看到贵司「制造 AI 场景产品专家」聚焦工艺问答与质量异常归因。我具备工业工程与制造数字化实施背景，熟悉工厂一线工艺文档流转与质量改善流程，希望将现场业务理解与 AI 场景设计结合，期待交流岗位细节，谢谢！', history: [{ ver: 'v1', time: '12-13 19:21', note: 'Agent 人工拍板后生成', text: '您好，看到贵司「制造 AI 场景产品专家」聚焦工艺问答与质量异常归因。我具备工业工程与制造数字化实施背景，熟悉工厂一线工艺文档流转与质量改善流程，希望将现场业务理解与 AI 场景设计结合，期待交流岗位细节，谢谢！' }] },
          { jobId: 'job-11', source: 'eval', status: 'generated', version: 'v1', saveState: 'saved', text: '您好，对贵司「智能制造规划顾问」岗位很感兴趣。我具备离散制造精益改善与 MES/PMC 数字化协同经验，擅长从车间瓶颈切入梳理可落地的数字化路线并推动试点验收，期待进一步沟通贵司目前的重点客户行业与交付模式，谢谢！', history: [{ ver: 'v1', time: '12-13 19:21', note: '首次批量生成', text: '您好，对贵司「智能制造规划顾问」岗位很感兴趣。我具备离散制造精益改善与 MES/PMC 数字化协同经验，擅长从车间瓶颈切入梳理可落地的数字化路线并推动试点验收，期待进一步沟通贵司目前的重点客户行业与交付模式，谢谢！' }] },
          { jobId: 'job-05', source: 'eval', status: 'pending', version: 'v0', saveState: 'saved', text: '', history: [] },
          { jobId: 'job-04', source: 'eval', status: 'pending', version: 'v0', saveState: 'saved', text: '', history: [] }
        ],
        commSearch: '',
        commStatusFilter: 'all',
        commModelConfig: 'current',      // current | deep | unavailable
        commBatchRunning: false,
        commBatchProgress: { done: 0, total: 0 },
        commImportMenuOpen: false,
        commMoreMenuOpen: false,
        commSimSaveFail: false,
        commUnevalImported: false,

        // V1.9 Explore experience field (explicitly marked pending rule) & Interactive History + H1-B Approved Default Merge
        bossExp: '不限（5年经验口径待决 · 模拟）',
        zhilianScale: '不限（AI 岗门槛取消待上线 · 模拟）',
        zhilianExp: '不限（5年经验口径待决 · 模拟）',
        activeDrawer: null,
        dualModalJobId: null,
        dualModalHighlight: false,
        dualModalVersion: null,
        historyType: 'daily',
        historySearch: '',
        historyDateFilter: 'all',
        historySort: 'desc',
        historyPage: 1,
        navMergeCandidate: true,
        settingsTab: 'profile',

        // V1.6 Profile
        profileName: '演示用户',
        profileTargets: 'AI 应用实施 / 数字化产品经理 / 业务分析',
        profileBg: '合成示例：业务流程梳理、数据分析与项目协作',
        profileCities: '城市 A / 城市 B / 城市 C'
      };

      function applyHashRoute() {
        const h = (window.location.hash || '').replace('#', '');
        if (!h) return;
        if (h.includes('collapsed')) state.sidebarCollapsed = true;
        if (h.includes('settings')) { state.activeNav = 'settings'; }
        else if (h.includes('explore')) { state.activeNav = 'explore'; }
        else if (h.includes('comm')) { state.activeNav = 'comm'; }
        else if (h.includes('history')) { if (state.navMergeCandidate) { state.activeNav = 'settings'; state.settingsTab = 'history'; } else { state.activeNav = 'history'; } }
        else if (h.includes('eval')) { state.activeNav = 'eval'; state.evalSubTab = 'list'; }
        else if (h.includes('fav')) { state.activeNav = 'fav'; }
        else if (h.includes('kb-skills')) { state.activeNav = 'kb'; state.kbTab = 'skills'; }
        else if (h.includes('kb-gap')) { state.activeNav = 'kb'; state.kbTab = 'gap'; }
        else if (h.includes('kb')) { state.activeNav = 'kb'; }
        else if (h.includes('workbench')) { state.activeNav = 'workbench'; }
      }

      /* ==================== HELPERS ==================== */
      function esc(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }

      function localDemoDownload(name, content, mime) {
        try { const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);return true; }
        catch(e){showToast('文件生成失败，请重试');return false;}
      }
      function demoFavText(f){return `【模拟归档 JD 正文】\n公司：${f.company}\n岗位：${f.title}\n地点：${f.city}\n\n职责：负责制造数字化或 AI 场景方案落地，推动业务与技术团队完成交付验收。`;}
      function demoExportFav(items,jsonl=false){if(!items.length){showToast('没有可导出的岗位');return false;}const text=jsonl?items.map(f=>JSON.stringify({id:f.stableId,company:f.company,title:f.title,city:f.city,archivedAt:f.archivedAt,simulated:true,jd:demoFavText(f)})).join('\n'):items.map(f=>`## ${f.company} · ${f.title}\n档案：${f.stableId} · ${f.archivedAt}\n\n${demoFavText(f)}`).join('\n\n---\n\n');return localDemoDownload('JobPilot_模拟收藏档案.'+(jsonl?'jsonl':'md'),text,jsonl?'application/x-ndjson;charset=utf-8':'text/markdown;charset=utf-8');}
      function demoRegisterFav(items){items.forEach(f=>f.exported=true);state.favExportBatches.unshift({id:'#DEMO-'+Date.now(),time:'刚刚',count:items.length,scope:items[0].company+' 等 '+items.length+' 岗',ids:items.map(f=>f.id)});state.exportBatchCount=state.favExportBatches.length;}
      function wordSelection(){return state.commBatch.filter(x=>state.commBatchSelected[x.jobId]&&['generated','review'].includes(x.status)&&x.saveState==='saved'&&x.text.trim()).map(it=>({jobId:it.jobId,text:it.text,version:it.version,status:it.status,saveState:it.saveState}));}
      let demoWordSnapshot=null;
      function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => el.classList.remove('show'), 2400);
      }

      function getDecisionCounts() {
        let advance = 0, skip = 0, hold = 0;
        Object.values(state.decisions).forEach(v => {
          if (v === 'advance') advance++;
          else if (v === 'skip') skip++;
          else if (v === 'hold') hold++;
        });
        return { advance, skip, hold };
      }

      function getJobsByEvalTime() {
        return state.evalTime === 'recent' ? MOCK_JOBS.filter(j => j.period === 'recent') : MOCK_JOBS;
      }

      function renderScoreRing(score) {
  if (score === null || score === undefined || score === '' || !Number.isFinite(Number(score))) return '<span class="jp-score-empty" aria-label="暂无评分">—</span>';
  const pct = Math.max(0, Math.min(100, Number(score)));
  const r = 15, c = 2 * Math.PI * r, label = String(pct);
  const stroke = pct >= 90 ? '#1b6f50' : (pct >= 85 ? '#2b6a76' : '#53667a');
  const track = pct >= 90 ? '#dff1e9' : (pct >= 85 ? '#e1eff2' : '#e7ecf1');
  const size = label.length <= 2 ? 13.5 : label.length === 3 ? 11.5 : label.length === 4 ? 10 : 9.5;
  const fit = label.length > 4 ? ' textLength="20" lengthAdjust="spacingAndGlyphs"' : '';
  return `<div class="score-ring" role="img" aria-label="适配分 ${label}" title="适配分 ${label}"><svg class="jp-score-ring-svg" width="38" height="38" viewBox="0 0 38 38" aria-hidden="true"><g transform="rotate(-90 19 19)"><circle cx="19" cy="19" r="15" fill="none" stroke="${track}" stroke-width="3.2"/>${pct > 0 ? `<circle cx="19" cy="19" r="15" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-pct/100)}"/>` : ''}</g><text class="jp-score-glyph" x="19" y="19" font-size="${size}" fill="${stroke}"${fit}>${label}</text></svg></div>`;
}


      function syncSidebar() {
        const sb = document.getElementById('sidebar');
        sb.classList.toggle('collapsed', state.sidebarCollapsed);
        document.getElementById('collapseSvg').style.transform = state.sidebarCollapsed ? 'rotate(180deg)' : '';

        // Agent 工作台 ALWAYS stays forest green; is-current adds subtle focus ring only when on workbench
        document.getElementById('nav-workbench').classList.toggle('is-current', state.activeNav === 'workbench');
        document.querySelectorAll('.nav-item').forEach(btn => {
          const isHis = btn.dataset.nav === 'history';
          if (isHis) btn.style.display = state.navMergeCandidate ? 'none' : '';
          const activeMatch = state.navMergeCandidate && state.activeNav === 'history'
            ? btn.dataset.nav === 'settings'
            : btn.dataset.nav === state.activeNav;
          btn.classList.toggle('active', activeMatch);
        });

        document.getElementById('sideBossState').innerHTML = state.bossConnected
          ? '<span class="dot dot-lg dot-green"></span><span class="state-green">已连接</span>'
          : '<span class="dot dot-lg dot-gray"></span><span class="state-muted">待连接</span>';
        document.getElementById('sideZhilianState').innerHTML = state.zhilianConnected
          ? '<span class="dot dot-lg dot-green"></span><span class="state-green">已连接</span>'
          : '<span class="dot dot-lg dot-gray"></span><span class="state-muted">待连接</span>';
        document.getElementById('sideEvalState').innerHTML = state.evalEnginePaused
          ? '<span class="dot dot-lg dot-amber"></span><span class="state-amber">已暂停</span>'
          : '<span class="dot dot-lg dot-green"></span><span class="state-green">运行中</span>';

        document.getElementById('navEvalCount').textContent = String(getJobsByEvalTime().length);
        document.getElementById('navFavCount').textContent = String(MOCK_FAVORITES.length);
        const kbCountEl = document.getElementById('navKbCount');
        if (kbCountEl) kbCountEl.textContent = state.kbStatus === 'empty' ? '0' : String(MOCK_JOBS.filter(j => j.inKB).length);
        const commCountEl = document.getElementById('navCommCount');
        const draftCnt = state.commEmptyMode ? 0 : state.commBatch.length;
        if (commCountEl) {
          commCountEl.textContent = String(draftCnt);
          commCountEl.style.display = draftCnt > 0 ? '' : 'none';
        }
        const divEl = document.getElementById('navSettingsDivider');
        if (divEl) divEl.style.display = state.navMergeCandidate ? '' : 'none';
      }

      function renderProtoPopover() {
        if (!document.getElementById('protoAgentChips')) return;
        const agentOpts = [
          ['pending_approval', '待批准'], ['running', '寻岗中'], ['awaiting_human', '待人工拍板'],
          ['paused', '已暂停'], ['expired', '过期重批'], ['recovered', '恢复重批'],
          ['degraded', '失败降级'], ['cancelled', '已取消']
        ];
        document.getElementById('protoAgentChips').innerHTML = agentOpts.map(([k, lbl]) =>
          `<button class="proto-chip ${state.agentScenario === k ? 'active' : ''}" data-set-scenario="${k}">${lbl}</button>`
        ).join('');

        const kbOpts = [['empty', '未建立'], ['building', '构建中'], ['ready', '可用'], ['error', '故障']];
        document.getElementById('protoKbChips').innerHTML = kbOpts.map(([k, lbl]) =>
          `<button class="proto-chip ${state.kbStatus === k ? 'active' : ''}" data-kb-status="${k}">${lbl}</button>`
        ).join('') + `
          <button class="proto-chip ${state.kbPermission === 'readonly' ? 'active' : ''}" data-kb-perm="${state.kbPermission === 'readonly' ? 'maintainer' : 'readonly'}">
            ${state.kbPermission === 'readonly' ? '只读权限' : '可维护'}
          </button>`;

        const favOpts = [['connected', '已连接'], ['disconnected', '未连接'], ['interrupted', '断连保护']];
        document.getElementById('protoFavChips').innerHTML = favOpts.map(([k, lbl]) =>
          `<button class="proto-chip ${state.favConnection === k ? 'active' : ''}" data-fav-conn="${k}">${lbl}</button>`
        ).join('') + `<button class="proto-chip ${state.favSimPartialFail ? 'active' : ''}" id="protoFavPartialFailBtn">部分失败演练</button>`;

        const cutOpts = [['normal', '正常截止'], ['first_time', '首次无截止'], ['missing', '截止缺失'], ['new_batch', '模拟新批']];
        document.getElementById('protoCutoffChips').innerHTML = cutOpts.map(([k, lbl]) =>
          `<button class="proto-chip ${state.favCutoffScenario === k ? 'active' : ''}" data-cutoff-scene="${k}">${lbl}</button>`
        ).join('');

        const bossOpts = [['unknown', 'BOSS 未连接'], ['ready', 'BOSS 就绪'], ['running', 'BOSS 巡检中'], ['stopped', 'BOSS 已封存'], ['error', 'BOSS 异常']];
        const bossEl = document.getElementById('protoBossChips');
        if (bossEl) bossEl.innerHTML = bossOpts.map(([k, lbl]) =>
          `<button class="proto-chip ${state.bossEngineStatus === k ? 'active' : ''}" data-proto-boss="${k}">${lbl}</button>`
        ).join('');

        const zlOpts = [['unknown', '智联未连接'], ['ready', '智联就绪'], ['running', '智联巡检中'], ['pending_web', '智联待确认'], ['error', '智联异常']];
        const zlEl = document.getElementById('protoZlChips');
        if (zlEl) zlEl.innerHTML = zlOpts.map(([k, lbl]) =>
          `<button class="proto-chip ${state.zhilianEngineStatus === k ? 'active' : ''}" data-proto-zl="${k}">${lbl}</button>`
        ).join('');

        const commEl = document.getElementById('protoCommChips');
        if (commEl) commEl.innerHTML = `
          <button class="proto-chip ${!state.commEmptyMode && state.commBatch.every(x => x.status === 'generated') && state.commModelConfig !== 'unavailable' ? 'active' : ''}" data-proto-comm="done">C6 全部完成</button>
          <button class="proto-chip" data-proto-comm="pending">C6 待生成</button>
          <button class="proto-chip" data-proto-comm="partial_fail">C6 部分失败</button>
          <button class="proto-chip" data-proto-comm="uneval">C6 含未评估MD</button>
          <button class="proto-chip ${state.commModelConfig === 'unavailable' ? 'active' : ''}" data-proto-comm="model_err">C6 模型不可用</button>
          <button class="proto-chip ${state.commEmptyMode ? 'active' : ''}" data-proto-comm="empty">C6 空态</button>
          <button class="proto-chip ${state.navMergeCandidate ? 'active' : ''}" data-proto-merge="merged">H1-B 合并(现行)</button>
          <button class="proto-chip ${!state.navMergeCandidate ? 'active' : ''}" data-proto-merge="split">旧独立对照</button>
        `;
      }

      /* ==================== 5-STAGE CONTINUOUS FLOW LOGIC (R4 APPROVED) ==================== */
      function buildFiveStages(s, counts) {
        let t1 = '待拆解', t2 = '待执行', t3 = '待执行', t4 = counts.advance > 0 ? `已选 ${counts.advance} 岗` : '人工必经', t5 = '待拍板';
        let activeIdx = 0, errIdx = 0;
        let doneSet = new Set();

        const batchGenCount = state.commEmptyMode ? 0 : state.commBatch.filter(x => x.status === 'generated').length;

        if (s === 'idle') {
          t1 = '待开始'; activeIdx = 1;
        } else if (s === 'pending_approval') {
          t1 = '待确认'; activeIdx = 1;
        } else if (s === 'running') {
          doneSet.add(1); t1 = '已确认';
          t2 = '寻岗中'; activeIdx = 2;
        } else if (s === 'awaiting_human') {
          doneSet.add(1); doneSet.add(2); doneSet.add(3);
          t1 = '已完成'; t2 = '已完成'; t3 = '已完成';
          t4 = counts.advance > 0 ? `已选 ${counts.advance} 岗` : '待你选岗';
          activeIdx = 4;
          if (batchGenCount > 0) t5 = `${batchGenCount} 份草稿`;
        } else if (s === 'paused') {
          doneSet.add(1); t1 = '已确认'; t2 = '已暂停'; activeIdx = 2;
        } else if (s === 'expired') {
          t1 = '计划过期'; activeIdx = 1;
        } else if (s === 'recovered') {
          doneSet.add(1); t1 = '已确认'; t2 = '待继续'; activeIdx = 2;
        } else if (s === 'degraded') {
          doneSet.add(1); t1 = '已确认'; t2 = '已降级'; errIdx = 2;
        } else if (s === 'cancelled') {
          t1 = '已取消';
        }

        const items = [
          { idx: 1, cls: 'f10-s1', name: '制定计划', tag: t1, act: 'stage-plan' },
          { idx: 2, cls: 'f10-s2', name: '寻找岗位', tag: t2, act: 'stage-explore' },
          { idx: 3, cls: 'f10-s3', name: '评估岗位', tag: t3, act: 'stage-eval' },
          { idx: 4, cls: 'f10-s4', name: '选岗确认', tag: t4, act: 'stage-decide', isGate: true },
          { idx: 5, cls: 'f10-s5', name: '准备招呼语', tag: t5, act: 'stage-comm' }
        ];

        const arrowSvg = `
          <div class="f10-arrow" aria-hidden="true">
            <svg width="24" height="22" viewBox="0 0 24 22" fill="none">
              <defs>
                <linearGradient id="f10ArrGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#a6d6b9" stop-opacity="0.35"/>
                  <stop offset="100%" stop-color="#e0f3e6" stop-opacity="1"/>
                </linearGradient>
              </defs>
              <path d="M1 7 H12 V0 L24 11 L12 22 V15 H1 Z" fill="url(#f10ArrGrad)"/>
            </svg>
          </div>`;

        return items.map((st, i) => {
          const ico = errIdx === st.idx ? '!'
            : (doneSet.has(st.idx) ? '✓'
            : (st.isGate ? '◆' : String(st.idx)));
          const extraCls = `${activeIdx === st.idx ? 'is-active' : ''} ${errIdx === st.idx ? 'is-error' : ''}`;
          return `
            <button class="f10-stage-card ${st.cls} ${extraCls}" data-stage-action="${st.act}">
              <span class="f10-stage-left">
                <span class="f10-stage-dot">${ico}</span>
                <span class="f10-stage-name">${st.name}</span>
              </span>
              <span class="f10-stage-status">${st.tag}</span>
            </button>${i < items.length - 1 ? arrowSvg : ''}`;
        }).join('');
      }

      /* ==================== VIEW 1: WORKBENCH (R4 APPROVED) ==================== */
      function renderWorkbench() {
        const s = state.agentScenario;
        const counts = getDecisionCounts();
        const recentRecs = MOCK_JOBS.filter(j => j.period === 'recent' && j.bucket === 'recommended');

        const bandMap = {
          idle: { tone: '', title: '', actions: '' },
          pending_approval: {
            tone: '',
            title: '计划待确认：'+esc(state.agentInput),
            actions: `<button class="btn btn-secondary btn-sm" data-agent-act="cancel">取消</button>
                      <button class="btn btn-primary btn-sm" data-agent-act="approve">确认执行</button>`
          },
          running: {
            tone: '',
            title: window.innerWidth <= 768 ? '正在寻找岗位 · 已处理 18 / 25 份候选岗位' : '模拟寻岗与评估 · 已处理 18 / 25 份候选岗位',
            extra: `<div class="progress-bar-sm"><div style="width:72%;"></div></div>`,
            actions: `<button class="btn btn-amber btn-sm" data-agent-act="pause">暂停</button>
                      <button class="btn btn-secondary btn-sm" data-agent-act="cancel">取消</button>
                      <button class="btn-link" id="togglePlanBtn">${state.agentPlanExpanded ? '收起 ▴' : '进展 ▾'}</button>`
          },
          awaiting_human: {
            tone: 'tone-gate',
            title: '已完成寻岗与岗位评估 · 请在评估清单中选择拟沟通岗位',
            actions: `<button class="btn btn-gate btn-sm" data-nav="eval">查看评估并选岗</button>`
          },
          paused: {
            tone: 'tone-amber',
            title: '寻岗已暂停 · 已保留 18 份快照（继续前需确认）',
            actions: `<button class="btn btn-primary btn-sm" data-agent-act="request-resume">继续寻岗</button>
                      <button class="btn btn-secondary btn-sm" data-agent-act="cancel">结束任务</button>`
          },
          expired: {
            tone: 'tone-amber',
            title: '原计划已过期失效 · 请重新确认后再执行',
            actions: `<button class="btn btn-primary btn-sm" data-agent-act="request-reapprove">确认执行计划</button>
                      <button class="btn btn-secondary btn-sm" data-agent-act="cancel">结束任务</button>`
          },
          recovered: {
            tone: 'tone-amber',
            title: '检测到上次未完成任务（保留 18 份快照）',
            actions: `<button class="btn btn-primary btn-sm" data-agent-act="request-reapprove">继续未完成任务</button>
                      <button class="btn btn-secondary btn-sm" data-nav="eval">查看已有结果</button>`
          },
          degraded: {
            tone: 'tone-red',
            title: '智联通道异常 · 已降级为本地快照与 BOSS 队列',
            actions: `<button class="btn btn-primary btn-sm" data-agent-act="retry">重试连接</button>
                      <button class="btn btn-secondary btn-sm" data-nav="explore">手动岗探</button>`
          },
          cancelled: {
            tone: 'tone-neutral',
            title: '上次任务已结束 · 已保留既有快照，可输入新目标重新制定计划',
            actions: `<button class="btn btn-secondary btn-sm" data-nav="eval">查看评估</button>
                      <button class="btn-link" data-nav="history">任务历史 ›</button>`
          }
        }[s];

        return `
          <!-- FE-01 R4 Approved Green Hero + Quick Targets + 5-Stage Flow -->
          <section class="f10-hero">
            <div class="f10-head">
              <div class="f10-brand">
                <span class="f10-brand-ico" aria-hidden="true">✦</span>
                <h1 class="f10-title">Agent 工作台</h1>
              </div>
            </div>

            <div class="f10-mid-grid">
              <div class="f10-input-card">
                <textarea class="f10-textarea" id="heroPromptInput" rows="2" placeholder="输入求职目标，例如：寻找苏州或杭州的 AI 应用实施岗位">${esc(state.agentInput)}</textarea>
                <div class="f10-input-foot">
                  <span class="f10-input-hint">先制定计划，经你确认后再执行</span>
                  <button class="f10-submit-btn" id="heroPlanBtn">制定计划 →</button>
                </div>
              </div>

              <div class="f10-quick-panel">
                <div class="f10-quick-title">快捷目标</div>
                <div class="f10-quick-cols">
                  <button class="f10-quick-item" data-chip="帮我寻找苏州或杭州的 AI 应用实施 / FDE 岗位，评估后整理沟通草稿">
                    <svg width="28" height="28" viewBox="-16 -16 32 32" fill="none" stroke="#f0f8f2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M0 -11 l3.5 7.5 7.5 3.5 -7.5 3.5 -3.5 7.5 -3.5 -7.5 -7.5 -3.5 7.5 -3.5Z M13 -13 v8 M9 -9 h8"/>
                    </svg>
                    <span class="f10-quick-label">AI 应用实施</span>
                  </button>
                  <button class="f10-quick-item" data-chip="帮我寻找长三角制造数字化与 MES 升级岗位，按高适配优先排序">
                    <svg width="28" height="28" viewBox="-16 -16 32 32" fill="none" stroke="#f0f8f2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M-11 11 V-11 H-5 V-3 L3 -9 V-3 L11 -9 V11Z M-6 5 h2 M2 5 h2"/>
                    </svg>
                    <span class="f10-quick-label">制造数字化</span>
                  </button>
                  <button class="f10-quick-item" data-chip="筛选苏州工业工程与 PMC 数字化改善岗位，避开纯现场工时岗">
                    <svg width="28" height="28" viewBox="-16 -16 32 32" fill="none" stroke="#f0f8f2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M-12 11 V-11 M-12 11 H12 M-6 5 v-8 M1 5 v-12 M8 5 v-17"/>
                    </svg>
                    <span class="f10-quick-label">工业工程与 PMC</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="f10-stages" role="navigation" aria-label="五阶段业务流程">
              ${buildFiveStages(s, counts)}
            </div>
          </section>

          <!-- Agent Status Band (Hidden in Idle; Appears Only After Clicking 制定计划 →) -->
          ${s !== 'idle' ? `
          <section class="agent-band ${bandMap.tone}">
            <div class="agent-band-row">
              <div style="display:flex;align-items:center;gap:14px;min-width:0;">
                <span class="agent-band-title">${bandMap.title}</span>
                ${bandMap.extra || ''}
              </div>
              <div class="btn-group">${bandMap.actions}</div>
            </div>
          </section>` : ''}

          <!-- Lower Split (Content-Adaptive Height, Green Title + Dark Company + Brick-Red Salary) -->
          <section class="wb-aligned-split">
            <div class="rec-sheet">
              <div class="zone-head">
                <div class="zone-title">
                  <span>推荐岗位</span>
                  <span class="big-num">${recentRecs.length}</span>
                  <span class="muted">最新评估批次</span>
                </div>
                <button class="btn-link" data-nav="eval">查看全部 ${recentRecs.length} 岗 ›</button>
              </div>

              <div class="zone-list">
                ${recentRecs.slice(0, 5).map(job => `
                  <div class="rec-row" data-open-job="${job.id}">
                    <div style="min-width:0;flex:1;">
                      <div class="rec-name"><span class="r6-co">${esc(job.company)}</span> · <span class="r6-ti">${esc(job.title)}</span></div>
                      <div class="rec-meta">${esc(job.city)} · ${esc(job.source)} · <span class="r6-sal">${esc(job.salary)}</span></div>
                    </div>
                    <div class="score-ring-wrap">
                      ${renderScoreRing(job.score)}
                      <span class="chev">›</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="kb-open-col">
              <div class="zone-head">
                <div class="zone-title">
                  <span>岗位知识库</span>
                  ${state.kbStatus === 'error' ? `<span class="state-inline state-red" style="font-size:12px;"><span class="dot dot-red"></span>索引故障</span>` : `<span class="muted">${MOCK_JOBS.filter(j => j.inKB).length} 份本地快照</span>`}
                </div>
                <button class="btn-link" data-nav="kb">进入知识库 ›</button>
              </div>

              <div class="wb-kb-form">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#66756e" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
                <input id="ragSearchInput" value="${esc(state.ragQuery)}" placeholder="输入岗位、城市或技能，如：苏州 工业 AI" />
                <button class="btn btn-secondary btn-sm" id="wbKbSubmitBtn" style="padding:5px 12px;">搜索</button>
              </div>

              <div class="zone-list">
                <button class="wb-kb-task" data-kb-jump="search">
                  <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                    <span class="wb-kb-ico is-sage" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="7" height="16" rx="1.5"></rect><rect x="14" y="4" width="7" height="16" rx="1.5"></rect></svg>
                    </span>
                    <div style="min-width:0;">
                      <div class="wb-kb-task-title">查找相似岗位</div>
                      <div class="wb-kb-task-desc">按公司、方向或职责对照薪资与历史快照</div>
                    </div>
                  </div>
                  <span class="wb-kb-task-act" style="color:var(--green-800);">去对照 ›</span>
                </button>
                <button class="wb-kb-task" data-kb-jump="skills">
                  <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                    <span class="wb-kb-ico is-slate" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M12 20V4M20 20v-7"></path></svg>
                    </span>
                    <div style="min-width:0;">
                      <div class="wb-kb-task-title">分析岗位能力要求</div>
                      <div class="wb-kb-task-desc">汇总高频硬性要求并追溯原始 JD 依据</div>
                    </div>
                  </div>
                  <span class="wb-kb-task-act" style="color:var(--green-800);">看分析 ›</span>
                </button>
                <button class="wb-kb-task" data-kb-jump="gap">
                  <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                    <span class="wb-kb-ico is-moss" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><path d="M12 8v4l3 2"></path></svg>
                    </span>
                    <div style="min-width:0;">
                      <div class="wb-kb-task-title">分析个人能力差距</div>
                      <div class="wb-kb-task-desc">对照个人资料，梳理已具备优势与待补强项</div>
                    </div>
                  </div>
                  <span class="wb-kb-task-act" style="color:var(--green-800);">查差距 ›</span>
                </button>
              </div>
            </div>
          </section>
        `;
      }

      /* ==================== VIEW 2: EVALUATION + SETTINGS ==================== */
      function renderEvaluation() {
        const isSettings = state.evalSubTab === 'settings';
        return `
          <div class="page-header">
            <div class="btn-group">
              <h1 class="page-title">岗位评估</h1>
              <div class="sub-tabs" style="margin-left:8px;">
                <button class="sub-tab ${!isSettings ? 'active' : ''}" data-eval-subtab="list">推荐清单</button>
                <button class="sub-tab ${isSettings ? 'active' : ''}" data-eval-subtab="settings">运行与设置</button>
              </div>
            </div>
            <span class="state-inline ${state.evalEnginePaused ? 'state-amber' : 'state-green'}">
              <span class="dot ${state.evalEnginePaused ? 'dot-amber' : 'dot-green'}"></span>
              ${state.evalEnginePaused ? '岗评引擎已暂停' : '岗评引擎运行中'}
            </span>
          </div>
          ${isSettings ? renderEvalSettingsEditorial() : renderEvalList()}
        `;
      }

      function renderEvalSettingsEditorial() {
        const kbCount = state.kbStatus === 'empty' ? 0 : MOCK_JOBS.filter(j => j.inKB).length;
        const kbStateText = { empty: '未建立', building: `构建中 ${state.kbBuildProgress}%`, ready: '索引可用', error: '索引故障' }[state.kbStatus];
        return `
          <div class="settings-section-title" style="margin-top:4px;">
            <span>本地通道与执行引擎</span>
            <span class="muted">所有通道启停仅在此处显式操作，侧边栏为只读状态指示</span>
          </div>
          <section class="settings-sheet">
            <div class="settings-row">
              <div>
                <div class="settings-row-title">岗评引擎</div>
                <div class="settings-row-desc">${state.evalEnginePaused ? '当前已暂停，原待评队列安全保留' : '运行中（独立于 Agent 阶段完成状态）'}</div>
              </div>
              <button class="btn btn-secondary btn-sm" data-explicit-toggle="eval">${state.evalEnginePaused ? '启动引擎' : '暂停引擎'}</button>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-row-title">BOSS / 智联采集通道</div>
                <div class="settings-row-desc">BOSS：${state.bossConnected ? '已连接' : '待连接'} · 智联：${state.zhilianConnected ? '已连接' : '待连接'}</div>
              </div>
              <div class="btn-group">
                <button class="btn btn-secondary btn-sm" data-explicit-toggle="boss">${state.bossConnected ? '断开 BOSS' : '连接 BOSS'}</button>
                <button class="btn btn-secondary btn-sm" data-explicit-toggle="zhilian">${state.zhilianConnected ? '断开智联' : '连接智联'}</button>
              </div>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-row-title">收藏扩展连接</div>
                <div class="settings-row-desc">当前状态：${state.favConnection === 'connected' ? '已连接，支持增量归档与同步' : (state.favConnection === 'interrupted' ? '断连保护中，本地档案可读' : '待连接，本地档案可读')}</div>
              </div>
              <button class="btn-link" data-nav="fav">前往收藏管理 ›</button>
            </div>
          </section>

          <div class="settings-section-title">
            <span>评估口径与安全边界</span>
            <span class="muted">与 Agent 工作台共用同一套业务规则</span>
          </div>
          <section class="settings-sheet">
            <div class="settings-row">
              <div>
                <div class="settings-row-title">AI 岗规模硬门槛取消</div>
                <div class="settings-row-desc">已批准但尚未上线，当前仅在推荐池中作标注</div>
              </div>
              <span class="state-inline state-blue">已批准 · 待上线</span>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-row-title">5 年经验与非 AI 规模规则</div>
                <div class="settings-row-desc">尚在待决阶段，保持现行展示口径</div>
              </div>
              <span class="state-inline state-amber">待决</span>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-row-title">人工拍板与发送边界</div>
                <div class="settings-row-desc">推荐池默认 0 预选；所有沟通仅生成草稿，严禁自动发送</div>
              </div>
              <span class="state-inline state-green">强制开启</span>
            </div>
          </section>

          <div class="settings-section-title">
            <span>关联数据能力</span>
            <span class="muted">岗位知识库已独立为一级入口，避免重复配置</span>
          </div>
          <section class="settings-sheet">
            <div class="settings-row">
              <div>
                <div class="settings-row-title">岗位知识库与索引维护</div>
                <div class="settings-row-desc">当前 ${kbCount} 份历史快照 · ${kbStateText} · 含自然语言检索、相似岗对照与能力差距分析</div>
              </div>
              <button class="btn btn-secondary btn-sm" data-nav="kb">前往岗位知识库 →</button>
            </div>
          </section>
        `;
      }

      function renderEvalList() {
        const baseJobs = getJobsByEvalTime();
        const buckets = [
          { id: 'recommended', label: '推荐清单' }, { id: 'backup', label: '备选' },
          { id: 'hold', label: '暂缓' }, { id: 'reject', label: '不考虑' },
          { id: 'pending', label: '待评' }, { id: 'missing', label: '信息不足' }, { id: 'all', label: '全部' }
        ];

        const filtered = baseJobs.filter(j => {
          if (state.evalBucket !== 'all' && j.bucket !== state.evalBucket) return false;
          if (state.evalSource !== 'all' && j.source !== state.evalSource) return false;
          if (state.evalCity !== 'all' && j.city !== state.evalCity) return false;
          if (state.evalFit !== 'all' && j.fit !== state.evalFit) return false;
          if (state.evalSearch.trim()) {
            const q = state.evalSearch.trim().toLowerCase();
            if (!`${j.company} ${j.title} ${j.city} ${j.fullJd}`.toLowerCase().includes(q)) return false;
          }
          return true;
        }).sort((a, b) => state.evalSort === 'fit' ? (b.score || 0) - (a.score || 0) : b.evalDate.localeCompare(a.evalDate));

        const totalPages = Math.max(1, Math.ceil(filtered.length / state.evalPageSize));
        if (state.evalPage > totalPages) state.evalPage = totalPages;
        const startIdx = (state.evalPage - 1) * state.evalPageSize;
        const pageItems = filtered.slice(startIdx, startIdx + state.evalPageSize);
        const counts = getDecisionCounts();

        return `
          <section class="surface-card">
            <div class="bucket-bar">
              <div class="btn-group">
                ${buckets.map(b => {
                  const cnt = b.id === 'all' ? baseJobs.length : baseJobs.filter(j => j.bucket === b.id).length;
                  return `<button class="bucket-pill ${state.evalBucket === b.id ? 'active' : ''}" data-bucket="${b.id}">${b.label} ${cnt}</button>`;
                }).join('')}
              </div>
              <div class="segmented">
                <button class="seg-btn ${state.evalViewMode === 'list' ? 'active' : ''}" data-eval-mode="list">列表</button>
                <button class="seg-btn ${state.evalViewMode === 'card' ? 'active' : ''}" data-eval-mode="card">卡片</button>
                <button class="seg-btn ${state.evalViewMode === 'fulljd' ? 'active' : ''}" data-eval-mode="fulljd">岗位全文</button>
              </div>
            </div>

            <div class="filter-grid-compact">
              <select class="select" id="evalTimeSelect" aria-label="评估时间">
                <option value="recent" ${state.evalTime === 'recent' ? 'selected' : ''}>最近有效周期 (10)</option>
                <option value="all" ${state.evalTime === 'all' ? 'selected' : ''}>全部历史周期 (14)</option>
              </select>
              <select class="select" id="evalSourceSelect" aria-label="来源">
                <option value="all" ${state.evalSource === 'all' ? 'selected' : ''}>全部来源</option>
                <option value="BOSS" ${state.evalSource === 'BOSS' ? 'selected' : ''}>BOSS</option>
                <option value="智联" ${state.evalSource === '智联' ? 'selected' : ''}>智联</option>
              </select>
              <select class="select" id="evalCitySelect" aria-label="城市">
                <option value="all" ${state.evalCity === 'all' ? 'selected' : ''}>全部城市</option>
                <option value="苏州" ${state.evalCity === '苏州' ? 'selected' : ''}>苏州</option>
                <option value="杭州" ${state.evalCity === '杭州' ? 'selected' : ''}>杭州</option>
                <option value="上海" ${state.evalCity === '上海' ? 'selected' : ''}>上海</option>
                <option value="深圳" ${state.evalCity === '深圳' ? 'selected' : ''}>深圳</option>
              </select>
              <select class="select" id="evalFitSelect" aria-label="个人适配">
                <option value="all" ${state.evalFit === 'all' ? 'selected' : ''}>全部适配</option>
                <option value="高适配" ${state.evalFit === '高适配' ? 'selected' : ''}>高适配</option>
                <option value="中适配" ${state.evalFit === '中适配' ? 'selected' : ''}>中适配</option>
                <option value="低适配" ${state.evalFit === '低适配' ? 'selected' : ''}>低适配</option>
              </select>
              <input class="input" id="evalSearchInput" value="${esc(state.evalSearch)}" placeholder="搜索岗位名称或公司…" aria-label="搜索岗位或公司" />
              <select class="select" id="evalSortSelect" aria-label="排序">
                <option value="fit" ${state.evalSort === 'fit' ? 'selected' : ''}>适配优先</option>
                <option value="date" ${state.evalSort === 'date' ? 'selected' : ''}>时间优先</option>
              </select>
            </div>

            <div class="decision-bar">
              <div style="font-size:13px;color:var(--text-secondary);">
                <strong>${filtered.length} 岗</strong> · ${state.evalTime === 'recent' ? '2026-12-07 至 12-13' : '2026-11-18 至 12-13（含历史）'}
              </div>
              <div class="btn-group">
                <span style="font-size:13px;font-weight:600;color:#293732;">拟沟通 ${counts.advance} / 跳过 ${counts.skip}（默认 0 预选）</span>
                <button class="btn btn-secondary btn-sm" id="openSelectedRosterBtn" ${counts.advance === 0 ? 'disabled' : ''}>查看已选岗位 (${counts.advance})</button>
                <button class="btn-link" id="resetDecisionsBtn">清空选择</button>
                <button class="btn btn-gate btn-sm" id="confirmAdvanceBtn" ${counts.advance === 0 ? 'disabled' : ''}>将 ${counts.advance} 个岗位加入沟通助手</button>
              </div>
            </div>

            ${pageItems.length === 0 ? `
              <div class="empty-box">
                <div style="font-weight:700;color:var(--text-primary);margin-bottom:8px;">当前筛选无记录</div>
                <button class="btn btn-secondary btn-sm" id="clearEvalFiltersBtn">清空筛选</button>
              </div>
            ` : renderEvalItems(pageItems)}

            <div class="pagination-bar">
              <span>第 ${filtered.length === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + state.evalPageSize, filtered.length)} / 共 ${filtered.length} 岗</span>
              <div class="btn-group">
                <select class="select" id="evalPageSizeSelect" style="width:auto;padding:5px 8px;">
                  <option value="5" ${state.evalPageSize === 5 ? 'selected' : ''}>每页 5 岗</option>
                  <option value="10" ${state.evalPageSize === 10 ? 'selected' : ''}>每页 10 岗</option>
                </select>
                <button class="btn btn-secondary btn-sm" id="evalPrevBtn" ${state.evalPage <= 1 ? 'disabled' : ''}>上一页</button>
                <span>${state.evalPage} / ${totalPages}</span>
                <button class="btn btn-secondary btn-sm" id="evalNextBtn" ${state.evalPage >= totalPages ? 'disabled' : ''}>下一页</button>
              </div>
            </div>
          </section>
        `;
      }

      function renderEvalItems(items) {
        if (state.evalViewMode === 'card') {
          return `<div class="cards-grid">${items.map(j => {
            const d = state.decisions[j.id];
            return `
              <div class="job-card-item">
                <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                  <div style="min-width:0;">
                    <div class="rec-name" style="cursor:pointer;" data-open-job="${j.id}"><span class="r6-co">${esc(j.company)}</span> · <span class="r6-ti">${esc(j.title)}</span></div>
                    <div class="rec-meta">${esc(j.city)} · ${esc(j.source)} · <span class="r6-sal">${esc(j.salary)}</span> · ${window.innerWidth <= 768 ? `<span class="jp-nowrap-date">${esc(j.evalDate)}</span>` : esc(j.evalDate)}</div>
                  </div>
                  ${(j.score!==null&&j.score!==undefined&&j.score!=='') ? renderScoreRing(j.score) : `<span class="muted">${esc(j.fit)}</span>`}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--border-subtle);">
                  <div class="decision-pills">
                    <button class="dec-btn ${d === 'advance' ? 'is-advance' : ''}" data-decide="${j.id}:advance">拟沟通</button>
                    <button class="dec-btn ${d === 'skip' ? 'is-skip' : ''}" data-decide="${j.id}:skip">跳过</button>
                  </div>
                  <button class="btn-link" data-open-job="${j.id}">评估详情 ›</button>
                </div>
              </div>`;
          }).join('')}</div>`;
        }

        if (state.evalViewMode === 'fulljd') {
          return `<div style="padding:16px 18px;display:flex;flex-direction:column;gap:14px;">${items.map(j => {
            const d = state.decisions[j.id];
            return `
              <div class="job-card-item">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                  <div>
                    <span class="rec-name" style="cursor:pointer;" data-open-job="${j.id}"><span class="r6-co">${esc(j.company)}</span> · <span class="r6-ti">${esc(j.title)}</span></span>
                    <span class="rec-meta" style="margin-left:8px;">${esc(j.city)} · ${esc(j.source)} · <span class="r6-sal">${esc(j.salary)}</span> · ${esc(j.evalVersion)}</span>
                  </div>
                  <div class="decision-pills">
                    <button class="dec-btn ${d === 'advance' ? 'is-advance' : ''}" data-decide="${j.id}:advance">拟沟通</button>
                    <button class="dec-btn ${d === 'skip' ? 'is-skip' : ''}" data-decide="${j.id}:skip">跳过</button>
                  </div>
                </div>
                <div class="jd-text" style="padding:12px;background:#f8faf9;border-radius:8px;">${esc(j.fullJd)}</div>
              </div>`;
          }).join('')}</div>`;
        }

        return `<div>${items.map(j => {
          const d = state.decisions[j.id];
          return `
            <div class="job-row">
              <div style="min-width:0;">
                <div class="rec-name" style="cursor:pointer;font-size:15px;" data-open-job="${j.id}"><span class="r6-ti">${esc(j.title)}</span></div>
                <div class="rec-meta"><span class="r6-co" style="font-weight:600;">${esc(j.company)}</span> · ${esc(j.city)} · ${esc(j.source)} · ${window.innerWidth <= 768 ? `<span class="jp-nowrap-date">${esc(j.evalDate)}</span>` : esc(j.evalDate)}</div>
              </div>
              <div class="job-salary-col">${esc(j.salary)}</div>
              <div style="display:flex;justify-content:center;">${(j.score!==null&&j.score!==undefined&&j.score!=='') ? renderScoreRing(j.score) : `<span class="muted">${esc(j.fit)}</span>`}</div>
              <button class="btn-link" data-open-job="${j.id}" style="justify-self:center;">评估详情 ›</button>
              <div class="decision-pills">
                <button class="dec-btn ${d === 'advance' ? 'is-advance' : ''}" data-decide="${j.id}:advance">拟沟通</button>
                <button class="dec-btn ${d === 'skip' ? 'is-skip' : ''}" data-decide="${j.id}:skip">跳过</button>
              </div>
            </div>`;
        }).join('')}</div>`;
      }

      /* ==================== VIEW 3: FAVORITES (V1.6 BATCH CUTOFF MECHANISM) ==================== */
      function getCutoffItem() {
        if (state.favCutoffScenario === 'first_time' || state.favCutoffScenario === 'missing' || !state.favCutoffId) return null;
        return MOCK_FAVORITES.find(f => f.id === state.favCutoffId) || null;
      }

      function computeNextCutoffCandidate() {
        const cutoff = getCutoffItem();
        if (!cutoff) return null;
        const cutIdx = MOCK_FAVORITES.findIndex(f => f.id === cutoff.id);
        if (cutIdx <= 0) return null;
        // Walk upward from just above the cutoff line through contiguous genuinely communicated items ONLY
        // (skipped / pending / uncommunicated NEVER advance the contiguous communicated boundary!)
        let candidate = null;
        for (let i = cutIdx - 1; i >= 0; i--) {
          if (MOCK_FAVORITES[i].commStatus === 'communicated') {
            candidate = MOCK_FAVORITES[i];
          } else {
            break;
          }
        }
        return candidate;
      }

      function getFilteredFavorites() {
        return MOCK_FAVORITES.filter(f => {
          if (state.favShowOutOfRangeOnly && !(f.outOfRangePending && f.commStatus !== 'communicated')) return false;
          if (state.favExportFilter === 'unexported' && f.exported) return false;
          if (state.favExportFilter === 'exported' && !f.exported) return false;
          if (state.favSyncFilter === 'synced' && !f.excluded) return false;
          if (state.favSyncFilter === 'unsynced' && f.excluded) return false;
          if (state.favSearch.trim()) {
            const q = state.favSearch.trim().toLowerCase();
            if (!`${f.company} ${f.title} ${f.city}`.toLowerCase().includes(q)) return false;
          }
          return true;
        });
      }

      function renderFavorites() {
        const unexportedCount = MOCK_FAVORITES.filter(f => !f.exported).length;
        const excludedCount = MOCK_FAVORITES.filter(f => f.excluded).length;
        const unsyncedCount = MOCK_FAVORITES.filter(f => !f.excluded).length;
        const outOfRangeCount = MOCK_FAVORITES.filter(f => f.outOfRangePending && f.commStatus !== 'communicated').length;
        const isConnected = state.favConnection === 'connected';
        const isInterrupted = state.favConnection === 'interrupted';

        const cutoffItem = getCutoffItem();
        const nextCandidate = !state.favNextCandidateDismissed ? computeNextCutoffCandidate() : null;

        const filteredFavs = getFilteredFavorites();
        const visibleIds = filteredFavs.map(f => f.id);
        const selectedVisibleIds = visibleIds.filter(id => state.favSelected[id]);
        const selectedCount = selectedVisibleIds.length;
        const allVisibleSelected = visibleIds.length > 0 && selectedCount === visibleIds.length;
        const isFiltered = !!(state.favSearch.trim() || state.favExportFilter !== 'all' || state.favSyncFilter !== 'all' || state.favShowOutOfRangeOnly);

        return `
          <div class="page-header" style="margin-bottom:14px;">
            <h1 class="page-title">收藏管理</h1>
            <div class="btn-group">
              <span class="state-inline ${isConnected ? 'state-green' : (isInterrupted ? 'state-red' : 'state-amber')}">
                <span class="dot ${isConnected ? 'dot-green' : (isInterrupted ? 'dot-red' : 'dot-amber')}"></span>
                ${isConnected ? '扩展已连接' : (isInterrupted ? '采集中断连（已保护断点）' : '扩展未连接')}
              </span>
              ${!isConnected ? `<button class="btn btn-secondary btn-sm" data-fav-conn="connected">${isInterrupted ? '任务恢复' : '检查连接'}</button>` : ''}
              <div class="b16-more-wrap">
                <button class="btn btn-secondary btn-sm" id="toggleFavMoreBtn">更多操作 ▾</button>
                ${state.favMoreMenuOpen ? `
                  <div class="b16-more-menu">
                    <button class="b16-more-item" id="favMoreFullDiffBtn">全量对比补漏</button>
                    <button class="b16-more-item" id="favMoreFullRecheckBtn">全量重核收藏</button>
                    <button class="b16-more-item" id="openMoreExportsBtn">合并 / 本轮导出选项</button>
                    <div style="height:1px;background:#e6ede8;margin:4px 0;"></div>
                    <button class="b16-more-item" id="openFavToolsDrawerBtn">维护、诊断与历史导入</button>
                  </div>
                ` : ''}
              </div>
            </div>
          </div>

          <!-- B16 Approved Top 3-Zone Card (~1/2 Collect | ~1/4 Export | ~1/4 Exclude) -->
          <section class="b16-top-card">
            <div class="b16-grid">
              <div class="b16-zone b16-zone-left">
                <div class="b16-zone-title">
                  <span>上一批最后沟通的岗位</span>
                  ${outOfRangeCount > 0 ? `
                    <button class="btn-link" id="toggleOutOfRangeBtn" style="font-size:12.5px;">
                      ${state.favShowOutOfRangeOnly ? '返回全部档案' : `范围外待补 (${outOfRangeCount})`}
                    </button>
                  ` : ''}
                </div>
                <div class="b16-cutoff-line">
                  ${state.favCutoffScenario === 'missing' ? `
                    <span style="color:var(--red-text);font-weight:700;">原截止岗位不在原位（已阻止静默全量）</span>
                  ` : state.favCutoffScenario === 'first_time' ? `
                    <span style="color:var(--amber-text);font-weight:700;">尚未设置上次沟通岗位（首次请先指定）</span>
                  ` : `
                    <span class="r6-co">${esc(cutoffItem.company)}</span> · <span class="r6-ti">${esc(cutoffItem.title)}</span>
                  `}
                </div>
                <div class="b16-left-actions">
                  <button class="btn btn-secondary" id="openCalibrateCutoffBtn">更新沟通进度</button>
                  <button class="btn btn-primary" data-fav-act="collect" ${!isConnected ? 'disabled' : ''}>
                    ${state.favRunning ? '正在采集新增 JD…' : '采集新增未沟通 JD'}
                  </button>
                </div>
                ${state.favRunning ? `
                  <div style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;color:#46544d;">
                    <span>采集中，可随时保存已采结果</span>
                    <button class="btn btn-secondary btn-sm" id="favFinishSaveBtn">结束保存</button>
                  </div>
                ` : ''}
              </div>

              <div class="b16-zone b16-zone-mid">
                <div class="b16-zone-title"><span>待导出材料</span></div>
                <div class="b16-metric-row">
                  <span class="b16-big-num" style="color:${unexportedCount > 0 ? 'var(--job-title-green)' : '#6b7a70'};">${unexportedCount}</span>
                  <span class="b16-metric-unit">份 JD 尚未导出</span>
                </div>
                <button class="btn btn-secondary b16-zone-btn" data-fav-act="export-new" ${unexportedCount === 0 ? 'disabled' : ''}>导出全部未导出 JD</button>
              </div>

              <div class="b16-zone b16-zone-right">
                <div class="b16-zone-title"><span>排除清单</span></div>
                <div class="b16-metric-row">
                  <span class="b16-big-num" style="color:#17211c;">${excludedCount}</span>
                  <span class="b16-metric-unit">个岗位已同步</span>
                </div>
                <button class="btn btn-secondary b16-zone-btn" data-fav-act="sync-exclude" ${!isConnected ? 'disabled' : ''}>同步收藏岗位至排除清单</button>
              </div>
            </div>

            ${nextCandidate ? `
              <div class="fav-wf-candidate-foot" style="margin-top:14px;">
                <div>
                  <strong>真实沟通后可推进上次沟通位置：</strong>
                  <span class="r6-co">${esc(nextCandidate.company)}</span> · <span class="r6-ti">${esc(nextCandidate.title)}</span>
                </div>
                <div class="btn-group">
                  <button class="btn btn-gate btn-sm" data-confirm-next-cutoff="${nextCandidate.id}">保存为上次沟通位置</button>
                  <button class="btn-link" id="dismissNextCandidateBtn" style="font-size:12px;">稍后</button>
                </div>
              </div>
            ` : ''}
          </section>

          <!-- B9 Approved Lower Half (Updated R6 Wording) -->
          <section class="b9-card">
            <div class="b9-toolbar">
              <div class="b9-tabs">
                <button class="b9-tab ${state.favTab === 'archives' ? 'active' : ''}" data-fav-tab="archives">JD 档案 ${MOCK_FAVORITES.length}</button>
                <button class="b9-tab ${state.favTab === 'exclusions' ? 'active' : ''}" data-fav-tab="exclusions">排除清单 ${excludedCount}</button>
                <button class="b9-tab ${state.favTab === 'scans' ? 'active' : ''}" data-fav-tab="scans">采集历史</button>
                <button class="b9-tab ${state.favTab === 'exports' ? 'active' : ''}" data-fav-tab="exports">导出批次 ${state.favExportBatches.length}</button>
              </div>
              ${state.favTab === 'archives' ? `
                <div class="b9-filters">
                  <div class="b9-search-wrap">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
                    <input class="b9-search-input" id="favSearchInput" value="${esc(state.favSearch)}" placeholder="搜索公司或岗位名" />
                  </div>
                  <select class="b9-select" id="favExportFilterSelect" aria-label="按导出状态筛选">
                    <option value="all" ${state.favExportFilter === 'all' ? 'selected' : ''}>全部导出状态</option>
                    <option value="unexported" ${state.favExportFilter === 'unexported' ? 'selected' : ''}>未导出 (${unexportedCount})</option>
                    <option value="exported" ${state.favExportFilter === 'exported' ? 'selected' : ''}>已导出</option>
                  </select>
                  <select class="b9-select" id="favSyncFilterSelect" aria-label="按排除清单状态筛选">
                    <option value="all" ${state.favSyncFilter === 'all' ? 'selected' : ''}>全部排除状态</option>
                    <option value="unsynced" ${state.favSyncFilter === 'unsynced' ? 'selected' : ''}>未加入 (${unsyncedCount})</option>
                    <option value="synced" ${state.favSyncFilter === 'synced' ? 'selected' : ''}>已加入</option>
                  </select>
                </div>
              ` : ''}
            </div>

            ${state.favTab === 'archives' && state.favLastPartialFail ? `
              <div class="b9-partial-alert">
                <span>⚠ 上次${state.favLastPartialFail.act === 'export' ? '批量导出' : '批量同步'}部分失败：成功 ${state.favLastPartialFail.successCount} 项，失败 ${state.favLastPartialFail.failedIds.length} 项（已保留原状态）</span>
                <div class="btn-group">
                  <button class="btn btn-primary btn-sm" id="b9RetryFailBtn" style="padding:4px 12px;">重试失败项</button>
                  <button class="btn-link" id="b9DismissFailBtn" style="font-size:12px;">忽略</button>
                </div>
              </div>
            ` : ''}

            ${state.favTab === 'archives' ? `
              <div class="b9-batch-bar ${selectedCount ? '' : 'is-empty'}">
                <div class="b9-batch-left">
                  <span class="b9-batch-count" id="b9BatchCount" aria-live="polite">已选中 ${selectedCount} 个岗位</span>
                  ${isFiltered ? `<span class="b9-batch-scope">当前筛选结果共 ${filteredFavs.length} 条</span>` : ''}
                  <button class="b9-batch-cancel" id="b9CancelSelBtn" ${selectedCount ? '' : 'disabled'}> 取消选择</button>
                </div>
                <div class="b9-batch-actions">
                  <button class="b9-btn-export" id="b9ExportSelBtn" ${selectedCount ? '' : 'disabled'}> 导出选中 JD</button>
                  <button class="b9-btn-sync" id="b9SyncSelBtn" ${selectedCount ? '' : 'disabled'}> 同步至排除清单</button>
                </div>
              </div>
            ` : ''}

            ${state.favTab === 'archives' ? `
              <div class="table-wrap">
                <table class="b9-table">
                  <thead>
                    <tr>
                      <th><input type="checkbox" class="b9-check" id="b9SelectAllCheck" ${allVisibleSelected ? 'checked' : ''} aria-label="全选当前过滤结果" /></th>
                      <th style="width:45%;">公司 + 岗位名</th>
                      <th style="width:24%;">城市 / 归档时间</th>
                      <th class="b9-c" style="width:10%;">导出状态</th>
                      <th class="b9-c" style="width:10%;">排除清单</th>
                      <th class="b9-c" style="width:11%;">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredFavs.length === 0 ? `<tr><td colspan="6" class="empty-box">当前筛选条件下无匹配 JD 档案</td></tr>` : filteredFavs.map(f => {
                      const isCutoff = cutoffItem && f.id === cutoffItem.id;
                      const isSel = !!state.favSelected[f.id];
                      const showHistUncomm = f.outOfRangePending && f.commStatus === 'uncommunicated';
                      const dividerRow = isCutoff ? `
                        <tr class="b9-cutoff-row">
                          <td colspan="6">
                            <div class="b9-cutoff-inner">
                              <span class="b9-cutoff-badge">▲ 上次沟通位置</span>
                              <span class="b9-cutoff-desc">上方为新增未沟通范围 · 下方含上一批最后沟通岗位：${esc(f.company)} · ${esc(f.title)}</span>
                            </div>
                          </td>
                        </tr>` : '';
                      return dividerRow + `
                        <tr data-b9-row="${f.id}" class="${isSel ? 'is-selected' : ''}">
                          <td><input type="checkbox" class="b9-check" data-b9-pick="${f.id}" ${isSel ? 'checked' : ''} aria-label="选择 ${esc(f.company)}" /></td>
                          <td>
                            <div class="b9-job-cell">
                              <div class="b9-job-text"><span class="r6-co">${esc(f.company)}</span> · <span class="r6-ti">${esc(f.title)}</span></div>
                              
                            </div>
                          </td>
                          <td class="b9-meta">${esc(f.city)} · ${esc(f.jdLen)} · ${esc(f.archivedAt)}</td>
                          <td class="b9-c"><span class="${f.exported ? 'b9-st-exp' : 'b9-st-unexp'}">${f.exported ? '已导出' : '未导出'}</span></td>
                          <td class="b9-c"><span class="${f.excluded ? 'b9-st-synced' : 'b9-st-unsynced'}">${f.excluded ? '已加入' : '未加入'}</span></td>
                          <td class="b9-c"><button class="b9-view-btn" data-fav-view="${f.id}">查看 JD ›</button></td>
                        </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            ` : state.favTab === 'exclusions' ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>排除键（公司 + 岗位）</th><th>平台稳定标识</th><th>同步目标</th></tr></thead>
                  <tbody>
                    ${MOCK_FAVORITES.filter(f => f.excluded).map(f => `
                      <tr>
                        <td><span class="r6-co">${esc(f.company)}</span> · <span class="r6-ti">${esc(f.title)}</span></td>
                        <td class="muted">${esc(f.stableId)}</td>
                        <td class="muted">BOSS / 智联双岗探去重</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : state.favTab === 'scans' ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>采集时间</th><th>模式</th><th>截止位置与结果</th></tr></thead>
                  <tbody>
                    <tr><td class="muted">2026-12-13 19:20</td><td>增量未沟通</td><td>截止至「星辰智能装备」前，新增 2 份 JD</td></tr>
                    <tr><td class="muted">2026-12-11 11:10</td><td>全量对比</td><td>核对 8 份归档，保留 1 条待补记录</td></tr>
                  </tbody>
                </table>
              </div>
            ` : `
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>批次编号</th><th>时间</th><th class="num-right">份数</th><th>包含范围</th><th class="act-center">操作</th></tr></thead>
                  <tbody>
                    ${state.favExportBatches.map(b => `
                      <tr>
                        <td><strong>${esc(b.id)}</strong></td>
                        <td class="muted">${esc(b.time)}</td>
                        <td class="num-right">${b.count} 份</td>
                        <td class="muted">${esc(b.scope)}</td>
                        <td class="act-center"><button class="btn-link" data-fav-act="export-merge" data-export-batch="${esc(b.id)}">合并导出 ›</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </section>
        `;
      }

      function openCutoffCalibrateDrawer() {
        const q = state.favCalibSearch.trim().toLowerCase();
        const list = MOCK_FAVORITES.filter(f => !q || `${f.company} ${f.title} ${f.city} ${f.stableId}`.toLowerCase().includes(q));
        const commLabels = { communicated: '已沟通', uncommunicated: '未沟通', pending: '待定', skipped: '跳过' };
        const selIdx = MOCK_FAVORITES.findIndex(f => f.id === state.favCalibDraftId);
        const prevItem = selIdx > 0 ? MOCK_FAVORITES[selIdx - 1] : null;
        const currItem = selIdx >= 0 ? MOCK_FAVORITES[selIdx] : null;
        const nextItem = selIdx >= 0 && selIdx < MOCK_FAVORITES.length - 1 ? MOCK_FAVORITES[selIdx + 1] : null;

        openDrawer(
          '更新沟通进度',
          '请选择上一批最后实际沟通的岗位。按 BOSS 大号收藏顺序显示，同名岗位可通过城市与岗位标识区分。',
          `
            <div style="display:flex;flex-direction:column;gap:14px;">
              <input class="input" id="calibSearchInput" value="${esc(state.favCalibSearch)}" placeholder="搜索公司、岗位名或稳定标识（如 BS-88205）" />
              ${currItem ? `
                <div class="kb-clue-block" style="font-size:12.5px;">
                  <div style="font-weight:700;color:var(--text-primary);margin-bottom:4px;">已选沟通岗位及相邻岗位</div>
                  <div>上一条（将纳入本批检查）：${prevItem ? `${esc(prevItem.company)} · ${esc(prevItem.title)}（${prevItem.stableId}）` : '已是最顶部'}</div>
                  <div style="color:var(--green-900);font-weight:700;margin:2px 0;">▶ 最后沟通岗位（本次不采集）：${esc(currItem.company)} · ${esc(currItem.title)}（${currItem.stableId} · ${currItem.city}）</div>
                  <div>下一条（上批及更早）：${nextItem ? `${esc(nextItem.company)} · ${esc(nextItem.title)}（${nextItem.stableId}）` : '已是最底部'}</div>
                </div>
              ` : ''}
              <div style="max-height:360px;overflow-y:auto;border-top:1px solid var(--border-subtle);">
                ${list.map(f => `
                  <button class="calib-row ${state.favCalibDraftId === f.id ? 'is-selected' : ''}" data-calib-pick="${f.id}">
                    <div style="min-width:0;">
                      <div style="font-size:13.5px;font-weight:600;color:var(--text-primary);">${esc(f.company)} · ${esc(f.title)}</div>
                      <div class="muted" style="font-size:12px;">#${f.listOrder} · ${f.stableId} · ${f.city} · 归档 ${f.archivedAt}</div>
                    </div>
                    <span class="state-inline ${f.commStatus === 'communicated' ? 'state-green' : 'state-muted'}" style="font-size:12px;flex-shrink:0;">${commLabels[f.commStatus]}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `,
          `<button class="btn btn-secondary btn-sm" id="drawerCloseInline">取消</button>
           <button class="btn btn-primary btn-sm" id="saveCalibratedCutoffBtn" ${!state.favCalibDraftId ? 'disabled' : ''}>保存沟通进度</button>`
        );
      }

      /* ==================== VIEW 5: EXPLORE (S6 APPROVED DUAL SCOUTS) ==================== */
      function renderExplore() {
        const isBoss = state.exploreTab === 'boss';
        const bossSt = state.bossEngineStatus;
        const zlSt = state.zhilianEngineStatus;

        const bossStMap = {
          unknown: { text: '未连接 · 待检查', cls: 'state-muted', dot: 'dot-gray' },
          ready: { text: '已绑定小号 · 待命', cls: 'state-green', dot: 'dot-green' },
          running: { text: '寻岗运行中', cls: 'state-green', dot: 'dot-green' },
          paused: { text: '已暂停（断点已存）', cls: 'state-amber', dot: 'dot-amber' },
          stopped: { text: '已结束本轮', cls: 'state-muted', dot: 'dot-gray' },
          error: { text: '异常暂停（断点已存）', cls: 'state-red', dot: 'dot-red' }
        }[bossSt] || { text: '未连接 · 待检查', cls: 'state-muted', dot: 'dot-gray' };

        const zlStMap = {
          unknown: { text: '未连接 · 待检查', cls: 'state-muted', dot: 'dot-gray' },
          ready: { text: '已绑定搜索页 · 待命', cls: 'state-green', dot: 'dot-green' },
          running: { text: '寻岗运行中', cls: 'state-green', dot: 'dot-green' },
          paused: { text: '已暂停（进度已存）', cls: 'state-amber', dot: 'dot-amber' },
          stopped: { text: '已结束本轮', cls: 'state-muted', dot: 'dot-gray' },
          pending_web: { text: '待确认网页动作', cls: 'state-amber', dot: 'dot-amber' },
          error: { text: '通道异常', cls: 'state-red', dot: 'dot-red' }
        }[zlSt] || { text: '未连接 · 待检查', cls: 'state-muted', dot: 'dot-gray' };

        const bossFeed = MOCK_EXPLORE_FEED.filter(x => x.source === 'BOSS');
        const zlFeed = MOCK_EXPLORE_FEED.filter(x => x.source === '智联');
        const curSt = isBoss ? bossStMap : zlStMap;

        const scaleOpts = [
          '不限（AI 岗门槛取消待上线 · 模拟）',
          '100人以上（模拟候选）',
          '500人以上（现行参考）'
        ];
        const expOpts = [
          '不限（5年经验口径待决 · 模拟）',
          '3-5年（模拟候选）',
          '5年以上（待主控确认）'
        ];

        const gearSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;

        const bossScopeLocked = isBossScopeLocked();
        const bossLockStateText = bossSt === 'running' ? '进行中' : (bossSt === 'paused' ? '已暂停' : '异常暂停');
        const bossPrimaryLbl = bossSt === 'running' ? '暂停寻岗' : ((bossSt === 'paused' || bossSt === 'error') ? '继续寻岗' : (bossSt === 'stopped' ? '开始新一轮' : '开始寻岗'));
        const bossPrimaryAct = bossSt === 'running' ? 'pause' : ((bossSt === 'paused' || bossSt === 'error') ? 'resume' : (bossSt === 'stopped' ? 'new-round' : 'start'));
        const bossShowEnd = bossScopeLocked;

        const zlScopeLocked = isZlScopeLocked();
        const zlLockStateText = zlSt === 'running' ? '进行中' : (zlSt === 'paused' ? '已暂停' : (zlSt === 'pending_web' ? '待网页确认' : '异常暂停'));
        const zlPrimaryLbl = zlSt === 'running' ? '暂停寻岗' : ((zlSt === 'paused' || zlSt === 'pending_web' || zlSt === 'error') ? '继续寻岗' : (zlSt === 'stopped' ? '开始新一轮' : '开始寻岗'));
        const zlPrimaryAct = zlSt === 'running' ? 'pause' : ((zlSt === 'paused' || zlSt === 'pending_web' || zlSt === 'error') ? 'resume' : (zlSt === 'stopped' ? 'new-round' : 'start'));
        const zlShowEnd = zlScopeLocked;

        return `
          <div class="page-header" style="margin-bottom:8px;">
            <div class="btn-group">
              <h1 class="page-title">岗位探索</h1>
              <div class="sub-tabs" style="margin-left:8px;">
                <button class="sub-tab ${isBoss ? 'active' : ''}" data-exp-tab="boss">BOSS 岗探（小号）</button>
                <button class="sub-tab ${!isBoss ? 'active' : ''}" data-exp-tab="zhaopin">智联岗探</button>
              </div>
            </div>
            <div class="btn-group">
              <span class="state-inline ${curSt.cls}">
                <span class="dot ${curSt.dot}"></span>${curSt.text}
              </span>
              <span class="k13-head-div"></span>
              <button class="scout-conn-link" id="${isBoss ? 'openBossPairDrawerBtn' : 'openZlPairDrawerBtn'}">${gearSvg}<span>连接设置 ›</span></button>
            </div>
          </div>

          ${isBoss ? `
            <!-- S6 Upper 2-Column Split -->
            <div class="scout-top-split">
              <section class="scout-card">
                <div class="scout-card-head">
                  <div class="scout-card-title">搜索范围</div>
                  <button class="btn-link" data-action="go-fav-exclusions" style="font-size:12.5px;">排除清单 ›</button>
                </div>
                <div class="scout-scope-grid-s6">
                  <div class="filter-field scout-full-row">
                    <label>城市范围</label>
                    <input class="input" id="bossCitiesInput" value="${esc(state.bossCities)}" ${bossScopeLocked ? 'disabled' : ''} />
                  </div>
                  <div class="filter-field scout-full-row">
                    <label>岗位关键词</label>
                    <input class="input" id="bossKwInput" value="${esc(state.bossKeywords)}" ${bossScopeLocked ? 'disabled' : ''} />
                  </div>
                  <div class="filter-field">
                    <label for="bossScaleSelect">公司规模</label>
                    <select class="select" id="bossScaleSelect" ${bossScopeLocked ? 'disabled' : ''}>
                      ${scaleOpts.map(o => `<option value="${esc(o)}" ${state.bossScale === o ? 'selected' : ''}>${esc(o.split('（')[0])}</option>`).join('')}
                    </select>
                  </div>
                  <div class="filter-field">
                    <label for="bossExpSelect">经验要求</label>
                    <select class="select" id="bossExpSelect" ${bossScopeLocked ? 'disabled' : ''}>
                      ${expOpts.map(o => `<option value="${esc(o)}" ${state.bossExp === o ? 'selected' : ''}>${esc(o.split('（')[0])}</option>`).join('')}
                    </select>
                  </div>
                </div>
                ${bossScopeLocked ? `
                  <div class="scout-scope-locked-bar">本轮${bossLockStateText} · 结束本轮后可修改范围</div>
                ` : `
                  
                `}
              </section>

              <section class="scout-card is-mint">
                <div class="scout-card-head" style="margin-bottom:4px;">
                  <div>
                    <div class="scout-card-title">本轮寻岗</div>
                    <div class="muted" style="margin-top:2px;">
                      ${bossSt === 'unknown'
                        ? '尚未连接扩展 · 请先通过右上角「连接设置」完成配对与绑定'
                        : (bossSt === 'error' ? '异常暂停于 2/6 组合 · 断点已保存' : '已覆盖 2/6 组合')}
                    </div>
                  </div>
                  <div class="btn-group">
                    ${bossShowEnd ? `<button class="btn btn-secondary btn-sm" data-boss-act="seal">结束本轮</button>` : ''}
                    <button class="btn btn-primary btn-sm" data-boss-act="${bossPrimaryAct}" ${!state.bossBoundTab ? 'disabled' : ''}>${bossPrimaryLbl}</button>
                  </div>
                </div>

                ${bossSt === 'error' ? `
                  <div class="agent-band tone-red" style="margin:8px 0 4px;padding:8px 12px;">
                    <div class="agent-band-row">
                      <span class="agent-band-title" style="font-size:13px;">遇到异常已保护断点 · 核对页面后可继续寻岗</span>
                    </div>
                  </div>
                ` : ''}

                <div class="scout-kpi-row-s6">
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">完整资料</div><div class="scout-kpi-val" style="color:var(--job-title-green);">${bossSt === 'unknown' ? '0' : '12'}</div></div>
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">待补 / 跳过</div><div class="scout-kpi-val" style="color:var(--kpi-warm);">${bossSt === 'unknown' ? '0 / 0' : '3 / 5'}</div></div>
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">异常</div><div class="scout-kpi-val" style="color:var(--kpi-red);">${bossSt === 'unknown' ? '0' : (bossSt === 'error' ? '1' : '0')}</div></div>
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">已加入岗评</div><div class="scout-kpi-val" style="color:var(--kpi-blue);">${bossSt === 'unknown' ? '0' : '10'}</div></div>
                </div>

                ${bossSt !== 'unknown' ? `
                  <div class="scout-cov-bar">
                    <div class="scout-cov-pills">
                      <span style="font-weight:650;color:var(--text-primary);">搜索进度：</span>
                      <span class="scout-cov-item is-done">苏州 · 制造数字化</span>
                      <span class="scout-cov-item is-now">苏州 · 工业 AI</span>
                      <span class="scout-cov-item">杭州 · FDE</span>
                    </div>
                    <button class="btn-link" data-boss-act="view-progress" style="font-size:12.5px;">查看搜索进度 ›</button>
                  </div>
                ` : `
                  <div class="scout-cov-bar">
                    <span class="muted">等待扩展连接</span>
                    <button class="btn-link" data-boss-act="check" style="font-size:12.5px;">检查连接 ›</button>
                  </div>
                `}
              </section>
            </div>

            <!-- Lower Full-Width Running Details -->
            <section class="scout-card" style="padding:0;overflow:hidden;">
              ${bossSt === 'unknown' ? `
                <div class="scout-empty-head">
                  <div class="scout-card-title">本轮采集明细</div>
                  <button class="btn btn-primary btn-sm" id="openBossPairDrawerBtnEmpty">打开连接设置</button>
                </div>
                <table class="scout-empty-table-head">
                  <thead><tr><th>公司 + 岗位</th><th>城市 / 薪资 / 规模</th><th>采集结果</th><th class="act-center">岗评交接</th></tr></thead>
                </table>
                <div class="scout-empty-guide">
                  <div>
                    <div style="font-size:14.5px;font-weight:700;color:var(--text-primary);">尚未连接 BOSS 小号扩展</div>
                    <div class="muted" style="margin-top:3px;">完成配对与小号标签绑定后，此处展示逐岗采集明细与岗评交接状态</div>
                  </div>
                  <div class="scout-steps-grid">
                    <div class="scout-step-cell"><div class="scout-step-num">1. 连接扩展</div>复制连接码并在本地扩展完成配对</div>
                    <div class="scout-step-cell"><div class="scout-step-num">2. 绑定小号标签</div>打开 BOSS 小号搜索页并绑定当前标签</div>
                    <div class="scout-step-cell"><div class="scout-step-num">3. 开始寻岗</div>按范围采集并自动对照收藏排除清单去重</div>
                  </div>
                </div>
              ` : `
                <div style="padding:15px 20px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--border-subtle);">
                  <div class="scout-card-title">本轮采集明细</div>
                  
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>公司 + 岗位</th><th>城市 / 薪资 / 规模</th><th>采集结果</th><th class="act-center">岗评交接</th></tr></thead>
                    <tbody>
                      ${bossFeed.map(item => `
                        <tr>
                          <td><span class="r6-co">${esc(item.company)}</span> · <span class="r6-ti">${esc(item.title)}</span></td>
                          <td class="muted">${esc(item.city)} · <span class="r6-sal">${esc(item.salary)}</span> · ${esc(item.scale)}</td>
                          <td>${item.excluded ? `<span class="state-inline state-muted">已跳过</span>` : `<span class="state-inline state-green">完整资料</span>`}</td>
                          <td class="act-center">
                            ${item.excluded
                              ? `<span class="muted" style="font-size:12.5px;">命中排除清单</span>`
                              : (item.added
                                ? `<span class="state-inline state-blue" style="font-size:12.5px;">已加入岗评队列</span>`
                                : `<button class="btn-link" data-exp-add="${item.id}" style="font-size:12.5px;">加入岗评队列 ›</button>`)}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </section>
          ` : `
            <!-- Zhaopin S6 Upper 2-Column Split -->
            <div class="scout-top-split">
              <section class="scout-card">
                <div class="scout-card-head">
                  <div class="scout-card-title">搜索范围</div>
                  <button class="btn-link" data-action="go-fav-exclusions" style="font-size:12.5px;">排除清单 ›</button>
                </div>
                <div class="scout-scope-grid-s6">
                  <div class="filter-field scout-full-row">
                    <label>多城市范围</label>
                    <input class="input" id="zlCitiesInput" value="${esc(state.zhilianCities)}" ${zlScopeLocked ? 'disabled' : ''} />
                  </div>
                  <div class="filter-field scout-full-row">
                    <label>岗位关键词</label>
                    <input class="input" id="zlKwInput" value="${esc(state.zhilianKeywords)}" ${zlScopeLocked ? 'disabled' : ''} />
                  </div>
                  <div class="filter-field">
                    <label for="zlScaleSelect">公司规模</label>
                    <select class="select" id="zlScaleSelect" ${zlScopeLocked ? 'disabled' : ''}>
                      ${scaleOpts.map(o => `<option value="${esc(o)}" ${state.zhilianScale === o ? 'selected' : ''}>${esc(o.split('（')[0])}</option>`).join('')}
                    </select>
                  </div>
                  <div class="filter-field">
                    <label for="zlExpSelect">经验要求</label>
                    <select class="select" id="zlExpSelect" ${zlScopeLocked ? 'disabled' : ''}>
                      ${expOpts.map(o => `<option value="${esc(o)}" ${state.zhilianExp === o ? 'selected' : ''}>${esc(o.split('（')[0])}</option>`).join('')}
                    </select>
                  </div>
                  <div class="scout-full-row">
                    <div class="zl-adv-summary">
                      <span>采集节奏：${esc(state.zhilianPace)}</span>
                      <button class="btn-link" id="toggleZlAdvBtn" style="font-size:12.5px;">${state.zlAdvancedOpen ? '收起高级设置 ▴' : '高级设置 ▾'}</button>
                    </div>
                    ${state.zlAdvancedOpen ? `
                      <div class="filter-field" style="margin-top:10px;">
                        <label>导航间隔 / 滚动批次 / JD 目标</label>
                        <input class="input" id="zlPaceInput" value="${esc(state.zhilianPace)}" ${zlScopeLocked ? 'disabled' : ''} />
                      </div>
                    ` : ''}
                  </div>
                </div>
                ${zlScopeLocked ? `
                  <div class="scout-scope-locked-bar">本轮${zlLockStateText} · 结束本轮后可修改设置</div>
                ` : `
                  <div class="scout-rule-foot">遇登录校验或滑块时保留未完成状态，等待网页人工确认后继续。</div>
                `}
              </section>

              <section class="scout-card is-mint">
                <div class="scout-card-head" style="margin-bottom:4px;">
                  <div>
                    <div class="scout-card-title">智联任务与交接</div>
                    <div class="muted" style="margin-top:2px;">
                      ${zlSt === 'unknown'
                        ? '尚未连接搜索页 · 请先通过右上角「连接设置」完成独立配对'
                        : `最近保存：18:02 · ${zlSt === 'running' ? '下一次检查：4 秒后' : '状态待命'}`}
                    </div>
                  </div>
                  <div class="btn-group">
                    ${zlShowEnd ? `<button class="btn btn-secondary btn-sm" data-zl-act="save">结束本轮</button>` : ''}
                    <button class="btn btn-primary btn-sm" data-zl-act="${zlPrimaryAct}" ${!state.zhilianBoundTab ? 'disabled' : ''}>${zlPrimaryLbl}</button>
                  </div>
                </div>

                ${zlSt === 'pending_web' ? `
                  <div class="agent-band tone-amber" style="margin:8px 0 4px;padding:8px 12px;">
                    <div class="agent-band-row">
                      <span class="agent-band-title" style="font-size:13px;">检测到待确认网页动作（登录校验/滑块）· 已保留未完成</span>
                    </div>
                  </div>
                ` : ''}

                <div class="scout-kpi-row-s6">
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">完整资料</div><div class="scout-kpi-val" style="color:var(--job-title-green);">${zlSt === 'unknown' ? '0' : '8'}</div></div>
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">待补 / 跳过</div><div class="scout-kpi-val" style="color:var(--kpi-warm);">${zlSt === 'unknown' ? '0 / 0' : '2 / 4'}</div></div>
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">异常</div><div class="scout-kpi-val" style="color:var(--kpi-red);">${zlSt === 'unknown' ? '0' : (zlSt === 'error' ? '1' : '0')}</div></div>
                  <div class="scout-kpi-s6"><div class="scout-kpi-lbl">智联交接</div><div class="scout-kpi-val" style="color:var(--kpi-blue);">${zlSt === 'unknown' ? '0' : '1 批'}</div></div>
                </div>

                ${zlSt !== 'unknown' ? `
                  <div class="scout-cov-bar">
                    <div class="scout-cov-pills">
                      <span style="font-weight:650;color:var(--text-primary);">搜索进度：</span>
                      <span class="scout-cov-item is-done">杭州 · AI 产品</span>
                      <span class="scout-cov-item is-now">苏州 · 智能制造</span>
                      <span class="scout-cov-item">上海 · MES</span>
                    </div>
                    <button class="btn-link" data-zl-act="view-progress" style="font-size:12.5px;">查看搜索进度 ›</button>
                  </div>
                ` : `
                  <div class="scout-cov-bar">
                    <span class="muted">等待扩展连接</span>
                    <button class="btn-link" data-zl-act="pair" style="font-size:12.5px;">完成独立配对 ›</button>
                  </div>
                `}
              </section>
            </div>

            <!-- Lower Full-Width Zhaopin Details -->
            <section class="scout-card" style="padding:0;overflow:hidden;">
              ${zlSt === 'unknown' ? `
                <div class="scout-empty-head">
                  <div class="scout-card-title">逐岗处理明细与交接批次</div>
                  <button class="btn btn-primary btn-sm" id="openZlPairDrawerBtnEmpty">打开连接设置</button>
                </div>
                <table class="scout-empty-table-head">
                  <thead><tr><th>公司 + 岗位</th><th>城市 / 经验 / 薪资</th><th>采集结果</th><th class="act-center">交接状态</th></tr></thead>
                </table>
                <div class="scout-empty-guide">
                  <div>
                    <div style="font-size:14.5px;font-weight:700;color:var(--text-primary);">尚未连接智联职位搜索页</div>
                    <div class="muted" style="margin-top:3px;">完成独立配对与搜索页绑定后，此处展示逐岗处理明细与交接批次</div>
                  </div>
                  <div class="scout-steps-grid">
                    <div class="scout-step-cell"><div class="scout-step-num">1. 独立配对</div>使用智联专用连接码完成扩展握手</div>
                    <div class="scout-step-cell"><div class="scout-step-num">2. 核对并绑定搜索页</div>在智联职位搜索标签页核对并绑定</div>
                    <div class="scout-step-cell"><div class="scout-step-num">3. 开始寻岗并交接</div>采集完整 JD 后按批次交接至智能岗评</div>
                  </div>
                </div>
              ` : `
                <div style="padding:15px 20px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--border-subtle);">
                  <div class="scout-card-title">逐岗处理明细与交接批次</div>
                  
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>公司 + 岗位</th><th>城市 / 经验 / 薪资</th><th>采集结果</th><th class="act-center">交接状态</th></tr></thead>
                    <tbody>
                      ${zlFeed.map(item => `
                        <tr>
                          <td><span class="r6-co">${esc(item.company)}</span> · <span class="r6-ti">${esc(item.title)}</span></td>
                          <td class="muted">${esc(item.city)} · ${esc(item.exp)} · <span class="r6-sal">${esc(item.salary)}</span></td>
                          <td><span class="state-inline state-green">完整资料</span></td>
                          <td class="act-center"><span class="state-inline state-blue" style="font-size:12.5px;">已加入岗评队列</span></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </section>
          `}
        `;
      }

      /* ==================== VIEW 6: COMM ASSISTANT (FE-04 C6 APPROVED BASELINE) ==================== */
      function validateGreetingRules(text) {
        const t = (text || '').trim();
        const issues = [];
        if (t.length < 40) issues.push('正文过短（少于 40 字），建议补充岗位核心契合点');
        if (t.length > 180) issues.push('字数超过 180 字，建议精简以适配招聘平台招呼语规范');
        if (!/^您好/.test(t)) issues.push('缺少礼貌开场（建议保留「您好」开场）');
        if (/(某大厂AI总监|10年大模型算法经验|主导过百亿参数训练)/.test(t)) issues.push('检测到疑似未核实经历表述，请核对个人真实档案');
        return issues;
      }

      function renderC6EvalRing(score) {
        const r = 20;
        const c = 2 * Math.PI * r;
        const pct = Math.max(0, Math.min(100, score || 0));
        const offset = c * (1 - pct / 100);
        return `
          <div class="c6-eval-ring" aria-label="适配分 ${pct}">
            <svg width="48" height="48" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="${r}" fill="#f8fcf9" stroke="#c9dfcf" stroke-width="4"></circle>
              <circle cx="24" cy="24" r="${r}" fill="none" stroke="#3d8158" stroke-width="4" stroke-linecap="round"
                stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" transform="rotate(-90 24 24)"></circle>
            </svg>
            <span class="c6-eval-ring-val">${pct}</span>
          </div>`;
      }

      function renderC9Modal() {
        const overlay = document.getElementById('c9ModalOverlay');
        const box = document.getElementById('c9ModalContent');
        if (!overlay || !box) return;
        if (!state.c9ModalOpen) {
          overlay.classList.remove('open');
          return;
        }
        const f = state.c9SelectedFile;
        const isValid = f && f.valid;
        const isErr = f && !f.valid;
        box.innerHTML = `
          <button class="c9-close" id="c9CloseBtn" aria-label="关闭">✕</button>
          <div class="c9-title" id="c9ModalTitle">导入待沟通岗位</div>
          <div class="c9-sub">选择从「收藏管理」导出的岗位文件</div>

          <div class="c9-dropzone ${isValid ? 'is-valid' : (isErr ? 'is-err' : '')}">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${isErr ? '#b42318' : '#277059'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            ${f ? `
              <div style="font-size:14.5px;font-weight:700;color:${isErr ? '#b42318' : '#194b34'};">${esc(f.name)}</div>
              <div style="font-size:12.5px;color:${isErr ? '#b42318' : '#55675d'};">${esc(f.summary)}</div>
            ` : `
              <div style="font-size:15px;font-weight:700;color:#194b34;">点击选择文件</div>
              <div style="font-size:12.5px;color:#63746a;">支持 .md 文件（离线原型提供以下模拟文件校验）</div>
            `}
            <div class="c9-sample-row">
              <button class="c9-sample-pill ${f && f.id === 'eval_md' ? 'active' : ''}" data-c9-pick="eval_md">收藏导出_已评估_2岗.md</button>
              <button class="c9-sample-pill ${f && f.id === 'uneval_md' ? 'active' : ''}" data-c9-pick="uneval_md">收藏导出_未评估_1岗.md</button>
              <button class="c9-sample-pill ${f && f.id === 'bad_md' ? 'active' : ''}" data-c9-pick="bad_md">坏格式样例.md（校验失败）</button>
            </div>
          </div>

          <div style="font-size:13.5px;color:#35453b;">导入成功后，即可为这些岗位生成专属招呼语。</div>

          <div class="c9-foot-btns">
            <button class="btn btn-secondary" id="c9CancelBtn">取消</button>
            <button class="btn btn-primary" id="c9ConfirmImportBtn" ${!isValid ? 'disabled' : ''}>确认导入</button>
          </div>
        `;
        overlay.classList.add('open');
      }

      function renderComm() {
        const batch = state.commEmptyMode ? [] : state.commBatch;
        const totalCnt = batch.length;
        const genCnt = batch.filter(x => x.status === 'generated' || x.status === 'review').length;
        const pendCnt = batch.filter(x => x.status === 'pending' || x.status === 'running' || x.status === 'failed').length;
        const failCnt = batch.filter(x => x.status === 'failed').length;
        const modelUnavailable = state.commModelConfig === 'unavailable';

        const q = state.commSearch.trim().toLowerCase();
        const visibleBatch = batch.filter(item => {
          const job = findAnyJob(item.jobId);
          if (!job) return false;
          if (state.commStatusFilter !== 'all' && item.status !== state.commStatusFilter) return false;
          if (q && !`${job.company} ${job.title} ${job.city}`.toLowerCase().includes(q)) return false;
          return true;
        });

        const activeItem = visibleBatch.find(x => x.jobId === state.commSelectedId) || visibleBatch[0] || null;
        if (activeItem) state.commSelectedId = activeItem.jobId;
        const activeJob = activeItem ? findAnyJob(activeItem.jobId) : null;

        const visibleIds = visibleBatch.map(x => x.jobId);
        const visibleSet = new Set(visibleIds);
        const selectedIds = batch.filter(x => state.commBatchSelected[x.jobId]).map(x => x.jobId);
        const hiddenSelectedCount = selectedIds.filter(id => !visibleSet.has(id)).length;
        const exportableSelectedIds = batch.filter(x => state.commBatchSelected[x.jobId] && (x.status === 'generated' || x.status === 'review') && x.saveState==='saved' && x.text.trim()).map(x => x.jobId);
        const allVisibleChecked = visibleIds.length > 0 && visibleIds.every(id => state.commBatchSelected[id]);
        const someVisibleChecked = visibleIds.some(id => state.commBatchSelected[id]) && !allVisibleChecked;

        const canBatchGen = !modelUnavailable && !state.commBatchRunning && pendCnt > 0;
        const activeIssues = activeItem && (activeItem.status === 'generated' || activeItem.status === 'review')
          ? validateGreetingRules(activeItem.text) : [];

        const primaryGenLabel = failCnt > 0 && pendCnt === failCnt
          ? `重试失败 ${failCnt} 条`
          : (pendCnt > 0 ? `生成剩余 ${pendCnt} 条招呼语` : '全部招呼语已生成');

        return `
          <div class="c6-header">
            <h1 class="c6-title">沟通助手</h1>
            <button class="c22-import-btn" id="c22OpenImportBtn">+ 导入收藏岗位</button>
          </div>

          <!-- C22 Top Control & Centered 3-KPI Band -->
          <section class="c6-kpi-band">
            <div class="c22-kpi-box">
              <div class="c22-kpi-cell">
                <div class="c22-kpi-lbl">本轮岗位</div>
                <div class="c22-kpi-num" style="color:#293732;">${totalCnt}</div>
              </div>
              <div class="c22-kpi-cell">
                <div class="c22-kpi-lbl">已生成</div>
                <div class="c22-kpi-num" style="color:var(--job-title-green);">${genCnt}</div>
              </div>
              <div class="c22-kpi-cell">
                <div class="c22-kpi-lbl">待生成</div>
                <div class="c22-kpi-num" style="color:${pendCnt > 0 ? '#a06b37' : '#6b7a70'};">${pendCnt}</div>
              </div>
            </div>

            <div class="c6-band-div"></div>

            <div class="c6-gen-controls">
              <div class="c6-field c22-model-field">
                <label for="c6ModelSelect">生成模型</label>
                <select class="c6-select" id="c6ModelSelect">
                  <option value="current" ${state.commModelConfig === 'current' ? 'selected' : ''}>DeepSeek（待接入）</option>
                  <option value="deep" ${state.commModelConfig === 'deep' ? 'selected' : ''}>深度思考（模拟）</option>
                  <option value="unavailable" ${state.commModelConfig === 'unavailable' ? 'selected' : ''}>未配置模型</option>
                </select>
              </div>
              <div class="c6-field c22-think-field">
                <label for="commThinkingSelect">思考强度</label>
                <select class="c6-select" id="commThinkingSelect">
                  <option value="高" ${state.commThinking === '高' ? 'selected' : ''}>高</option>
                  <option value="中" ${state.commThinking === '中' ? 'selected' : ''}>中</option>
                  <option value="低" ${state.commThinking === '低' ? 'selected' : ''}>低</option>
                </select>
              </div>
              ${state.commBatchRunning ? `
                <button class="btn btn-amber btn-sm" id="c6CancelBatchBtn" style="height:38px;padding:0 18px;">取消生成 (${state.commBatchProgress.done}/${state.commBatchProgress.total})</button>
              ` : `
                <button class="c6-batch-gen-btn" id="c6BatchGenBtn" ${!canBatchGen ? 'disabled' : ''}>${primaryGenLabel}</button>
              `}
            </div>

            <div class="c6-band-div"></div>

            <div class="c22-export-col">
              <button class="c6-export-btn" id="c6OpenExportConfirmBtn" ${exportableSelectedIds.length === 0 ? 'disabled' : ''}>导出 Word</button>
            </div>
          </section>

          ${totalCnt === 0 ? `
            <section class="comm-empty-shell">
              <div style="font-size:16px;font-weight:700;color:var(--text-primary);">本轮暂无待沟通岗位（0 岗）</div>
              <div class="muted" style="max-width:480px;line-height:1.6;">
                可从「岗位评估」选择拟沟通岗位加入本轮，或点击右上角「+ 导入收藏岗位」导入收藏导出的 Markdown 文件。导出与复制均不自动发送。
              </div>
              <div class="btn-group" style="margin-top:6px;">
                <button class="btn btn-primary btn-sm" data-nav="eval">前往岗位评估选岗</button>
                <button class="btn btn-secondary btn-sm" id="c22OpenImportBtnEmpty">+ 导入收藏岗位</button>
              </div>
            </section>
          ` : `
            <!-- C22 Continuous 3-Column Workspace (~29% / 43% / 28%) -->
            <section class="c6-workspace">
              <!-- Left: Roster -->
              <div class="c6-col-left">
                <div class="c6-col-title">
                  <span>待沟通岗位 · ${visibleBatch.length}</span>
                  <select class="select c22-status-pill-select" id="c6StatusFilterSelect" aria-label="状态筛选">
                    <option value="all" ${state.commStatusFilter === 'all' ? 'selected' : ''}>全部状态</option>
                    <option value="generated" ${state.commStatusFilter === 'generated' ? 'selected' : ''}>已生成</option>
                    <option value="pending" ${state.commStatusFilter === 'pending' ? 'selected' : ''}>待生成</option>
                    <option value="failed" ${state.commStatusFilter === 'failed' ? 'selected' : ''}>失败</option>
                  </select>
                </div>

                <input class="c6-left-search" id="c6SearchInput" value="${esc(state.commSearch)}" placeholder="搜索公司或岗位" />

                <div class="c6-left-selbar">
                  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;color:#35453b;">
                    <input type="checkbox" class="b9-check" id="c6SelectAllCheck" ${allVisibleChecked ? 'checked' : ''} data-indeterminate="${someVisibleChecked ? '1' : '0'}" />
                    <span>全选当前结果</span>
                  </label>
                  ${hiddenSelectedCount > 0 ? `<button class="btn-link" id="c6ClearSelBtn" style="font-size:12px;color:#718377;">清空全部选择</button>` : ''}
                </div>

                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${visibleBatch.length === 0 ? `<div class="empty-box" style="padding:24px 8px;">无匹配岗位</div>` : visibleBatch.map(item => {
                    const job = findAnyJob(item.jobId);
                    const isAct = activeItem && activeItem.jobId === item.jobId;
                    const isChk = !!state.commBatchSelected[item.jobId];
                    const dotColor = (item.status === 'generated' || item.status === 'review') ? '#277059'
                      : (item.status === 'failed' ? '#b94b48' : '#b57b31');
                    const dotTitle = (item.status === 'generated' || item.status === 'review') ? '已生成'
                      : (item.status === 'failed' ? '生成失败' : '待生成');
                    return `
                      <div class="c22-roster-item ${isAct ? 'active' : ''}" data-comm-select="${item.jobId}">
                        <input type="checkbox" class="b9-check" data-comm-batch="${item.jobId}" ${isChk ? 'checked' : ''} style="margin-top:2px;" aria-label="勾选 ${esc(job.company)}" />
                        <div style="min-width:0;flex:1;">
                          <div class="c6-item-co">${esc(job.company)}</div>
                          <div class="c6-item-ti" style="color:var(--job-title-green);">${esc(job.title)}</div>
                        </div>
                        <span class="c22-st-dot" style="background:${dotColor};" title="${dotTitle}"></span>
                      </div>`;
                  }).join('')}
                </div>
              </div>

              <!-- Center: Greeting Editor (Company/Title/Salary Top + Embedded Header Bar) -->
              <div class="c6-col-center">
                ${activeItem && activeJob ? `
                  <div>
                    <div class="c6-job-co">${esc(activeJob.company)}</div>
                    <div class="c6-job-ti" style="color:var(--job-title-green);">${esc(activeJob.title)}</div>
                    <div class="c6-job-meta">${esc(activeJob.city)} · <span class="c6-salary-brick">${esc(activeJob.salary)}</span></div>
                  </div>

                  ${activeItem.status === 'pending' || activeItem.status === 'failed' || activeItem.status === 'running' ? `
                    <div class="c6-editor-box" style="overflow:hidden;">
                      <div class="c22-editor-head">
                        <span>招呼语编辑</span>
                        <span style="font-size:12px;font-weight:500;color:#63746a;">${activeItem.status === 'failed' ? '上次生成失败' : '待生成'}</span>
                      </div>
                      <div style="padding:36px 22px;text-align:center;">
                        <div style="font-size:15px;font-weight:700;color:${activeItem.status === 'failed' ? '#b42318' : '#294b37'};margin-bottom:6px;">
                          ${activeItem.status === 'running' ? '正在生成招呼语…' : (activeItem.status === 'failed' ? '上次生成失败（模型超时）' : '该岗位尚未生成招呼语')}
                        </div>
                        <div class="muted" style="font-size:13px;margin-bottom:16px;">
                          点击岗位仅查看资料，不会隐式调用模型。可点击顶部批量按钮或下方单条生成。
                        </div>
                        ${activeItem.status !== 'running' ? `
                          <button class="btn btn-primary btn-sm" id="c6GenOneBtn" ${modelUnavailable ? 'disabled' : ''}>
                            ${activeItem.status === 'failed' ? '重试生成' : '生成招呼语'}
                          </button>
                        ` : ''}
                      </div>
                    </div>
                  ` : `
                    ${activeIssues.length > 0 ? `
                      <div class="c6-rule-alert">
                        <span>⚠ 规则校验提醒：${esc(activeIssues[0])}</span>
                      </div>
                    ` : ''}

                    <div class="c6-editor-box" style="overflow:hidden;">
                      <div class="c22-editor-head">
                        <span>招呼语编辑</span>
                        <span style="font-size:12px;font-weight:500;color:#63746a;">${activeItem.source === 'md' ? '收藏导入' : '岗评加入'}</span>
                      </div>
                      <textarea class="c6-textarea" id="commDraftTextarea" aria-label="招呼语编辑框">${esc(activeItem.text)}</textarea>
                      <div class="c6-editor-foot">
                        <button class="c6-foot-hist" id="c6OpenHistoryBtn">历史草稿 ›</button>
                        <span class="c6-foot-save" id="c6SaveIndicator">
                          ${activeItem.saveState === 'saving' ? '保存中…' : (activeItem.saveState === 'failed' ? '<span style="color:#b42318;cursor:pointer;" id="c6RetrySaveBtn">⚠ 保存失败 · 重试</span>' : '✓ 已保存')}
                        </span>
                        <span class="c6-foot-count" id="commCharCount">${activeItem.text.length} 字</span>
                      </div>
                    </div>

                    <div class="c6-action-row">
                      <div class="btn-group">
                        <button class="c6-btn-copy" id="commCopyOneBtn">复制招呼语</button>
                        <button class="c6-btn-regen" id="commRegenBtn" ${modelUnavailable ? 'disabled' : ''}>重新生成</button>
                      </div>
                      <button class="c6-next-btn" id="c6NextJobBtn">下一岗位 ›</button>
                    </div>
                  `}

                  <div class="comm-eval-panel">
                    <div style="display:flex;align-items:center;justify-content:space-between;">
                      <span style="font-size:15px;font-weight:700;color:#17211c;">岗位评估</span>
                      ${activeJob.score != null ? `<button class="btn-link" data-readonly-job="${activeJob.id}" style="font-size:13px;">评估详情 ›</button>` : ''}
                    </div>
                    ${activeJob.score != null ? `
                      <div class="c22-eval-score-card">
                        ${renderC6EvalRing(activeJob.score)}
                        <div style="font-size:16px;font-weight:750;color:#164b39;">${esc(activeJob.fit)}</div>
                      </div>
                      <div class="c22-eval-checks">
                        ${(activeJob.confirmedFacts || []).slice(0, 3).map(cf => `
                          <div class="c22-eval-check-item">
                            <span class="c22-check-badge">✓</span>
                            <span>${esc(cf)}</span>
                          </div>
                        `).join('')}
                      </div>
                    ` : `
                      <div style="background:#f0f4f1;border-radius:10px;padding:12px 14px;font-size:13px;color:#4b6254;">
                        <strong style="color:#294b37;">未经过岗评（收藏直接导入）</strong>
                        <div style="margin-top:4px;line-height:1.5;">本岗位直接从收藏 Markdown 归档导入，不虚构适配分，可直接基于右侧完整 JD 生成招呼语。</div>
                      </div>
                    `}
                  </div>
                ` : `<div class="empty-box" style="margin:auto;">请从左侧选择待沟通岗位</div>`}
              </div>

              <!-- Right: Dedicated Full-Height Scrollable JD Reference -->
              <div class="c6-col-right">
                ${activeJob ? `
                  <div class="c6-jd-title">岗位 JD 全文</div>
                  <div class="c6-jd-body">${esc(activeJob.fullJd)}</div>
                ` : ''}
              </div>
            </section>
          `}
        `;
      }

      /* ==================== VIEW 7: HISTORY (H12 APPROVED 6-COLUMN TABLE) ==================== */
      function renderHistoryCore(embedded) {
        const tabs = [
          ['daily', '历史岗位'],
          ['rounds', '求职轮次'],
          ['logs', '操作日志']
        ];
        const q = state.historySearch.trim().toLowerCase();
        const dateF = state.historyDateFilter;

        const dailyRows = [
          { date: '2026-12-13 19:20', company: '联科智造科技', title: '制造数字化与 AI 应用实施专家', source: 'BOSS', salary: '28–38K', jobId: 'job-01' },
          { date: '2026-12-13 18:45', company: '汇川生态伙伴·精工数智', title: 'FDE 前置部署工程师', source: 'BOSS', salary: '25–35K', jobId: 'job-02' },
          { date: '2026-12-12 21:10', company: '云帆工业软件', title: 'AI 产品经理', source: '智联', salary: '25–40K', jobId: 'job-03' },
          { date: '2026-11-27 14:12', company: '苏工智能科技', title: '智能制造规划顾问', source: '智联', salary: '26–34K', jobId: 'job-11' },
          { date: '2026-11-18 10:05', company: '之江数智工厂', title: '制造 AI 场景产品专家', source: 'BOSS', salary: '28–40K', jobId: 'job-14' }
        ];
        const roundRows = [
          { date: '2026-12-13', scope: '苏州 / 杭州 · 制造数字化与工业 AI · 排除清单已去重', result: `推荐 6 岗，当前沟通批次 ${state.commBatch.length} 岗` },
          { date: '2026-12-11', scope: '长三角工业软件产品岗定向巡检', result: '用户主动结束，保留 18 份快照' }
        ];

        const filterFn = (row) => {
          const hay = JSON.stringify(row).toLowerCase();
          if (q && !hay.includes(q)) return false;
          if (dateF === '2026-12' && !row.date.startsWith('2026-12')) return false;
          if (dateF === '2026-11' && !row.date.startsWith('2026-11')) return false;
          return true;
        };
        const sortFn = (a, b) => state.historySort === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);

        const curList = (state.historyType === 'daily' ? dailyRows : (state.historyType === 'rounds' ? roundRows : MOCK_OP_LOGS))
          .filter(filterFn).sort(sortFn);

        return `
          ${!embedded ? `
            <div class="page-header" style="margin-bottom:14px;">
              <div>
                <h1 class="page-title">历史档案</h1>
                <div class="muted">历史岗位快照、求职轮次与本机操作日志 · 历史岗位不等于当前在招</div>
              </div>
            </div>
          ` : ''}

          <section class="h1b-card">
            <div class="h1b-his-head">
              <div class="h1b-subtabs">
                ${tabs.map(([k, lbl]) => `<button class="h1b-subtab ${state.historyType === k ? 'active' : ''}" data-his-type="${k}">${lbl}</button>`).join('')}
              </div>
              <div class="b9-filters">
                <div class="b9-search-wrap">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
                  <input class="b9-search-input" id="historySearchInput" style="width:210px;height:32px;" value="${esc(state.historySearch)}" placeholder="搜索公司或岗位" />
                </div>
                <select class="b9-select" id="historyDateSelect" style="height:32px;" aria-label="月份筛选">
                  <option value="all" ${dateF === 'all' ? 'selected' : ''}>全部月份</option>
                  <option value="2026-12" ${dateF === '2026-12' ? 'selected' : ''}>2026 年 12 月</option>
                  <option value="2026-11" ${dateF === '2026-11' ? 'selected' : ''}>2026 年 11 月</option>
                </select>
                <select class="b9-select" id="historySortSelect" style="height:32px;" aria-label="排序">
                  <option value="desc" ${state.historySort === 'desc' ? 'selected' : ''}>最新优先</option>
                  <option value="asc" ${state.historySort === 'asc' ? 'selected' : ''}>最早优先</option>
                </select>
              </div>
            </div>

            ${curList.length === 0 ? `
              <div class="empty-box">当前筛选条件下无匹配历史记录</div>
            ` : state.historyType === 'daily' ? `
              <div class="table-wrap">
                <table class="h1b-table">
                  <thead>
                    <tr>
                      <th style="width:162px;">采集时间</th>
                      <th style="width:22%;">公司</th>
                      <th>岗位名称</th>
                      <th style="width:84px;">来源</th>
                      <th class="num-right" style="width:108px;">薪资</th>
                      <th class="act-center" style="width:110px;">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${curList.map(r => `
                      <tr>
                        <td style="color:#63746a;font-variant-numeric:tabular-nums;">${esc(r.date)}</td>
                        <td class="r6-co">${esc(r.company)}</td>
                        <td class="r6-ti">${esc(r.title)}</td>
                        <td style="color:#607468;">${esc(r.source)}</td>
                        <td class="num-right r6-sal">${esc(r.salary)}</td>
                        <td class="act-center"><button class="b9-view-btn" data-readonly-job="${r.jobId}">快照详情 ›</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : state.historyType === 'rounds' ? `
              <div class="table-wrap">
                <table class="h1b-table">
                  <thead><tr><th style="width:130px;">轮次日期</th><th>搜索范围与筛选条件</th><th>求职轮次结果</th></tr></thead>
                  <tbody>
                    ${curList.map(r => `
                      <tr>
                        <td style="color:#63746a;font-variant-numeric:tabular-nums;">${esc(r.date)}</td>
                        <td>${esc(r.scope)}</td>
                        <td style="color:#607468;">${esc(r.result)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : `
              <div class="table-wrap">
                <table class="h1b-table">
                  <thead><tr><th style="width:168px;">时间</th><th>操作内容</th><th class="act-center" style="width:96px;">结果</th></tr></thead>
                  <tbody>
                    ${curList.map(r => `
                      <tr>
                        <td style="color:#63746a;font-variant-numeric:tabular-nums;">${esc(r.date)}</td>
                        <td>${esc(r.action)}</td>
                        <td class="act-center"><span class="state-inline ${r.cls}">${esc(r.status)}</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </section>
        `;
      }

      function renderHistory() {
        return renderHistoryCore(false);
      }

      /* ==================== VIEW 8: PROFILE & SETTINGS (H9 APPROVED) ==================== */
      function renderProfileSettings() {
        const merged = state.navMergeCandidate;
        const favConnText = state.favConnection === 'connected' ? '已连接' : (state.favConnection === 'interrupted' ? '断连保护' : '未连接');
        const favConnCls = state.favConnection === 'connected' ? 'state-green' : (state.favConnection === 'interrupted' ? 'state-red' : 'state-amber');
        const favDotCls = state.favConnection === 'connected' ? 'dot-green' : (state.favConnection === 'interrupted' ? 'dot-red' : 'dot-amber');

        return `
          <div class="page-header" style="margin-bottom:12px;">
            <h1 class="page-title">资料与设置</h1>
          </div>

          ${merged ? `
            <div class="h1b-top-tabs">
              <button class="h1b-tab-pill ${state.settingsTab !== 'history' ? 'active' : ''}" data-set-tab="profile">个人资料与配置</button>
              <button class="h1b-tab-pill ${state.settingsTab === 'history' ? 'active' : ''}" data-set-tab="history">历史档案</button>
            </div>
          ` : ''}

          ${merged && state.settingsTab === 'history' ? `
            ${renderHistoryCore(true)}
          ` : false ? `
            <section class="h9-card" style="margin-bottom:16px;">
              <div class="h9-card-head">
                <div>
                  <span class="h9-card-title">本地运行诊断总览（只读候选视图）</span>
                  <div class="muted" style="font-size:12px;margin-top:2px;">查看状态与日志，操作请前往运行控制或对应业务页</div>
                </div>
                <button class="btn-link" data-set-tab="profile" style="font-size:13px;">前往运行控制 ›</button>
              </div>
              <div class="h9-kv-list">
                <div class="h9-kv-row">
                  <span class="h9-kv-lbl">自动岗位评估</span>
                  <span class="h9-kv-val"><span class="state-inline ${state.evalEnginePaused ? 'state-amber' : 'state-green'}"><span class="dot ${state.evalEnginePaused ? 'dot-amber' : 'dot-green'}"></span>${state.evalEnginePaused ? '已暂停（待评队列已安全保留）' : '运行中'}</span></span>
                </div>
                <div class="h9-kv-row">
                  <span class="h9-kv-lbl">双平台插件</span>
                  <span class="h9-kv-val">BOSS：${state.bossConnected ? '已连接' : '待连接'} · 智联：${state.zhilianConnected ? '已连接' : '待连接'} <button class="btn-link" data-nav="explore" style="margin-left:10px;font-size:12.5px;">前往岗位探索 ›</button></span>
                </div>
                <div class="h9-kv-row">
                  <span class="h9-kv-lbl">收藏扩展</span>
                  <span class="h9-kv-val">${favConnText} <button class="btn-link" data-nav="fav" style="margin-left:10px;font-size:12.5px;">前往收藏管理 ›</button></span>
                </div>
                <div class="h9-kv-row">
                  <span class="h9-kv-lbl">知识库索引</span>
                  <span class="h9-kv-val">${state.kbStatus === 'ready' ? '可正常使用' : state.kbStatus}（${MOCK_JOBS.filter(j => j.inKB).length} 份本地快照） <button class="btn-link" data-nav="kb" style="margin-left:10px;font-size:12.5px;">前往岗位知识库 ›</button></span>
                </div>
              </div>
            </section>

            <section class="h1b-card" style="padding:16px 20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                <span class="h9-card-title">本机操作日志</span>
                <button class="btn-link" data-set-tab="history" style="font-size:13px;">在历史档案中查看 ›</button>
              </div>
              <div class="table-wrap">
                <table class="h1b-table">
                  <thead><tr><th style="width:168px;">时间</th><th>操作内容</th><th class="act-center" style="width:90px;">结果</th></tr></thead>
                  <tbody>
                    ${MOCK_OP_LOGS.map(r => `
                      <tr>
                        <td style="color:#63746a;font-variant-numeric:tabular-nums;">${esc(r.date)}</td>
                        <td>${esc(r.action)}</td>
                        <td class="act-center"><span class="state-inline ${r.cls}">${esc(r.status)}</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </section>
          ` : `
            <!-- H9 Upper 2-Col White Cards -->
            <div class="h9-top-grid">
              <section class="h9-card">
                <div class="h9-card-head">
                  <span class="h9-title-wrap">
                    <span class="h9-title-ico"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M4 20c1.6-3.8 5-5.5 8-5.5s6.4 1.7 8 5.5"></path></svg></span>
                    <span class="h9-card-title">个人求职资料</span>
                  </span>
                  <button class="btn-link" id="openEditProfileBtn" style="font-size:13px;">编辑资料 ›</button>
                </div>
                <div class="h9-kv-list">
                  <div class="h9-kv-row">
                    <span class="h9-kv-lbl">档案名称</span>
                    <span class="h9-kv-val">${esc(state.profileName)}</span>
                  </div>
                  <div class="h9-kv-row">
                    <span class="h9-kv-lbl">个人背景</span>
                    <span class="h9-kv-val">${esc(state.profileBg)}</span>
                  </div>
                  <div class="h9-kv-row">
                    <span class="h9-kv-lbl">目标岗位</span>
                    <span class="h9-kv-val">${esc(state.profileTargets)}</span>
                  </div>
                  <div class="h9-kv-row">
                    <span class="h9-kv-lbl">目标城市</span>
                    <span class="h9-kv-val">${esc(state.profileCities)}</span>
                  </div>
                </div>
              </section>

              <section class="h9-card">
                <div class="h9-card-head">
                  <span class="h9-title-wrap">
                    <span class="h9-title-ico plain"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"></rect><rect x="9" y="9" width="6" height="6"></rect><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"></path></svg></span>
                    <span class="h9-card-title">AI 模型与配置</span>
                  </span>
                  <button class="btn-link" id="openModelConfigBtn" style="font-size:13px;">管理配置 ›</button>
                </div>
                <div class="h9-kv-list">
                  <div class="h9-kv-row" style="grid-template-columns:104px 1fr;">
                    <span class="h9-kv-lbl">模型</span>
                    <span class="h9-kv-val">${state.commModelConfig === 'unavailable' ? '未配置' : 'DeepSeek（待接入）'}</span>
                  </div>
                  <div class="h9-kv-row" style="grid-template-columns:104px 1fr;">
                    <span class="h9-kv-lbl">API 密钥</span>
                    <span class="h9-kv-val is-warn">未配置</span>
                  </div>
                  <div class="h9-kv-row" style="grid-template-columns:104px 1fr;">
                    <span class="h9-kv-lbl">默认思考强度</span>
                    <span class="h9-kv-val">${esc(state.commThinking)}</span>
                  </div>
                </div>
                <div class="h9-sec-note">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>
                  <span>密钥仅通过本地安全入口配置</span>
                </div>
              </section>
            </div>

            <!-- H9 Lower Merged Panel (Sage-tinted surface for clear functional hierarchy) -->
            <section class="h9-lower-card">
              <div>
                <div class="h9-lower-head">
                  <span class="h9-title-ico plain"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 12 6 12 9 4 15 20 18 12 22 12"></polyline></svg></span>
                  <span class="h9-card-title">运行控制</span>
                </div>
                <div class="h9-ctrl-grid">
                  <div class="h9-ctrl-cell">
                    <div class="h9-ctrl-name">自动岗位评估</div>
                    <div class="h9-ctrl-foot">
                      <span class="state-inline ${state.evalEnginePaused ? 'state-amber' : 'state-green'}">
                        <span class="dot ${state.evalEnginePaused ? 'dot-amber' : 'dot-green'}"></span>
                        ${state.evalEnginePaused ? '已暂停' : '运行中'}
                      </span>
                      <button class="btn ${state.evalEnginePaused ? 'btn-primary' : 'btn-secondary'} btn-sm" data-explicit-toggle="eval">${state.evalEnginePaused ? '开启' : '暂停'}</button>
                    </div>
                  </div>
                  <div class="h9-ctrl-cell">
                    <div class="h9-ctrl-name">BOSS 插件</div>
                    <div class="h9-ctrl-foot">
                      <span class="state-inline ${state.bossConnected ? 'state-green' : 'state-muted'}">
                        <span class="dot ${state.bossConnected ? 'dot-green' : 'dot-gray'}"></span>
                        ${state.bossConnected ? '已连接' : '待连接'}
                      </span>
                      <button class="btn btn-secondary btn-sm" data-explicit-toggle="boss">${state.bossConnected ? '断开' : '连接'}</button>
                    </div>
                  </div>
                  <div class="h9-ctrl-cell">
                    <div class="h9-ctrl-name">智联插件</div>
                    <div class="h9-ctrl-foot">
                      <span class="state-inline ${state.zhilianConnected ? 'state-green' : 'state-muted'}">
                        <span class="dot ${state.zhilianConnected ? 'dot-green' : 'dot-gray'}"></span>
                        ${state.zhilianConnected ? '已连接' : '待连接'}
                      </span>
                      <button class="btn btn-secondary btn-sm" data-explicit-toggle="zhilian">${state.zhilianConnected ? '断开' : '连接'}</button>
                    </div>
                  </div>
                  <div class="h9-ctrl-cell">
                    <div class="h9-ctrl-name">收藏插件</div>
                    <div class="h9-ctrl-foot">
                      <span class="state-inline ${favConnCls}">
                        <span class="dot ${favDotCls}"></span>
                        ${favConnText}
                      </span>
                      <button class="btn btn-secondary btn-sm" data-nav="fav">管理</button>
                    </div>
                  </div>
                </div>
              </div>

              <div class="h9-lower-div"></div>

              <div>
                <div class="h9-lower-head">
                  <span class="h9-title-ico plain"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"></path><polyline points="9 12 11 14 15 10"></polyline></svg></span>
                  <span class="h9-card-title">求职规则与安全</span>
                </div>
                <div class="h9-rule-list">
                  <div class="h9-rule-row">
                    <span class="h9-rule-ico"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
                    <div class="h9-rule-name">岗位筛选</div>
                    <div class="h9-rule-desc">按岗探与岗评规则执行，自动对照排除清单去重</div>
                  </div>
                  <div class="h9-rule-row">
                    <span class="h9-rule-ico"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
                    <div class="h9-rule-name">沟通岗位</div>
                    <div class="h9-rule-desc">默认不选中任何岗位，由本人确认后加入沟通助手</div>
                  </div>
                  <div class="h9-rule-row">
                    <span class="h9-rule-ico"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
                    <div class="h9-rule-name">招呼语</div>
                    <div class="h9-rule-desc">仅生成可编辑草稿，支持本地导出，严禁自动发送</div>
                  </div>
                </div>
              </div>
            </section>

            <!-- Merged from former redundant '运行诊断' tab: Recent Local Operation Logs -->
            <section class="h9-log-card">
              <div class="h9-log-head">
                <span class="h9-title-wrap">
                  <span class="h9-title-ico plain"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="13" y2="17"></line></svg></span>
                  <span class="h9-card-title">最近本机操作日志</span>
                </span>
                <button class="btn-link" id="h9OpenLogsInHistoryBtn" style="font-size:13px;">查看全部日志 ›</button>
              </div>
              <div class="table-wrap">
                <table class="h1b-table">
                  <thead>
                    <tr>
                      <th style="width:176px;">时间</th>
                      <th style="width:152px;">所属模块</th>
                      <th>操作详情</th>
                      <th class="act-center" style="width:110px;">执行结果</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${MOCK_OP_LOGS.map(r => {
                      const parts = String(r.action || '').split('：');
                      const mod = parts.length > 1 ? parts[0] : '系统';
                      const desc = parts.length > 1 ? parts.slice(1).join('：') : r.action;
                      const detailSuffix = mod === '收藏管理'
                        ? ' · 仅校验新增未沟通范围，未改动历史记录'
                        : (mod === '岗位知识库'
                          ? ' · 已索引 11 份本地岗位快照，支持离线检索'
                          : ' · 等待本人确认后启动双平台寻岗');
                      return `
                        <tr>
                          <td style="color:#63746a;font-variant-numeric:tabular-nums;">${esc(r.date)}</td>
                          <td style="font-weight:600;color:#1f3328;">${esc(mod)}</td>
                          <td>${esc(desc)}<span style="color:#6c7d73;">${detailSuffix}</span></td>
                          <td class="act-center"><span class="state-inline ${r.cls}">${esc(r.status)}</span></td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </section>
          `}
        `;
      }

      function renderLedgerNotice(title, summary, points) {
        return `
          <div class="page-header">
            <div>
              <h1 class="page-title">${title}</h1>
              <div class="muted">${summary}</div>
            </div>
            <button class="btn btn-secondary btn-sm" data-nav="workbench">返回工作台</button>
          </div>
          <section class="settings-sheet" style="padding:20px 24px;">
            <div style="font-weight:700;margin-bottom:10px;color:var(--amber-text);">缺少充分现状界面截图，本轮不擅自重画（保留原有业务入口与台账）</div>
            <ul class="checklist">${points.map(p => `<li>${p}</li>`).join('')}</ul>
          </section>
        `;
      }

      /* ==================== VIEW 4: DEDICATED JOB KNOWLEDGE BASE (V1.6 VERBATIM & DYNAMIC SIMILARITY) ==================== */
      const JOB_TAGS = {
        'job-01': ['制造数字化', 'MES/APS', '工业AI', 'PMC排产', '产线交付', '苏州'],
        'job-02': ['FDE前置部署', '工业AI', '产线交付', '知识库RAG', '苏州'],
        'job-03': ['工业软件', 'AI产品', 'PMC排产', '供应链', '杭州'],
        'job-04': ['制造数字化', 'MES/APS', 'IE精益', '产线交付', '苏州'],
        'job-05': ['工业AI', '知识库RAG', '方案售前', '产线交付', '上海'],
        'job-06': ['IE精益', '制造数字化', '产线交付', '杭州'],
        'job-07': ['Agent工作流', '知识库RAG', '产线交付', '上海'],
        'job-08': ['制造行业', '客户成功', '续约复盘', '深圳'],
        'job-10': ['AI交付', '客户管理', '上海'],
        'job-11': ['制造数字化', 'IE精益', '产线交付', '苏州'],
        'job-14': ['工业AI', 'AI产品', '知识库RAG', '杭州']
      };

      function getVerbatimEvidence(job) {
        if (!job || !job.fullJd) return '';
        const lines = job.fullJd.split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('【'));
        // Prefer the first substantive numbered responsibility line verbatim from fullJd
        const best = lines.find(l => l.startsWith('1.') || l.startsWith('2.')) || lines[0] || '';
        return best.replace(/^[0-9]+\.\s*/, '');
      }

      function computeSimilarJobs(baseJob, pool) {
        const baseTags = new Set(JOB_TAGS[baseJob.id] || []);
        return pool
          .filter(j => j.id !== baseJob.id)
          .map(j => {
            const jTags = JOB_TAGS[j.id] || [];
            const shared = jTags.filter(t => baseTags.has(t));
            const uniqueToJ = jTags.filter(t => !baseTags.has(t));
            return { job: j, score: shared.length, shared, uniqueToJ };
          })
          .sort((a, b) => b.score - a.score)
          .slice(0, 2);
      }

      const KB_CAPABILITY_RULES = [
        { name: '制造现场与 MES/APS 流程落地', level: '高频核心', keywords: ['制造', '产线', 'MES', 'APS', '车间', '工厂'] },
        { name: 'AI / Agent / 知识库场景落地', level: '高频核心', keywords: ['AI', 'Agent', '大模型', '知识库', '问答'] },
        { name: '跨部门协同与客户交付验收', level: '必备通用', keywords: ['交付', '验收', '客户', '跨部门', '团队', '协作'] },
        { name: 'PMC 排产 / 供应链 / IE 精益改善', level: '垂直加分', keywords: ['PMC', '排产', '供应链', '精益', 'IE', '工时'] },
        { name: '方案设计、POC 验证与产品规划', level: '方案加分', keywords: ['方案', 'POC', '产品', '蓝图', '原型'] }
      ];

      function buildDynamicCapabilities(kbJobs) {
        return KB_CAPABILITY_RULES.map(rule => {
          const matchedJobs = kbJobs.filter(j => rule.keywords.some(kw => (j.fullJd || '').includes(kw)));
          const pct = kbJobs.length > 0 ? Math.round((matchedJobs.length / kbJobs.length) * 100) : 0;
          const quotes = matchedJobs.slice(0, 3).map(j => {
            const lines = (j.fullJd || '').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('【'));
            const hitLine = lines.find(l => rule.keywords.some(kw => l.includes(kw))) || lines[0] || '';
            return { jobId: j.id, quote: hitLine.replace(/^[0-9]+\.\s*/, '') };
          });
          return { name: rule.name, level: rule.level, count: matchedJobs.length, pct, quotes };
        }).sort((a, b) => b.count - a.count);
      }

      const KB_GAP_GROUPS = [
        {
          title: '已具备优势',
          sub: '高匹配',
          tone: 'state-green',
          barColor: '#215743',
          items: [
            { name: '制造现场流程诊断与 IE / PMC 改善', pct: 92, note: '与联科智造、华东精密等岗位的产线排产与 MES 改造要求直接吻合', refId: 'job-01' },
            { name: '跨团队数字化项目推进与产线验收', pct: 86, note: '覆盖从现场需求调研、里程碑协同到产线交付验收', refId: 'job-04' }
          ]
        },
        {
          title: '可快速衔接',
          sub: '中匹配',
          tone: 'state-blue',
          barColor: '#2f658e',
          items: [
            { name: '工业 AI 原型验证与采纳率复盘', pct: 68, note: '精工数智 FDE 岗强调上线采纳率与业务指标追踪，建议补充量化案例', refId: 'job-02' },
            { name: '装备制造大模型方案撰写与 POC 演示', pct: 64, note: '星辰智能装备看重高层宣讲与 POC 交接，建议沉淀标准方案框架', refId: 'job-05' }
          ]
        },
        {
          title: '重点差距项',
          sub: '待补强',
          tone: 'state-amber',
          barColor: '#b37a24',
          items: [
            { name: '企业级知识库检索配置与工单诊断调优', pct: 40, note: '精工数智与启航数科明确要求知识库配置与工作流迭代实操', refId: 'job-02' },
            { name: 'B 端工业软件排产产品规划经验', pct: 36, note: '云帆工业软件偏好 3 年以上工业软件产品规划与交互方案背景', refId: 'job-03' }
          ]
        }
      ];

      function computeKbMatch(job, rawQuery) {
        const q = rawQuery.trim().toLowerCase();
        if (!q) {
          return {
            matched: true,
            rank: job.period === 'history' ? 2 : 1,
            label: job.period === 'history' ? '历史参考' : '近期快照',
            isStrong: false,
            reason: job.period === 'history'
              ? '来自已归档历史快照，可用于对照岗位画像与历史要求（非当前在招）。'
              : '来自近期评估入库快照，可直接核对 JD 原文依据或对照相似岗位。'
          };
        }
        const tokens = q.split(/[\s、，,\/]+/).filter(Boolean);
        let hits = [];
        let score = 0;
        const titleCo = `${job.company} ${job.title}`.toLowerCase();
        const citySrc = `${job.city} ${job.source}`.toLowerCase();
        const body = `${job.fullJd || ''} ${(JOB_TAGS[job.id] || []).join(' ')}`.toLowerCase();

        tokens.forEach(tk => {
          if (titleCo.includes(tk)) { score += 3; hits.push('岗位名称'); }
          if (citySrc.includes(tk)) { score += 2; hits.push('城市/来源'); }
          if (body.includes(tk)) { score += 2; hits.push('JD 原文'); }
        });

        if (score === 0) return { matched: false, rank: 0, label: '', isStrong: false, reason: '' };
        const uniqHits = [...new Set(hits)].join('与');
        return {
          matched: true,
          rank: score,
          label: score >= 4 ? '高度相关' : '相关匹配',
          isStrong: score >= 4,
          reason: `在「${uniqHits}」中命中查询词「${rawQuery.trim()}」（本地模拟关键词匹配）。`
        };
      }

      function renderMiniRing(pct, color) {
        const r = 18;
        const c = 2 * Math.PI * r;
        const offset = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
        return `
          <div style="width:46px;height:46px;position:relative;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="46" height="46" viewBox="0 0 46 46" style="transform:rotate(-90deg);">
              <circle cx="23" cy="23" r="${r}" fill="none" stroke="#dce5df" stroke-width="4"></circle>
              <circle cx="23" cy="23" r="${r}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"
                stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"></circle>
            </svg>
            <span style="position:absolute;font-size:12px;font-weight:700;color:${color};">${pct}%</span>
          </div>`;
      }

      function isOutOfScopeKbQuery(q) {
        const t = (q || '').trim();
        if (!t) return false;
        return /(天气|股票|新闻|写周报|翻译|菜谱|汇率|电影|旅游)/.test(t);
      }

      function renderKnowledgeBase() {
        if (state.kbEvalOpen) return renderKbEvalP03();
        const isReadonly = state.kbPermission === 'readonly';
        const kbJobs = MOCK_JOBS.filter(j => j.inKB);
        const dynamicCaps = buildDynamicCapabilities(kbJobs);
        const ragDegraded = (state.kbStatus === 'empty' || state.kbStatus === 'error');
        const kbMeta = {
          empty: { label: '未建立', color: '#6b7a70', mode: '关键词降级', fill: '#8b9992', width: '6%' },
          building: { label: `构建中 ${state.kbBuildProgress}%`, color: '#1f4d7a', mode: '关键词降级', fill: '#1f4d7a', width: `${state.kbBuildProgress}%` },
          ready: { label: '可正常使用', color: '#277059', mode: '本地模拟检索', fill: '#215743', width: '100%' },
          error: { label: '索引故障', color: '#b42318', mode: '关键词降级', fill: '#b42318', width: '100%' }
        }[state.kbStatus];

        const hasQuery = state.kbQuery.trim().length > 0;
        const outOfScope = isOutOfScopeKbQuery(state.kbQuery);
        const matchedEntries = (state.kbStatus === 'empty' || outOfScope) ? [] : kbJobs
          .map(j => ({ job: j, match: computeKbMatch(j, state.kbQuery) }))
          .filter(x => x.match.matched)
          .sort((a, b) => b.match.rank - a.match.rank);

        const selectedEntry = matchedEntries.length > 0
          ? (matchedEntries.find(x => x.job.id === state.kbSelectedId) || matchedEntries[0])
          : null;
        if (selectedEntry) state.kbSelectedId = selectedEntry.job.id;

        const similarPairs = selectedEntry ? computeSimilarJobs(selectedEntry.job, kbJobs) : [];
        const activeCap = dynamicCaps.find(c => c.name === state.kbSelectedSkill) || dynamicCaps[0];

        return `
          <div class="k8-header">
            <h1 class="k8-title">岗位知识库</h1>
            <div class="k13-head-right">
              <span class="k8-status-pill" style="color:${kbMeta.color};">● ${kbMeta.label}</span>
              <span class="k13-head-div"></span>
              <button class="k13-mgmt-link" id="openKbEvalBtn">知识库测评 ›</button>
              <span class="k13-head-div"></span>
              <button class="k13-mgmt-link" id="toggleKbMaintBtn">${state.kbMaintOpen ? '收起管理 ▴' : '知识库管理 ›'}</button>
            </div>
          </div>

          ${ragDegraded || state.kbStatus === 'building' ? `
            <section class="agent-band ${state.kbStatus === 'error' ? 'tone-red' : 'tone-amber'}" style="margin-bottom:13px;">
              <div class="agent-band-row">
                <span class="agent-band-title">
                  ${state.kbStatus === 'error' ? '索引异常 · 当前已自动降级为本地关键词匹配' : (state.kbStatus === 'building' ? `正在构建增量索引（${state.kbBuildProgress}%）· 期间使用关键词匹配` : '尚未建立知识库索引 · 建立后启用检索')}
                </span>
                <button class="btn btn-primary btn-sm" data-kb-act="update" ${isReadonly || state.kbStatus === 'building' ? 'disabled' : ''}>
                  ${state.kbStatus === 'error' ? '重建索引' : (state.kbStatus === 'empty' ? '立即建立索引' : '构建中…')}
                </button>
              </div>
            </section>
          ` : ''}

          ${state.kbMaintOpen ? `
            <section class="kb-maint-panel">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
                <strong style="font-size:14.5px;">知识库管理与索引维护（本地模拟）</strong>
                <div class="btn-group">
                  <button class="btn btn-primary btn-sm" data-kb-act="update" ${isReadonly || state.kbStatus === 'building' ? 'disabled' : ''}>
                    ${state.kbStatus === 'empty' ? '建立索引' : (state.kbStatus === 'error' ? '重建索引' : '执行增量更新')}
                  </button>
                  ${isReadonly ? `<span class="state-inline state-amber">只读权限已锁定</span>` : ''}
                </div>
              </div>
              <div class="open-kpi-grid" style="margin-top:0;">
                <div class="open-kpi-cell">
                  <div class="open-kpi-label">已入库快照</div>
                  <div class="open-kpi-val">${state.kbStatus === 'empty' ? '0' : kbJobs.length}</div>
                </div>
                <div class="open-kpi-cell">
                  <div class="open-kpi-label">来源构成</div>
                  <div class="open-kpi-val" style="font-size:18px;padding-top:6px;">归档 7 + 评估 4</div>
                </div>
                <div class="open-kpi-cell">
                  <div class="open-kpi-label">最近更新</div>
                  <div class="open-kpi-val" style="font-size:19px;padding-top:5px;">${state.kbStatus === 'empty' ? '未构建' : '12-13 18:05'}</div>
                </div>
                <div class="open-kpi-cell">
                  <div class="open-kpi-label">检索模式</div>
                  <div class="open-kpi-val" style="font-size:18px;padding-top:6px;">${kbMeta.mode}</div>
                </div>
              </div>
              <div class="health-track"><div class="health-fill" style="width:${kbMeta.width};background:${kbMeta.fill};"></div></div>
            </section>
          ` : ''}

          <!-- K13 Approved Top Soft-Green Panel (K10 Layout + K9 Wording, No White Boxes, No Redundant Heading) -->
          <section class="k13-hero">
            <div>
              <div class="k13-search-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#587363" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
                <input id="kbMainSearchInput" value="${esc(state.kbQuery)}" placeholder="输入岗位、城市或技能，例如：苏州 工业 AI" />
                ${hasQuery ? `<button class="btn-link" id="kbClearQueryBtn" style="font-size:12.5px;padding:0 6px;">清空</button>` : ''}
                <button class="k13-search-btn" id="kbDoSearchBtn">搜索</button>
              </div>
              <div class="k13-hint">仅搜索历史岗位，不查询实时招聘信息</div>
            </div>

            <div class="k13-hero-div"></div>

            <div class="k13-cap-grid">
              <button class="k13-cap-entry" data-kb-preset="search:苏州 工业 AI">
                <span class="k13-cap-ico" style="background:#dceee3;color:#277059;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
                </span>
                <div style="min-width:0;">
                  <div class="k13-cap-title" style="color:#277059;">搜索历史岗位</div>
                  <div class="k13-cap-ex">苏州有哪些工业 AI 岗位？</div>
                </div>
              </button>
              <button class="k13-cap-entry" data-kb-preset="search:FDE">
                <span class="k13-cap-ico" style="background:#d9ecee;color:#28737b;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="7" height="16" rx="1.5"></rect><rect x="14" y="4" width="7" height="16" rx="1.5"></rect></svg>
                </span>
                <div style="min-width:0;">
                  <div class="k13-cap-title" style="color:#28737b;">查找相似岗位</div>
                  <div class="k13-cap-ex">有哪些与 FDE 类似的岗位？</div>
                </div>
              </button>
              <button class="k13-cap-entry" data-kb-preset="skills:">
                <span class="k13-cap-ico" style="background:#dde8f4;color:#3b6992;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M12 20V4M20 20v-7"></path></svg>
                </span>
                <div style="min-width:0;">
                  <div class="k13-cap-title" style="color:#3b6992;">了解岗位要求</div>
                  <div class="k13-cap-ex">AI 实施岗需要哪些技能？</div>
                </div>
              </button>
              <button class="k13-cap-entry" data-kb-preset="gap:">
                <span class="k13-cap-ico" style="background:#f2eadc;color:#8e6837;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><path d="M12 8v4l3 2"></path></svg>
                </span>
                <div style="min-width:0;">
                  <div class="k13-cap-title" style="color:#8e6837;">分析我的能力差距</div>
                  <div class="k13-cap-ex">我距离目标岗位还缺什么？</div>
                </div>
              </button>
            </div>
          </section>

          <!-- Main Unified White Card -->
          <section class="k8-main-card">
            <div class="k8-tabs-row">
              <div class="k8-tabs" role="tablist">
                <button class="k8-tab ${state.kbTab === 'search' ? 'active' : ''}" data-kb-tab="search">岗位搜索</button>
                <button class="k8-tab ${state.kbTab === 'skills' ? 'active' : ''}" data-kb-tab="skills">岗位能力要求</button>
                <button class="k8-tab ${state.kbTab === 'gap' ? 'active' : ''}" data-kb-tab="gap">个人能力差距</button>
              </div>
              
            </div>

            ${state.kbTab === 'search' ? `
              <div class="k8-split">
                <div class="k8-list-pane">
                  
                  ${state.kbStatus === 'empty' ? `
                    <div class="empty-box" style="height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 16px;">
                      <div style="font-weight:700;color:#293732;margin-bottom:6px;">知识库索引尚未建立</div>
                      <div class="muted">请点击上方「立即建立索引」后再执行岗位检索。</div>
                    </div>
                  ` : outOfScope ? `
                    <div class="empty-box" style="height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 16px;">
                      <div style="font-weight:700;color:#293732;margin-bottom:6px;">超出岗位知识库范围 · 无证据拒答</div>
                      <div class="muted" style="margin-bottom:12px;">知识库仅支持基于已收录岗位快照与个人资料检索，不提供实时资讯或通用百科问答。</div>
                      <button class="btn btn-secondary btn-sm" id="kbClearQueryBtn">返回已收录岗位</button>
                    </div>
                  ` : matchedEntries.length === 0 ? `
                    <div class="empty-box" style="height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 16px;">
                      <div style="font-weight:700;color:#293732;margin-bottom:6px;">未找到与「${esc(state.kbQuery.trim())}」匹配的岗位</div>
                      <div class="muted" style="margin-bottom:12px;">可尝试缩短关键词（如「苏州」「FDE」「MES」），或点击上方四类引导。</div>
                      <button class="btn btn-secondary btn-sm" id="kbClearQueryBtn">恢复全部快照</button>
                    </div>
                  ` : matchedEntries.map(({ job: j }) => {
                    const salMissing = !j.salary || j.salary === '面议' || j.salary === '薪资未注明';
                    const salText = salMissing ? '薪资未注明' : j.salary.replace('-', '–');
                    return `
                      <button class="k8-job-row ${selectedEntry && selectedEntry.job.id === j.id ? 'selected' : ''}" data-kb-select="${j.id}">
                        <div style="min-width:0;">
                          <div class="k8-job-co">${esc(j.company)}</div>
                          <div class="k8-job-ti" style="color:var(--job-title-green);">${esc(j.title)}</div>
                        </div>
                        <div class="k8-job-sep"></div>
                        <div style="min-width:0;">
                          <div class="k8-job-city">${esc(j.city)}</div>
                          <div class="k8-job-sal ${salMissing ? 'is-missing' : ''}">${salText}</div>
                        </div>
                      </button>`;
                  }).join('')}
                </div>

                <div class="k8-detail-pane">
                  ${selectedEntry ? `
                    <div class="k8-detail-head">
                      <div style="min-width:0;">
                        <div class="k8-detail-title" style="color:var(--job-title-green);">${esc(selectedEntry.job.title)}</div>
                        <div class="k8-detail-sub">
                          <span class="r6-co" style="font-weight:600;">${esc(selectedEntry.job.company)}</span> · ${esc(selectedEntry.job.city)} ·
                          <span class="${(!selectedEntry.job.salary || selectedEntry.job.salary === '面议') ? 'muted' : 'r6-sal'}">${(!selectedEntry.job.salary || selectedEntry.job.salary === '面议') ? '薪资未注明' : selectedEntry.job.salary.replace('-', '–')}</span>
                        </div>
                      </div>
                      <button class="k8-raw-btn" data-readonly-job="${selectedEntry.job.id}">查看原文 ›</button>
                    </div>

                    <div>
                      <div class="k8-sec-title"><span>相关依据</span></div>
                      <div class="k8-rel-box">${esc(selectedEntry.match.reason)}</div>
                    </div>

                    <div>
                      <div class="k8-sec-title">
                        <span>JD 原文依据</span>
                        <span class="muted" style="font-size:12px;font-weight:500;">${selectedEntry.job.source} · 快照 ${selectedEntry.job.snapshotDate} · ${selectedEntry.job.period === 'history' ? '历史快照' : '在招状态以原平台为准'}</span>
                      </div>
                      <div class="k8-quote-box">${esc(getVerbatimEvidence(selectedEntry.job))}</div>
                    </div>

                    <div>
                      <div class="k8-sec-title"><span>相似岗位对照</span></div>
                      <div class="k8-sim-grid">
                        ${similarPairs.slice(0, 2).map(({ job: sim, shared, uniqueToJ }) => `
                          <div class="k8-sim-card">
                            <div class="k8-sim-title" style="color:var(--job-title-green);">${esc(sim.title)}</div>
                            <div class="k8-sim-head">
                              <span class="k8-sim-sub">${esc(sim.company)} · ${esc(sim.city)}</span>
                              <button class="btn-link" data-readonly-job="${sim.id}" style="font-size:12.5px;color:#30724e;">原文 ›</button>
                            </div>
                            <div class="k8-sim-line"><span>共同点</span>${shared.length ? shared.slice(0, 3).join('、') : '制造场景、项目实施'}</div>
                            <div class="k8-sim-line"><span>差异点</span>${uniqueToJ.slice(0, 2).join('、') || '岗位职责侧重不同'}</div>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : `
                    <div class="empty-box" style="margin:auto 0;">
                      <div style="font-weight:600;color:#293732;margin-bottom:6px;">右侧暂无可展示岗位</div>
                      <div class="muted">请先建立索引或调整检索词后查看岗位详情与相似对照。</div>
                    </div>
                  `}
                </div>
              </div>
            ` : state.kbTab === 'skills' ? `
              <!-- K12 Approved Tab 2: Clean Inline 提及 X/Y (15px normal weight, no redundant sentence/bar) -->
              <div style="padding:18px 20px;">
                <section class="kb-split" style="border:none;background:transparent;">
                  <div class="kb-list-col">
                    <div class="kb-section-label" style="padding:0 12px;">
                      <span>能力频率排行（共 ${kbJobs.length} 份快照）</span>
                      <span>提及份数</span>
                    </div>
                    ${dynamicCaps.map(cap => `
                      <button class="cap-bar-row ${activeCap.name === cap.name ? 'selected' : ''}" data-kb-skill="${esc(cap.name)}">
                        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">
                          <span style="font-size:14px;font-weight:600;color:var(--text-primary);">${esc(cap.name)}</span>
                          <span style="font-size:13.5px;font-weight:650;color:var(--job-title-green);font-variant-numeric:tabular-nums;">${cap.count} / ${kbJobs.length}</span>
                        </div>
                        <div class="cap-bar-track"><div class="cap-bar-fill" style="width:${cap.pct}%;"></div></div>
                      </button>
                    `).join('')}
                  </div>

                  <div class="kb-inspector">
                    <div class="k12-cap-head">
                      <div style="font-size:17px;font-weight:700;color:#17211c;">${esc(activeCap.name)}</div>
                      <div class="k12-cap-mention">提及 ${activeCap.count}/${kbJobs.length}</div>
                    </div>
                    <div>
                      <div class="kb-section-label"><span>来源 JD 原文引用</span><span>点击查看完整快照</span></div>
                      <div style="display:flex;flex-direction:column;gap:10px;">
                        ${activeCap.quotes.map(qItem => {
                          const job = MOCK_JOBS.find(x => x.id === qItem.jobId);
                          if (!job) return '';
                          return `
                            <div class="kb-evidence-block">
                              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;">
                                <span style="font-size:13.5px;"><span class="r6-co">${esc(job.company)}</span> · <span class="r6-ti">${esc(job.title)}</span></span>
                                <button class="btn-link" data-readonly-job="${job.id}" style="font-size:12.5px;">${job.snapshotDate.slice(5)} 原文 ›</button>
                              </div>
                              <div style="color:var(--text-secondary);">“${esc(qItem.quote)}”</div>
                            </div>`;
                        }).join('')}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            ` : `
              <!-- Protected Tab 3 Layout -->
              <div style="padding:18px 20px;">
                ${(() => {
                  const gAdv = KB_GAP_GROUPS[0];
                  const gMid = KB_GAP_GROUPS[1];
                  const gGap = KB_GAP_GROUPS[2];
                  return `
                    <div class="profile-strip" style="margin-top:0;margin-bottom:14px;">
                      <div>
                        <strong>参照个人资料：</strong>
                        ${esc(state.profileBg)} · 目标：${esc(state.profileTargets)}
                      </div>
                      <span class="muted">基于 ${kbJobs.length} 份样例岗位 · 非真实 AI 评测</span>
                    </div>

                    <div class="gap-kpi-band">
                      <div class="gap-kpi-cell" style="text-align:center;">
                        <div class="muted">已具备优势</div>
                        <div class="gap-kpi-num" style="color:var(--job-title-green);">${gAdv.items.length} <span style="font-size:14px;font-weight:600;color:var(--text-muted);">项</span></div>
                        <div class="muted" style="font-size:12.5px;">制造现场改善与跨团队交付</div>
                      </div>
                      <div class="gap-kpi-cell" style="text-align:center;">
                        <div class="muted">可快速衔接</div>
                        <div class="gap-kpi-num" style="color:var(--kpi-blue);">${gMid.items.length} <span style="font-size:14px;font-weight:600;color:var(--text-muted);">项</span></div>
                        <div class="muted" style="font-size:12.5px;">原型验证复盘与方案演示</div>
                      </div>
                      <div class="gap-kpi-cell" style="text-align:center;">
                        <div class="muted">重点差距项</div>
                        <div class="gap-kpi-num" style="color:var(--kpi-warm);">${gGap.items.length} <span style="font-size:14px;font-weight:600;color:var(--text-muted);">项</span></div>
                        <div class="muted" style="font-size:12.5px;">建议优先补齐项目案例与话术准备</div>
                      </div>
                    </div>

                    <div class="kb-section-label" style="margin-bottom:10px;">
                      <span>重点差距项</span>
                      <span class="muted">点击来源 JD 核对原文要求</span>
                    </div>
                    <div class="gap-focus-grid">
                      ${gGap.items.map((it, idx) => {
                        const refJob = MOCK_JOBS.find(x => x.id === it.refId);
                        const kws = idx === 0 ? ['知识库检索', '工单诊断', '工作流调优'] : ['工业软件规划', '排产交互', '产品路线'];
                        return `
                          <div class="gap-focus-card">
                            <div class="gap-focus-head">
                              <span class="gap-focus-ico" aria-hidden="true">
                                ${idx === 0
                                  ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.35-4.35"></path><path d="M11 8v6M8 11h6"></path></svg>'
                                  : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="14" rx="2"></rect><path d="M8 20h8M12 18v2"></path></svg>'}
                              </span>
                              <div style="min-width:0;flex:1;">
                                <div style="font-size:15px;font-weight:700;color:var(--text-primary);">${esc(it.name)}</div>
                                <div class="muted" style="font-size:12.5px;margin-top:3px;line-height:1.5;">${esc(it.note)}</div>
                              </div>
                            </div>
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid var(--border-subtle);flex-wrap:wrap;">
                              <div class="gap-kw-row">${kws.map(k => `<span class="gap-kw-tag">${k}</span>`).join('')}</div>
                              ${refJob ? `<button class="btn-link" data-readonly-job="${refJob.id}" style="font-size:12.5px;">来源 JD ›</button>` : ''}
                            </div>
                          </div>`;
                      }).join('')}
                    </div>

                    <div class="gap-light-split">
                      ${[gAdv, gMid].map(grp => `
                        <div class="gap-light-panel">
                          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                            <span class="state-inline ${grp.tone}" style="font-size:14px;font-weight:700;">${grp.title} (${grp.items.length})</span>
                            <span class="muted" style="font-size:12px;">${grp.sub}</span>
                          </div>
                          ${grp.items.map(it => {
                            const refJob = MOCK_JOBS.find(x => x.id === it.refId);
                            return `
                              <div class="gap-light-item">
                                <div style="min-width:0;">
                                  <div style="font-size:14px;font-weight:650;color:var(--text-primary);">${esc(it.name)}</div>
                                  <div class="muted" style="font-size:12.5px;margin-top:2px;line-height:1.5;">${esc(it.note)}</div>
                                </div>
                                ${refJob ? `<button class="btn-link" data-readonly-job="${refJob.id}" style="font-size:12.5px;flex-shrink:0;">来源 JD ›</button>` : ''}
                              </div>`;
                          }).join('')}
                        </div>
                      `).join('')}
                    </div>
                  `;
                })()}
              </div>
            `}
          </section>
        `;
      }

      /* ==================== MODALS & DRAWERS (D3 APPROVED DUAL JOB MODAL) ==================== */
      function openDualJobModal(jobId, highlightEvidence, mode, selectedVersion) {
        const job = findAnyJob(jobId);
        if (!job) return;
        const resolvedMode = mode || ((state.activeNav === 'comm' || state.activeNav === 'kb' || state.activeNav === 'history' || (state.activeNav === 'settings' && state.settingsTab === 'history')) ? 'readonly' : 'eval');
        state.dualModalContext = resolvedMode;
        state.dualModalJobId = job.id;
        state.dualModalHighlight = !!highlightEvidence;

        const versions = job.historyVersions || [];
        const currentVer = versions[0] || '';
        const snapMap = JOB_HISTORY_SNAPSHOTS[job.id] || {};
        const activeVer = (selectedVersion && (selectedVersion === currentVer || snapMap[selectedVersion])) ? selectedVersion : currentVer;
        state.dualModalVersion = activeVer;

        const viewSnap = (activeVer && activeVer !== currentVer && snapMap[activeVer]) ? snapMap[activeVer] : job;
        const isHistSnap = viewSnap !== job;
        const d = state.decisions[job.id];

        document.getElementById('dualTitle').innerHTML = `<span class="r6-ti" style="font-size:18px;">${esc(job.title)}</span>`;
        document.getElementById('dualSubtitle').innerHTML = `<span class="r6-co">${esc(job.company)}</span> &nbsp; <span class="r6-sal">${esc(job.salary)}</span> &nbsp; ${esc(job.city)} · ${esc(job.source)} · ${esc(job.scale || '未知')}`;

        document.getElementById('dualLeft').innerHTML = `
          <div class="d3-score-card">
            <div style="display:flex;align-items:center;gap:12px;">
              ${renderScoreRing(viewSnap.score)}
              <div>
                <div style="font-weight:750;font-size:16px;color:#277059;">${esc(viewSnap.fit || '未评估')}</div>
                <div class="muted" style="font-size:12.5px;">${esc(viewSnap.evalDate || '直接导入快照')}${isHistSnap ? ' · 历史版本' : ''}</div>
              </div>
            </div>
            ${versions.length ? `
              <select class="select" id="d3VersionSelect" data-d3-job="${esc(job.id)}" style="width:auto;padding:5px 28px 5px 10px;font-size:12.5px;" aria-label="评估版本">
                ${versions.map((v, idx) => {
                  const hasData = idx === 0 || !!snapMap[v];
                  const m = String(v).match(/eval-(\d{2})(\d{2})/);
                  const isCur = idx === 0 || String(v).includes('当前');
                  const humanLbl = m
                    ? `${m[1]}-${m[2]} ${isCur ? '评估（当前）' : '历史评估'}`
                    : (v === '待生成' ? '暂无评估' : v);
                  return `<option value="${esc(v)}" ${activeVer === v ? 'selected' : ''} ${!hasData ? 'disabled' : ''}>${esc(humanLbl)}${!hasData ? '（暂无快照）' : ''}</option>`;
                }).join('')}
              </select>
            ` : ''}
          </div>
          <div class="d3-sec-block">
            <div class="d3-sec-title">岗位关键信息</div>
            <ul class="d3-list">${(viewSnap.confirmedFacts || ['暂无结构化记录，请以右侧 JD 原文为准']).map(f => `<li><span class="d3-ico-ok"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span><span>${esc(f)}</span></li>`).join('')}</ul>
          </div>
          <div class="d3-sec-block">
            <div class="d3-sec-title is-warn">需要进一步确认</div>
            <ul class="d3-list">${(viewSnap.semanticClues || ['建议沟通时确认团队规模与具体汇报关系']).map(c => `<li><span class="d3-dot-warn"></span><span>${esc(c)}</span></li>`).join('')}</ul>
          </div>
        `;

        const rawJd = viewSnap.fullJd || job.fullJd || '';
        const jdRendered = (!isHistSnap && highlightEvidence && job.jdHighlight)
          ? esc(rawJd).replace(esc(job.jdHighlight), `<span class="jd-highlight">${esc(job.jdHighlight)}</span>`)
          : esc(rawJd);

        document.getElementById('dualRight').innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <strong style="font-size:14.5px;color:#17211c;">岗位描述（JD 原文）</strong>
            <span class="muted">快照 ${esc(viewSnap.snapshotDate || '本地归档')}（历史 ≠ 在招）</span>
          </div>
          <div class="jd-text">${jdRendered}</div>
        `;

        if (resolvedMode === 'readonly') {
          document.getElementById('dualFooter').innerHTML = `
            <span class="muted">仅查看岗位快照，沟通名单请在「岗位评估」中调整</span>
            
          `;
        } else {
          document.getElementById('dualFooter').innerHTML = `
            <span class="muted">跨页保留选择，默认不选中任何岗位</span>
            <div class="decision-pills">
              <button class="dec-btn ${d === 'skip' ? 'is-skip' : ''}" data-modal-decide="${job.id}:skip">跳过</button>
              <button class="dec-btn ${d === 'advance' ? 'is-advance' : ''}" data-modal-decide="${job.id}:advance">拟沟通</button>
            </div>
          `;
        }

        document.getElementById('dualModalOverlay').classList.add('open');
      }

      function closeDualModal() { document.getElementById('dualModalOverlay').classList.remove('open'); }
      function openDrawer(t, sub, body, foot) {
        document.getElementById('drawerTitle').textContent = t;
        document.getElementById('drawerSubtitle').textContent = sub || '';
        document.getElementById('drawerBody').innerHTML = body;
        document.getElementById('drawerFooter').innerHTML = foot || ''; document.getElementById('closeDrawerBtn').hidden=!!document.querySelector('#drawerFooter #drawerCloseInline');
        document.getElementById('drawerOverlay').classList.add('open');
      }
      function closeDrawer() { state.activeDrawer = null; document.getElementById('drawerOverlay').classList.remove('open'); }
      function isBossScopeLocked() {
        return ['running', 'paused', 'error'].includes(state.bossEngineStatus);
      }
      function isZlScopeLocked() {
        return ['running', 'paused', 'error', 'pending_web'].includes(state.zhilianEngineStatus);
      }
      function canRegenBossCode() {
        return !state.bossBoundTab && !isBossScopeLocked();
      }
      function canRegenZlCode() {
        return !state.zhilianBoundTab && !isZlScopeLocked();
      }
      function nextSimPairCode(prefix, current) {
        let next = prefix + Math.floor(1000 + Math.random() * 9000);
        if (next === current) next = prefix + ((parseInt(current.slice(-4), 10) || 1000) % 8999 + 1001);
        return next;
      }
      function copySimulatedPairCode(platform, code) {
        const isBoss = platform === 'boss';
        const setHint = (msg, isErr) => {
          if (isBoss) { state.bossCopyHint = msg; state.bossCopyErr = !!isErr; }
          else { state.zhilianCopyHint = msg; state.zhilianCopyErr = !!isErr; }
          if (state.activeDrawer === (isBoss ? 'boss-pair' : 'zl-pair')) {
            if (isBoss) openBossPairDrawer(); else openZlPairDrawer();
          }
        };
        if (typeof navigator === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
          const msg = `当前环境不支持自动写入剪贴板，请手动复制模拟连接码：${code}`;
          setHint(msg, true);
          showToast(msg);
          return;
        }
        try {
          Promise.resolve(navigator.clipboard.writeText(code)).then(() => {
            const msg = `已复制当前模拟连接码：${code}（未更换连接码）`;
            setHint(msg, false);
            showToast(msg);
          }).catch(() => {
            const msg = `剪贴板复制失败，请手动选中复制模拟连接码：${code}`;
            setHint(msg, true);
            showToast(msg);
          });
        } catch (err) {
          const msg = `剪贴板复制失败，请手动选中复制模拟连接码：${code}`;
          setHint(msg, true);
          showToast(msg);
        }
      }
      function openBossPairDrawer() {
        state.activeDrawer = 'boss-pair';
        const allowRegen = canRegenBossCode();
        openDrawer('BOSS 小号扩展配对与绑定', '连接与任务状态独立于智联岗探（模拟配对逻辑）',
          `<div class="settings-sheet">
            <div class="settings-row" style="align-items:flex-start;">
              <div>
                <div class="settings-row-title">演示连接码</div>
                <div class="settings-row-desc">用于本地扩展首次配对（非真实配对码）</div>
                <div style="margin-top:6px;"><span class="cutoff-id" id="bossPairCodeText">${esc(state.bossPairCode)}</span></div>
                ${!allowRegen ? '<div class="settings-row-desc" style="margin-top:5px;color:#8a6220;">当前已绑定小号或存在未结束轮次，禁止直接换码以免中断会话</div>' : ''}
                ${state.bossCopyHint ? `<div class="settings-row-desc" id="bossCopyFeedback" style="margin-top:5px;color:${state.bossCopyErr ? '#b42318' : '#1f7a4c'};">${esc(state.bossCopyHint)}</div>` : ''}
              </div>
              <div class="btn-group" style="flex-shrink:0;">
                <button class="btn btn-secondary btn-sm" data-boss-act="copy-code">复制连接码</button>
                <button class="btn btn-ghost btn-sm" data-boss-act="regen-code" ${!allowRegen ? 'disabled' : ''}>重新生成</button>
              </div>
            </div>
            <div class="settings-row"><div><div class="settings-row-title">扩展配对状态</div><div class="settings-row-desc">${state.bossPaired ? '扩展已配对（可绑定小号标签）' : '尚未配对 · 请先复制连接码并点击「检查连接」'}</div></div><button class="btn btn-secondary btn-sm" data-boss-act="check">${state.bossPaired ? '重新检查' : '检查连接'}</button></div>
            <div class="settings-row"><div><div class="settings-row-title">小号搜索标签页</div><div class="settings-row-desc">${state.bossBoundTab ? '已绑定当前 BOSS 小号标签' : '未绑定小号标签'}</div></div><button class="btn btn-soft btn-sm" data-boss-act="bind" ${!state.bossPaired ? 'disabled' : ''}>${state.bossBoundTab ? '重新绑定' : '绑定当前小号'}</button></div>
          </div>`,
          `<button class="btn btn-secondary btn-sm" data-boss-act="check">检查连接</button><button class="btn btn-primary btn-sm" id="drawerCloseInline">完成</button>`);
      }
      function openZlPairDrawer() {
        state.activeDrawer = 'zl-pair';
        const allowRegen = canRegenZlCode();
        openDrawer('智联独立配对与搜索页绑定', '连接与任务状态独立于 BOSS 小号岗探（模拟配对逻辑）',
          `<div class="settings-sheet">
            <div class="settings-row" style="align-items:flex-start;">
              <div>
                <div class="settings-row-title">智联独立连接码</div>
                <div class="settings-row-desc">仅用于智联职位搜索页握手（非真实配对码）</div>
                <div style="margin-top:6px;"><span class="cutoff-id" id="zlPairCodeText">${esc(state.zhilianPairCode)}</span></div>
                ${!allowRegen ? '<div class="settings-row-desc" style="margin-top:5px;color:#8a6220;">当前已绑定搜索页或存在未结束轮次，禁止直接换码以免中断会话</div>' : ''}
                ${state.zhilianCopyHint ? `<div class="settings-row-desc" id="zlCopyFeedback" style="margin-top:5px;color:${state.zhilianCopyErr ? '#b42318' : '#1f7a4c'};">${esc(state.zhilianCopyHint)}</div>` : ''}
              </div>
              <div class="btn-group" style="flex-shrink:0;">
                <button class="btn btn-secondary btn-sm" data-zl-act="copy-code">复制连接码</button>
                <button class="btn btn-ghost btn-sm" data-zl-act="regen-code" ${!allowRegen ? 'disabled' : ''}>重新生成</button>
              </div>
            </div>
            <div class="settings-row"><div><div class="settings-row-title">登录与配对</div><div class="settings-row-desc">${state.zhilianPaired ? '已登录并配对（可绑定职位搜索页）' : '尚未配对 · 请先复制连接码并点击「完成独立配对」'}</div></div><button class="btn btn-secondary btn-sm" data-zl-act="pair">${state.zhilianPaired ? '重新核验配对' : '完成独立配对'}</button></div>
            <div class="settings-row"><div><div class="settings-row-title">职位搜索标签页</div><div class="settings-row-desc">${state.zhilianBoundTab ? '已绑定智联职位搜索标签' : '未绑定搜索页'}</div></div><button class="btn btn-soft btn-sm" data-zl-act="bind" ${!state.zhilianPaired ? 'disabled' : ''}>${state.zhilianBoundTab ? '重新绑定' : '绑定搜索标签'}</button></div>
          </div>`,
          `<button class="btn btn-secondary btn-sm" data-zl-act="verify-page" ${!state.zhilianPaired ? 'disabled' : ''}>核对当前页面</button><button class="btn btn-primary btn-sm" id="drawerCloseInline">完成</button>`);
      }
      function openConfirm(t, body, foot) {
        document.getElementById('confirmTitle').textContent = t;
        document.getElementById('confirmBody').innerHTML = body;
        document.getElementById('confirmFooter').innerHTML = foot || '';
        document.getElementById('closeConfirmHeaderBtn').hidden=!!document.querySelector('#confirmFooter #closeConfirmBtn');
        document.getElementById('confirmOverlay').classList.add('open');
      }
      function closeConfirm() { document.getElementById('confirmOverlay').classList.remove('open'); }

      function openSpecDrawer() {
        openDrawer(
          'V1.9-Gemini 整体精修与待核清单',
          '以 V1.8 为功能基线、V1.5 为局部视觉参考 · 独立精修（不复用已否决的 GPT V1.9）',
          `<div style="display:flex;flex-direction:column;gap:16px;">
            <div>
              <div class="section-kicker">一、V1.9-Gemini 核心精修项</div>
              <ul class="checklist">
                <li><strong>首页五阶段与输入区：</strong>非全宽一体化命令输入条告别白色超长条；五阶段采用协调适度饱和的多色调卡片，在深绿背景上清晰可读、不扎眼不淹没；人工拍板暖铜沙色适度突出；移除侧栏常驻入口重叠描边。</li>
                <li><strong>收藏管理：</strong>顶部按约 1/2 采集、1/4 导出、1/4 排除组织，导出与排除突出真实大数字，保留完整截止机制与跨平台排重。</li>
                <li><strong>双岗探（BOSS/智联）：</strong>采用认可的顶部轻状态条 + 上半区左白范围/右淡绿运行大数字 + 下半区全宽明细布局；低频配对收入抽屉；未连接态绝不伪造覆盖与时间。</li>
                <li><strong>沟通助手方案 C：</strong>单一连续外部轮廓 + 左浅/中白/右读三栏层次；编辑框自然收束贴近操作按钮，右栏长 JD 独立滚动；模型/思考强度/版本/规则核验（模拟）与空态齐全。</li>
                <li><strong>岗位评估与知识库：</strong>评估列表岗位名优先、薪资独立对齐、压缩筛选栏；知识库三子页各具协调视觉表达（并排对照卡、横向频次排行+样本大数字、动态三类大数字+重点差距图文卡）。</li>
                <li><strong>历史与资料设置：</strong>补齐历史真实搜索/月份/排序交互，资料设置改为紧凑双栏；演示区支持对比「独立原入口（安全基线）」与「三标签合并候选」。</li>
              </ul>
            </div>
            <div>
              <div class="section-kicker">二、未验证与边界说明</div>
              <ul class="checklist">
                <li>当前全部数据、连接状态、规则核验与导出均为离线合成模拟，未接入真实模型或招聘平台。</li>
                <li>资料与设置生产全量项、真实扩展连接与三视口实机浏览器视觉终验仍待本地核实与作者确认。</li>
              </ul>
            </div>
          </div>`,
          `<button class="btn btn-primary btn-sm" id="drawerCloseInline">关闭</button>`
        );
      }

      /* ==================== RENDER ==================== */
      function render() {
        syncSidebar();
        renderProtoPopover();

        const root = document.getElementById('viewRoot');
        const newGuidePage = root.dataset.jpRenderedNav && root.dataset.jpRenderedNav !== state.activeNav && document.body.dataset.jpGuideActive === 'true';
        root.dataset.jpRenderedNav = state.activeNav;
        root.classList.toggle('jp-guide-page-enter', !!newGuidePage);
        if (state.activeNav === 'workbench') root.innerHTML = renderWorkbench();
        else if (state.activeNav === 'eval') root.innerHTML = renderEvaluation();
        else if (state.activeNav === 'fav') root.innerHTML = renderFavorites();
        else if (state.activeNav === 'kb') root.innerHTML = renderKnowledgeBase();
        else if (state.activeNav === 'explore') root.innerHTML = renderExplore();
        else if (state.activeNav === 'comm') root.innerHTML = renderComm();
        else if (state.activeNav === 'history') root.innerHTML = renderHistory();
        else if (state.activeNav === 'settings') root.innerHTML = renderProfileSettings();
        else if (state.activeNav === 'research') root.innerHTML = renderResearchArchive();
        jpFitScoreRings();
        persistAppState();
        renderC9Modal();
        const c6All = document.getElementById('c6SelectAllCheck');
        if (c6All) c6All.indeterminate = (c6All.dataset.indeterminate === '1');
        const b9All = document.getElementById('b9SelectAllCheck');
        if (state.activeNav === 'fav' && state.favTab === 'archives' && b9All) {
          const ids = getFilteredFavorites().map(f => f.id);
          b9All.indeterminate = ids.some(id => state.favSelected[id]) && !ids.every(id => state.favSelected[id]);
        }
      }

      // Selection updates only the affected controls, keeping every row and scroll position stable.
      function updateFavoriteSelectionUI() {
        const rows = [...document.querySelectorAll('#viewRoot [data-b9-row]')];
        const count = rows.filter(row => !!state.favSelected[row.dataset.b9Row]).length;
        for (const row of rows) {
          const selected = !!state.favSelected[row.dataset.b9Row];
          row.classList.toggle('is-selected', selected);
          row.querySelector('[data-b9-pick]').checked = selected;
        }
        const all = document.getElementById('b9SelectAllCheck');
        if (all) { all.checked = rows.length > 0 && count === rows.length; all.indeterminate = count > 0 && count < rows.length; }
        const bar = document.querySelector('#viewRoot .b9-batch-bar');
        if (bar) bar.classList.toggle('is-empty', !count);
        const label = document.getElementById('b9BatchCount');
        if (label) label.textContent = `已选中 ${count} 个岗位`;
        for (const id of ['b9CancelSelBtn','b9ExportSelBtn','b9SyncSelBtn']) {
          const btn = document.getElementById(id); if (btn) btn.disabled = !count;
        }
      }
      // Narrow Agent update: preserve existing workbench DOM, scroll and unchanged controls.
      function renderAgentStatusOnly() {
        const root = document.getElementById('viewRoot');
        const hero = root && root.querySelector('.f10-hero');
        if (state.activeNav !== 'workbench' || !hero) { render(); return; }
        const template = document.createElement('template');
        template.innerHTML = renderWorkbench();
        const oldStages = hero.querySelector('.f10-stages');
        const newStages = template.content.querySelector('.f10-stages');
        const oldBand = root.querySelector('.agent-band');
        const newBand = template.content.querySelector('.agent-band');
        if (!oldStages || !newStages || !oldBand || !newBand) { render(); return; }
        syncSidebar();
        renderProtoPopover();
        oldStages.replaceChildren(...newStages.childNodes);
        oldBand.className = newBand.className;
        oldBand.replaceChildren(...newBand.childNodes);
        oldBand.querySelector('.agent-band-title')?.classList.add('jp-agent-content-enter');
        persistAppState();
      }
      let guidedAgentRunTimer = null;
      let guidedAgentRunVersion = 0;
      let guidedAgentTask = false;
      function invalidateGuidedAgentRun() {
        if (guidedAgentRunTimer !== null) clearTimeout(guidedAgentRunTimer);
        guidedAgentRunTimer = null;
        guidedAgentRunVersion++;
      }
      function startGuidedAgentRun() {
        invalidateGuidedAgentRun();
        const version = guidedAgentRunVersion;
        guidedAgentTask = true;
        guidedAgentRunTimer = setTimeout(function () {
          if (version !== guidedAgentRunVersion || state.agentScenario !== 'running') return;
          guidedAgentRunTimer = null;
          state.agentScenario = 'awaiting_human';
          state.agentPlanExpanded = false;
          if (state.activeNav === 'workbench') renderAgentStatusOnly();
          else renderProtoPopover();
          document.dispatchEvent(new CustomEvent('jp:guided-agent-result'));
        }, 1700);
      }
      /* ==================== EVENTS ==================== */
      document.addEventListener('click', (e) => {
        const favRow = e.target.closest('[data-b9-row]');
        if (favRow && !e.target.closest('button, input, a, label, select, textarea') && !window.getSelection()?.toString()) {
          const id = favRow.dataset.b9Row;
          state.favSelected[id] = !state.favSelected[id];
          updateFavoriteSelectionUI();
          return;
        }
        const t = e.target.closest('button, [data-open-job], [data-readonly-job], [data-evidence-job], [data-comm-select]');
        if (state.favMoreMenuOpen && !e.target.closest('.b16-more-wrap')) { state.favMoreMenuOpen = false; render(); }
        if (!t) return;

        if (t.id === 'protoTriggerBtn') {
          state.protoOpen = !state.protoOpen;
          document.getElementById('protoPopover').classList.toggle('open', state.protoOpen);
          return;
        }
        if (t.id === 'closeProtoPopoverBtn') {
          state.protoOpen = false;
          document.getElementById('protoPopover').classList.remove('open');
          return;
        }
        if (t.id === 'openSpecDrawerBtn') {
          state.protoOpen = false;
          document.getElementById('protoPopover').classList.remove('open');
          openSpecDrawer();
          return;
        }
        if (t.id === 'closeDualBtn') { closeDualModal(); return; }
        if (t.id === 'closeDrawerBtn' || t.id === 'drawerCloseInline') { closeDrawer(); return; }
        if (t.id === 'closeConfirmBtn' || t.id === 'closeConfirmHeaderBtn') { closeConfirm(); return; }

        if (t.id === 'collapseSidebarBtn') {
          state.sidebarCollapsed = !state.sidebarCollapsed;
          syncSidebar();
          persistAppState();
          return;
        }

        if (t.dataset.nav) {
          const targetNav = t.dataset.nav;
          if (targetNav === 'history' && state.navMergeCandidate) {
            state.activeNav = 'settings';
            state.settingsTab = 'history';
          } else {
            state.activeNav = targetNav;
            if (state.activeNav === 'eval') state.evalSubTab = 'list';
          }
          persistAppState();
          if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute(targetNav)) {
            if (window.JobPilotV66Bridge.navigateTo(targetNav)) return;
          }
          render();
          return;
        }

        if (t.dataset.action === 'go-kb-settings') { state.activeNav = 'settings'; persistAppState(); if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute('settings') && window.JobPilotV66Bridge.navigateTo('settings')) return; render(); return; }
        if (t.dataset.action === 'go-fav-exclusions') { state.activeNav = 'fav'; state.favTab = 'exclusions'; persistAppState(); if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute('fav') && window.JobPilotV66Bridge.navigateTo('fav')) return; render(); return; }

        // Hero Quick Chips ONLY fill input box; NEVER silently overwrite custom user input!
        if (t.dataset.chip) {
          const nextChip = t.dataset.chip;
          const inp = document.getElementById('heroPromptInput');
          const curVal = (inp ? inp.value : state.agentInput).trim();
          const isCustom = curVal.length > 0 && !WORKBENCH_PRESET_INPUTS.includes(curVal) && curVal !== nextChip;
          if (isCustom) {
            openConfirm(
              '替换当前自定义目标？',
              `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">
                <div style="margin-bottom:8px;">检测到你已输入自定义目标，快捷目标不会静默覆盖：</div>
                <div style="padding:8px 10px;border-radius:8px;background:#f5f7f6;margin-bottom:8px;"><strong>当前输入：</strong>${esc(curVal)}</div>
                <div style="padding:8px 10px;border-radius:8px;background:#edf5f0;"><strong>快捷目标：</strong>${esc(nextChip)}</div>
              </div>`,
              `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">保留当前输入</button>
               <button class="btn btn-primary btn-sm" data-confirm-chip="${esc(nextChip)}">确认替换</button>`
            );
            return;
          }
          state.agentInput = nextChip;
          if (inp) { inp.value = state.agentInput; inp.focus(); }
          showToast('已填入快捷目标（点击「制定计划 →」前不会执行）');
          return;
        }
        if (t.dataset.confirmChip) {
          state.agentInput = t.dataset.confirmChip;
          closeConfirm();
          const inp = document.getElementById('heroPromptInput');
          if (inp) { inp.value = state.agentInput; inp.focus(); }
          showToast('已替换为快捷目标（点击「制定计划 →」前不会执行）');
          return;
        }

        if (t.id === 'heroPlanBtn') {
          const inp = document.getElementById('heroPromptInput');
          const val = (inp ? inp.value : state.agentInput).trim();
          if (!val) {
            if (inp) inp.focus();
            showToast('请先输入求职目标，再点击「制定计划 →」');
            return;
          }
          state.agentInput = val;
          if (window.JobPilotV66Bridge) {
            const plRes = window.JobPilotV66Bridge.planAgent(val);
            if (plRes && plRes.ok === false) {
              showToast((plRes.data && plRes.data.message) || '制定计划失败，请核对目标后重试');
              return;
            }
          }
          invalidateGuidedAgentRun(); guidedAgentTask = false;
          state.agentScenario = 'pending_approval';
          state.agentPlanExpanded = true;
          render();
          if (document.body.dataset.jpAgentGuide !== 'true') showToast('已制定执行计划并展开详情，请确认后再执行（模拟）');
          return;
        }

        if (t.dataset.stageAction) {
          const a = t.dataset.stageAction;
          let targetNav = null;
          if (a === 'stage-explore') targetNav = 'explore';
          else if (a === 'stage-eval' || a === 'stage-decide') { targetNav = 'eval'; state.evalSubTab = 'list'; }
          else if (a === 'stage-comm') targetNav = 'comm';
          else state.agentPlanExpanded = !state.agentPlanExpanded;
          if (targetNav) {
            state.activeNav = targetNav;
            persistAppState();
            if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute(targetNav) && window.JobPilotV66Bridge.navigateTo(targetNav)) return;
          }
          render();
          return;
        }

        if (t.id === 'togglePlanBtn') { state.agentPlanExpanded = !state.agentPlanExpanded; render(); return; }
        if (t.id === 'toggleTechDetailsBtn') { state.showTechDetails = !state.showTechDetails; render(); return; }
        if (t.id === 'ragClearBtn') { state.ragQuery = ''; render(); return; }
        if (t.id === 'wbKbSubmitBtn') {
          const inp = document.getElementById('ragSearchInput');
          const val = inp ? inp.value.trim() : state.ragQuery.trim();
          state.ragQuery = val;
          state.kbQuery = val;
          state.activeNav = 'kb';
          state.kbTab = 'search';
          persistAppState();
          if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute('kb')) {
            if (window.JobPilotV66Bridge.navigateTo('kb')) return;
          }
          render();
          return;
        }
        if (t.dataset.setScenario) { invalidateGuidedAgentRun(); guidedAgentTask = false; state.agentScenario = t.dataset.setScenario; state.agentPlanExpanded = (t.dataset.setScenario === 'pending_approval'); if (t.dataset.setScenario === 'awaiting_human' && document.body.dataset.jpAgentCommit === 'true') renderAgentStatusOnly(); else render(); return; }

        if (t.dataset.agentAct) {
          const a = t.dataset.agentAct;
          if (a === 'approve') {
            if (window.JobPilotV66Bridge) {
              const apRes = window.JobPilotV66Bridge.approveAgent();
              if (apRes && apRes.ok === false) {
                if (apRes.status === 404) {
                  window.JobPilotV66Bridge.setAgentPlanMeta(null);
                  invalidateGuidedAgentRun();
                  guidedAgentTask = false;
                  state.agentScenario = 'expired';
                  state.agentPlanExpanded = false;
                  render();
                  showToast('原计划在当前会话已过期或未找到（404），请重新制定计划后再批准');
                } else {
                  showToast((apRes.data && apRes.data.message) || '审批未通过（' + (apRes.status || '错误') + '），请重新制定计划后再批准');
                }
                return;
              }
            }
            state.agentScenario = 'running';
            if (document.body.dataset.jpAgentGuide === 'true' || window.innerWidth <= 768) { renderAgentStatusOnly(); startGuidedAgentRun(); }
            else { render(); showToast('已批准计划，进入阶段 2（模拟）'); }
          }
          else if (a === 'pause') {
            if (window.JobPilotV66Bridge && window.JobPilotV66Bridge.getAgentPlanMeta() && typeof window.JobPilotV66Bridge.pauseAgent === 'function') {
              const paRes = window.JobPilotV66Bridge.pauseAgent();
              if (paRes && paRes.ok === false && paRes.status !== 404) {
                showToast((paRes.data && paRes.data.message) || '暂停任务失败（' + (paRes.status || '错误') + '）');
                return;
              }
            }
            invalidateGuidedAgentRun(); state.agentScenario = 'paused'; render(); showToast('任务已暂停，快照已保留');
          }
          else if (a === 'cancel') {
            let cancel404 = false;
            if (window.JobPilotV66Bridge && window.JobPilotV66Bridge.getAgentPlanMeta()) {
              const caRes = window.JobPilotV66Bridge.cancelAgent();
              if (caRes && caRes.ok === false) {
                if (caRes.status === 404) {
                  cancel404 = true;
                  window.JobPilotV66Bridge.setAgentPlanMeta(null);
                } else {
                  showToast((caRes.data && caRes.data.message) || '取消任务失败（' + (caRes.status || '错误') + '）');
                  return;
                }
              }
            }
            invalidateGuidedAgentRun(); guidedAgentTask = false; state.agentScenario = 'cancelled'; state.agentPlanExpanded = false; render();
            showToast(cancel404 ? '原任务在当前会话已失效（404），已清理本地状态' : '任务已取消');
          }
          else if (a === 'send-comm-batch') {
            ['job-01', 'job-02', 'job-03'].forEach(jid => {
              if (!state.commBatch.some(x => x.jobId === jid)) {
                state.commBatch.push({ jobId: jid, source: 'agent', status: 'pending', version: 'v1', saveState: 'saved', text: '', history: [] });
              }
            });
            state.commEmptyMode = false;
            state.activeNav = 'comm';
            persistAppState();
            if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute('comm') && window.JobPilotV66Bridge.navigateTo('comm')) return;
            render();
            showToast('已将 Agent 人工拍板岗位送入沟通批次（待批量生成，未自动调用模型 · 模拟）');
          }
          else if (a === 'retry') {
            if (window.JobPilotV66Bridge) {
              const scRes = window.JobPilotV66Bridge.syncScout('zhilian', 'repair', {});
              if (scRes && scRes.ok === false) {
                showToast((scRes.data && scRes.data.message) || '智联通道恢复失败');
                return;
              }
              const meta = window.JobPilotV66Bridge.getAgentPlanMeta();
              if (!meta || !meta.task_id) {
                const plRes = window.JobPilotV66Bridge.planAgent(state.agentInput || '重新连接后继续执行');
                if (plRes && plRes.ok === false) { showToast((plRes.data && plRes.data.message) || '重连计划初始化失败'); return; }
                const apRes = window.JobPilotV66Bridge.approveAgent();
                if (apRes && apRes.ok === false) { showToast((apRes.data && apRes.data.message) || '重连审批失败'); return; }
              }
            }
            state.zhilianConnected = true; state.agentScenario = 'running'; render(); if (guidedAgentTask) startGuidedAgentRun(); showToast('智联通道已恢复（模拟）');
          }
          else if (a === 'request-resume') {
            openConfirm('恢复执行前确认（安全校验）',
              `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">暂停期间已保留 18 份快照。系统不会静默恢复，确认后将基于最新排除清单重新签发执行许可。</div>`,
              `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">保持暂停</button><button class="btn btn-primary btn-sm" id="confirmSafeReapproveBtn">签发新许可并继续</button>`);
          } else if (a === 'request-reapprove') {
            openConfirm(state.agentScenario === 'expired' ? '原批准已过期 · 重新批准' : '中断恢复后 · 重新批准',
              `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">旧审批凭证已作废，禁止沿用。确认后将按最新排除清单签发新批准，并停在人工拍板边界。</div>`,
              `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">暂不批准</button><button class="btn btn-primary btn-sm" id="confirmSafeReapproveBtn">签发新批准</button>`);
          }
          return;
        }

        if (t.id === 'confirmSafeReapproveBtn') {
          if (window.JobPilotV66Bridge) {
            const curMeta = window.JobPilotV66Bridge.getAgentPlanMeta();
            let synced = false;
            if (curMeta && curMeta.task_id && state.agentScenario === 'paused' && typeof window.JobPilotV66Bridge.resumeAgent === 'function') {
              const rsRes = window.JobPilotV66Bridge.resumeAgent(curMeta);
              if (rsRes && rsRes.ok) synced = true;
              else if (rsRes && rsRes.status !== 404 && rsRes.data && rsRes.data.error_code !== 'AGENT_TASK_NOT_PAUSED') {
                showToast((rsRes.data && rsRes.data.message) || '恢复执行校验失败');
                return;
              }
            }
            if (!synced) {
              const plRes = window.JobPilotV66Bridge.planAgent((state.agentInput || '重新签发执行计划').trim());
              if (plRes && plRes.ok === false) {
                showToast((plRes.data && plRes.data.message) || '重新制定计划失败');
                return;
              }
              const apRes = window.JobPilotV66Bridge.approveAgent();
              if (apRes && apRes.ok === false) {
                showToast((apRes.data && apRes.data.message) || '签发新批准失败');
                return;
              }
            }
          }
          closeConfirm(); state.agentScenario = 'running'; render(); if (guidedAgentTask) startGuidedAgentRun(); showToast('已签发新批准并继续执行（模拟）'); return;
        }

        if (t.dataset.openJob) { openDualJobModal(t.dataset.openJob, false); return; }
        if (t.dataset.evidenceJob) { openDualJobModal(t.dataset.evidenceJob, true, 'readonly'); return; }
        if (t.dataset.readonlyJob) { openDualJobModal(t.dataset.readonlyJob, true, 'readonly'); return; }
        if (t.id === 'dualFooterCloseBtn') { closeDualModal(); return; }

        // B16 More Menu
        if (t.id === 'toggleFavMoreBtn') { state.favMoreMenuOpen = !state.favMoreMenuOpen; render(); return; }
        if (t.id === 'favMoreFullDiffBtn') {
          state.favMoreMenuOpen = false;
          state.favCollectMode = 'full_diff';
          showToast('已执行全量对比补漏');
          render();
          return;
        }
        if (t.id === 'favMoreFullRecheckBtn') {
          state.favMoreMenuOpen = false;
          state.favCollectMode = 'full_recheck';
          showToast('已执行全量重核收藏');
          render();
          return;
        }

        // S6 Zhaopin Advanced Toggle
        if (t.id === 'toggleZlAdvBtn') { state.zlAdvancedOpen = !state.zlAdvancedOpen; render(); return; }

        // C22 / C9 Import Modal
        if (t.id === 'c22OpenImportBtn' || t.id === 'c22OpenImportBtnEmpty') {
          state.c9SelectedFile = null;
          state.c9ModalOpen = true;
          renderC9Modal();
          return;
        }
        if (t.id === 'c9CloseBtn' || t.id === 'c9CancelBtn') {
          state.c9ModalOpen = false;
          renderC9Modal();
          return;
        }
        if (t.dataset.c9Pick) {
          const map = {
            eval_md: {
              id: 'eval_md',
              name: '收藏导出_已评估_2岗.md',
              valid: true,
              jobIds: ['job-03', 'job-04'],
              summary: '解析成功：含 2 个已评估岗位（云帆工业软件 · AI 产品经理；华东精密电子集团 · 数字化转型项目经理），导入时将自动去重'
            },
            uneval_md: {
              id: 'uneval_md',
              name: '收藏导出_未评估_1岗.md',
              valid: true,
              jobIds: ['md-job-01'],
              summary: '解析成功：含 1 个未评估岗位（智联精工装备（MD 导入） · 产线 AI 质检与实施顾问），导入后不虚构适配分'
            },
            bad_md: {
              id: 'bad_md',
              name: '坏格式样例.md',
              valid: false,
              jobIds: [],
              summary: '校验失败：缺少必需字段「公司名称 / 岗位名称 / 完整 JD」，请检查导出文件'
            }
          };
          state.c9SelectedFile = map[t.dataset.c9Pick] || null;
          renderC9Modal();
          return;
        }
        if (t.id === 'c9ConfirmImportBtn' && state.c9SelectedFile && state.c9SelectedFile.valid) {
          const fileObj = state.c9SelectedFile;
          const jobIds = fileObj.jobIds || [];
          state.commEmptyMode = false;
          let added = 0;
          let existed = 0;
          let firstAddedId = null;
          jobIds.forEach(jid => {
            if (!findAnyJob(jid)) return;
            if (state.commBatch.some(x => x.jobId === jid)) {
              existed++;
            } else {
              state.commBatch.unshift({ jobId: jid, source: 'md', status: 'pending', version: 'v0', saveState: 'saved', text: '', history: [] });
              added++;
              if (!firstAddedId) firstAddedId = jid;
            }
          });
          if (fileObj.id === 'uneval_md' && added > 0) state.commUnevalImported = true;
          if (firstAddedId) state.commSelectedId = firstAddedId;
          else if (jobIds[0] && findAnyJob(jobIds[0])) state.commSelectedId = jobIds[0];

          state.c9ModalOpen = false;
          render();
          if (added > 0 && existed > 0) {
            showToast(`导入完成：新增 ${added} 岗（待生成），${existed} 岗已在本轮批次中（未重复加入）`);
          } else if (added > 0) {
            showToast(fileObj.id === 'uneval_md'
              ? `导入完成：新增 ${added} 个未评估收藏岗位（无虚构评分），等待显式生成招呼语`
              : `导入完成：新增 ${added} 个收藏岗位（待生成，零模型调用）`);
          } else {
            showToast(`未新增岗位：文件中 ${existed} 岗已全部在本轮批次中（新增 0 / 已存在 ${existed}）`);
          }
          return;
        }

        // H9 Safe Local Profile Edit Drawer & Model Config Drawer
        if (t.id === 'openEditProfileBtn') {
          openDrawer(
            '编辑个人求职资料（本地模拟）',
            '修改仅保存在当前浏览器原型会话中，不上传远端服务器',
            `<div style="display:flex;flex-direction:column;gap:14px;">
              <div class="filter-field"><label>档案名称</label><input class="input" id="editProfName" value="${esc(state.profileName)}" /></div>
              <div class="filter-field"><label>个人背景</label><textarea class="input" id="editProfBg" rows="3" style="height:auto;padding:9px 11px;">${esc(state.profileBg)}</textarea></div>
              <div class="filter-field"><label>目标岗位</label><input class="input" id="editProfTargets" value="${esc(state.profileTargets)}" /></div>
              <div class="filter-field"><label>目标城市</label><input class="input" id="editProfCities" value="${esc(state.profileCities)}" /></div>
            </div>`,
            `<button class="btn btn-secondary btn-sm" id="drawerCloseInline">取消</button>
             <button class="btn btn-primary btn-sm" id="saveEditProfileBtn">保存资料</button>`
          );
          return;
        }
        if (t.id === 'saveEditProfileBtn') {
          const n = document.getElementById('editProfName');
          const bg = document.getElementById('editProfBg');
          const tg = document.getElementById('editProfTargets');
          const ct = document.getElementById('editProfCities');
          if (n && n.value.trim()) state.profileName = n.value.trim();
          if (bg && bg.value.trim()) state.profileBg = bg.value.trim();
          if (tg && tg.value.trim()) state.profileTargets = tg.value.trim();
          if (ct && ct.value.trim()) state.profileCities = ct.value.trim();
          closeDrawer();
          showToast('已更新本地个人求职资料（模拟）');
          render();
          return;
        }
        if (t.id === 'openModelConfigBtn') {
          openDrawer(
            '管理 AI 模型与思考强度（本地模拟）',
            '当前为离线原型，不录入真实密钥；正式系统仅通过本地安全入口配置密钥。',
            `<div style="display:flex;flex-direction:column;gap:14px;">
              <div class="filter-field">
                <label>生成模型配置</label>
                <select class="select" id="drawerModelCfgSelect">
                  <option value="current" ${state.commModelConfig === 'current' ? 'selected' : ''}>DeepSeek（待接入）</option>
                  <option value="deep" ${state.commModelConfig === 'deep' ? 'selected' : ''}>深度思考（模拟）</option>
                  <option value="unavailable" ${state.commModelConfig === 'unavailable' ? 'selected' : ''}>未配置模型</option>
                </select>
              </div>
              <div class="filter-field">
                <label>默认思考强度</label>
                <select class="select" id="drawerThinkingCfgSelect">
                  <option value="高" ${state.commThinking === '高' ? 'selected' : ''}>高</option>
                  <option value="中" ${state.commThinking === '中' ? 'selected' : ''}>中</option>
                  <option value="低" ${state.commThinking === '低' ? 'selected' : ''}>低</option>
                </select>
              </div>
              <div class="kb-clue-block" style="font-size:12.5px;">API 密钥状态：未配置（原型禁止真实密钥输入与外发请求）</div>
            </div>`,
            `<button class="btn btn-secondary btn-sm" id="drawerCloseInline">取消</button>
             <button class="btn btn-primary btn-sm" id="saveModelConfigBtn">保存配置</button>`
          );
          return;
        }
        if (t.id === 'saveModelConfigBtn') {
          const m = document.getElementById('drawerModelCfgSelect');
          const th = document.getElementById('drawerThinkingCfgSelect');
          if (m) state.commModelConfig = m.value;
          if (th) state.commThinking = th.value;
          closeDrawer();
          showToast('已同步模型与思考强度配置（模拟）');
          render();
          return;
        }


        if (t.dataset.similarJob) {
          const base = MOCK_JOBS.find(j => j.id === t.dataset.similarJob);
          const sims = MOCK_JOBS.filter(j => j.id !== t.dataset.similarJob && j.inKB).slice(0, 3);
          closeDualModal();
          openDrawer('相似历史岗位对照', `基准：${base ? base.company + ' · ' + base.title : ''}（历史 ≠ 在招）`,
            sims.map((s, i) => `
              <div class="settings-row">
                <div><div class="settings-row-title" style="cursor:pointer;" data-evidence-job="${s.id}">${esc(s.company)} · ${esc(s.title)}</div>
                <div class="settings-row-desc">${s.city} · ${s.source} · 快照 ${s.snapshotDate} · 相似度 ${88 - i * 4}%</div></div>
                <button class="btn-link" data-evidence-job="${s.id}">原文 ›</button>
              </div>`).join(''),
            `<button class="btn btn-secondary btn-sm" id="drawerCloseInline">关闭</button>`);
          return;
        }

        // Explicit engine/channel controls ONLY in Settings (decoupled from Agent stage completion)
        if (t.dataset.explicitToggle) {
          const k = t.dataset.explicitToggle;
          if (window.JobPilotV66Bridge && (k === 'boss' || k === 'zhilian')) {
            const action = k === 'boss'
              ? (state.bossConnected ? 'pause' : 'status')
              : (state.zhilianConnected ? 'command' : 'repair');
            const payload = k === 'boss'
              ? (state.bossConnected ? {} : undefined)
              : (state.zhilianConnected ? { type: 'pause' } : {});
            const scRes = window.JobPilotV66Bridge.syncScout(k, action, payload);
            if (scRes && scRes.ok === false) {
              showToast((scRes.data && scRes.data.message) || '通道状态同步失败（' + (scRes.status || '错误') + '）');
              return;
            }
          }
          if (k === 'boss') state.bossConnected = !state.bossConnected;
          else if (k === 'zhilian') state.zhilianConnected = !state.zhilianConnected;
          else if (k === 'eval') state.evalEnginePaused = !state.evalEnginePaused;
          render();
          showToast('已更新本地通道设置（不影响 Agent 阶段完成态）');
          return;
        }

        if (t.dataset.evalSubtab) { state.evalSubTab = t.dataset.evalSubtab; render(); return; }
        if (t.dataset.bucket) { state.evalBucket = t.dataset.bucket; state.evalPage = 1; render(); return; }
        if (t.dataset.evalMode) { state.evalViewMode = t.dataset.evalMode; render(); return; }

        if (t.dataset.decide) {
          const [id, v] = t.dataset.decide.split(':');
          if (state.decisions[id] === v) delete state.decisions[id]; else state.decisions[id] = v;
          render(); return;
        }
        if (t.dataset.modalDecide) {
          const [id, v] = t.dataset.modalDecide.split(':');
          if (state.decisions[id] === v) delete state.decisions[id]; else state.decisions[id] = v;
          render(); openDualJobModal(id, false, state.dualModalContext); return;
        }
        if (t.dataset.feedbackJob) {
          const [id, lbl] = t.dataset.feedbackJob.split(':');
          const job = MOCK_JOBS.find(j => j.id === id);
          if (job) { job.feedback = job.feedback === lbl ? null : lbl; render(); openDualJobModal(id, false, state.dualModalContext); showToast(job.feedback ? `已记录反馈：${job.feedback}` : '已清除反馈'); }
          return;
        }

        if (t.id === 'resetDecisionsBtn') { state.decisions = {}; render(); showToast('已清空选择'); return; }
        if (t.id === 'openSelectedRosterBtn') {
          const sel = MOCK_JOBS.filter(j => state.decisions[j.id] === 'advance');
          openDrawer(`已选岗位 (${sel.length})`, '确认后可选择仅加入名单或授权模拟生成，不自动发送',
            sel.map(j => `<div class="settings-row"><div><div class="settings-row-title">${esc(j.company)} · ${esc(j.title)}</div><div class="settings-row-desc">${j.city} · ${j.source} · ${j.salary}</div></div><button class="btn btn-secondary btn-sm" data-remove-advance="${j.id}">移出</button></div>`).join('') || '<div class="empty-box">暂无已选</div>',
            `<button class="btn btn-secondary btn-sm" id="drawerCloseInline">继续筛选</button><button class="btn btn-gate btn-sm" id="drawerConfirmAdvanceBtn" ${sel.length === 0 ? 'disabled' : ''}>将 ${sel.length} 个岗位加入沟通助手</button>`);
          return;
        }
        if (t.dataset.removeAdvance) { delete state.decisions[t.dataset.removeAdvance]; render(); document.getElementById('openSelectedRosterBtn')?.click(); return; }
        if (t.id === 'confirmAdvanceBtn'||t.id==='drawerConfirmAdvanceBtn') {
          const sel = MOCK_JOBS.filter(j => state.decisions[j.id] === 'advance');
          const newCount = sel.filter(j => !state.commBatch.some(x => x.jobId === j.id)).length;
          const existCount = sel.length - newCount;
          const modelBlocked = state.commModelConfig === 'unavailable';
          closeDrawer();
          openConfirm(`确认将 ${sel.length} 个岗位加入沟通助手`,
            `<div style="font-size:13.5px;color:var(--text-secondary);margin-bottom:10px;">
              预计新增 <strong>${newCount}</strong> 岗${existCount > 0 ? `（其中 ${existCount} 岗已在沟通批次中，不重复加入）` : ''}；确认名单与显式授权生成分离，<strong>绝不自动发送</strong>。
              ${modelBlocked ? `<div style="margin-top:6px;color:var(--red-text);">当前生成模型不可用，仅支持先加入名单（待生成）。</div>` : ''}
            </div>
            <ul class="checklist">${sel.map(j => `<li><strong>${esc(j.company)}</strong> · ${esc(j.title)}${state.commBatch.some(x => x.jobId === j.id) ? ' <span class="muted">（已在批次中）</span>' : ''}</li>`).join('')}</ul>`,
            `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">返回修改</button>
             <button class="btn btn-secondary btn-sm" id="finalAdvancePendingBtn">仅加入名单（零生成）</button>
             <button class="btn btn-gate btn-sm" id="finalAdvanceBtn" ${modelBlocked ? 'disabled' : ''}>加入并授权模拟生成</button>`);
          return;
        }
        if (t.id === 'finalAdvancePendingBtn' || t.id === 'finalAdvanceBtn') {
          const autoGen = t.id === 'finalAdvanceBtn';
          if (autoGen && state.commModelConfig === 'unavailable') {
            showToast('当前模型配置不可用，已阻止模拟生成；请先仅加入名单');
            return;
          }
          const selJobs = MOCK_JOBS.filter(j => state.decisions[j.id] === 'advance');
          let addedCount = 0;
          let existedCount = 0;
          let generatedCount = 0;
          selJobs.forEach(j => {
            const exists = state.commBatch.find(x => x.jobId === j.id);
            if (!exists) {
              const txt = autoGen ? `您好，看到贵司招聘「${j.title}」。我具备工业工程（IE）与制造现场数字化改善背景，熟悉生产流程诊断与跨部门项目交付，期待进一步交流岗位具体落地场景，谢谢！` : '';
              state.commBatch.push({
                jobId: j.id, source: 'eval', status: autoGen ? 'generated' : 'pending',
                version: autoGen ? 'v1' : 'v0', saveState: 'saved', text: txt,
                history: autoGen ? [{ ver: 'v1', time: '刚刚', note: '岗评授权模拟生成', text: txt }] : []
              });
              addedCount++;
              if (autoGen) generatedCount++;
            } else {
              existedCount++;
              if (autoGen && (exists.status === 'pending' || exists.status === 'failed')) {
                const txt = `您好，看到贵司招聘「${j.title}」。我具备工业工程（IE）与制造现场数字化改善背景，熟悉生产流程诊断与跨部门项目交付，期待进一步交流岗位具体落地场景，谢谢！`;
                exists.text = txt;
                exists.status = 'generated';
                exists.version = 'v1';
                exists.history = exists.history || [];
                exists.history.unshift({ ver: 'v1', time: '刚刚', note: '岗评授权模拟生成', text: txt });
                generatedCount++;
              }
            }
          });
          state.generatedDrafts = state.commBatch.filter(x => x.status === 'generated').map(x => x.jobId);
          state.commEmptyMode = false;
          closeConfirm();
          render();
          if (autoGen) {
            showToast(`沟通助手同步完成：新增 ${addedCount} 岗，已存在 ${existedCount} 岗，本次模拟生成 ${generatedCount} 条（未自动发送）`);
          } else {
            showToast(addedCount > 0
              ? `已加入沟通助手名单：新增 ${addedCount} 岗${existedCount > 0 ? `，${existedCount} 岗已存在` : ''}（零模型调用）`
              : `所选 ${existedCount} 岗均已在沟通助手名单中（新增 0 岗，零模型调用）`);
          }
          return;
        }
        if (t.id === 'clearEvalFiltersBtn') { state.evalBucket = 'all'; state.evalSource = 'all'; state.evalCity = 'all'; state.evalFit = 'all'; state.evalSearch = ''; state.evalPage = 1; render(); return; }
        if (t.id === 'evalPrevBtn' && state.evalPage > 1) { state.evalPage--; render(); return; }
        if (t.id === 'evalNextBtn') { state.evalPage++; render(); return; }

        if (t.dataset.kbJump) {
          state.activeNav = 'kb';
          state.kbTab = t.dataset.kbJump;
          if (state.ragQuery.trim()) state.kbQuery = state.ragQuery.trim();
          render();
          return;
        }
        if (t.id === 'toggleKbMaintBtn') { state.kbMaintOpen = !state.kbMaintOpen; render(); return; }
        if (t.dataset.kbTab) { state.kbTab = t.dataset.kbTab; render(); return; }
        if (t.dataset.kbSelect) { state.kbSelectedId = t.dataset.kbSelect; render(); return; }
        if (t.dataset.kbSkill) { state.kbSelectedSkill = t.dataset.kbSkill; render(); return; }
        if (t.dataset.kbPreset !== undefined) {
          const [tab, q] = t.dataset.kbPreset.split(':');
          state.kbTab = tab || 'search';
          if (q !== undefined) state.kbQuery = q;
          render();
          return;
        }
        if (t.id === 'kbClearQueryBtn') { state.kbQuery = ''; render(); return; }
        if (t.id === 'kbDoSearchBtn') {
          const inp = document.getElementById('kbMainSearchInput');
          if (inp) state.kbQuery = inp.value;
          state.kbTab = 'search';
          render();
          return;
        }
        if (t.dataset.kbStatus) { state.kbStatus = t.dataset.kbStatus; render(); return; }
        if (t.dataset.kbPerm) { state.kbPermission = t.dataset.kbPerm; render(); return; }
        if (t.dataset.kbAct === 'update') {
          state.kbStatus = 'building'; render(); showToast('索引构建中（模拟）');
          setTimeout(() => { if (state.kbStatus === 'building') { state.kbStatus = 'ready'; render(); showToast('索引已就绪（模拟）'); } }, 1400);
          return;
        }

        if (t.dataset.favConn) { state.favConnection = t.dataset.favConn; render(); return; }
        if (t.dataset.favTab) { state.favTab = t.dataset.favTab; render(); return; }
        if (t.id === 'openFavCompareBtn') {
          openDrawer('收藏管理 · 局部前后改动方案', '保留全部原有业务能力',
            `<ul class="checklist"><li><strong>顶部开放式三格操作栏：</strong>采集归档、排除清单更新、导出材料置顶，档案再多也无需长距离下拉。</li><li><strong>档案优先与位置恢复：</strong>首屏直接呈现 JD 档案，支持搜索、筛选与上次阅读位置高亮。</li><li><strong>断连保护明示：</strong>保留本地可读与断点恢复入口，不删减任何导出或同步能力。</li></ul>`,
            `<button class="btn btn-primary btn-sm" id="drawerCloseInline">关闭</button>`);
          return;
        }
        if (t.id === 'dismissRestoreBtn') { state.favRestoredDismissed = true; render(); return; }
        if (t.dataset.favView) {
          const f = MOCK_FAVORITES.find(x => x.id === t.dataset.favView);
          if (f) {
            state.favRestoredId = f.id;
            openDrawer(`${f.company} · ${f.title}`, `${f.city} · 归档 ${f.archivedAt}（收藏不等于已沟通）`,
              `<div class="jd-text fav-archive-preview" style="padding:14px;background:#f8faf9;border-radius:10px;">【模拟归档 JD 正文】\n公司：${esc(f.company)}\n岗位：${esc(f.title)}\n地点：${f.city}\n\n职责：负责制造数字化或 AI 场景方案落地，推动业务与技术团队完成交付验收。</div>`,
              `<button class="btn btn-secondary btn-sm" id="drawerCloseInline">关闭</button>`);
          }
          return;
        }
        // V1.6 Favorites Cutoff & Calibration Events
        if (t.id === 'confirmCutoffQuickBtn') {
          state.favCutoffConfirmed = true;
          render();
          showToast('已确认上批截止岗位，增量采集将在此项前停止');
          return;
        }
        if (t.id === 'openCalibrateCutoffBtn') {
          state.favCalibSearch = '';
          state.favCalibDraftId = state.favCutoffId || MOCK_FAVORITES[0].id;
          openCutoffCalibrateDrawer();
          return;
        }
        if (t.dataset.calibPick) {
          state.favCalibDraftId = t.dataset.calibPick;
          openCutoffCalibrateDrawer();
          return;
        }
        if (t.id === 'saveCalibratedCutoffBtn') {
          state.favCutoffId = state.favCalibDraftId;
          state.favCutoffScenario = 'normal';
          state.favCutoffConfirmed = true;
          state.favNextCandidateDismissed = false;
          closeDrawer();
          render();
          const c = getCutoffItem();
          showToast(`已保存并确认截止岗位：${c ? c.company + ' · ' + c.title : ''}`);
          return;
        }
        if (t.id === 'toggleOutOfRangeBtn') {
          state.favShowOutOfRangeOnly = !state.favShowOutOfRangeOnly;
          render();
          return;
        }
        if (t.dataset.confirmNextCutoff) {
          const cand = MOCK_FAVORITES.find(f => f.id === t.dataset.confirmNextCutoff);
          if (cand) {
            openConfirm('确认推进至下一轮截止岗位',
              `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">
                即将把上批截止岗位更新为：<strong>${esc(cand.company)} · ${esc(cand.title)}</strong>（${cand.stableId}）。<br>
                该候选基于连续「已沟通」记录生成；范围外未完成记录仍独立保留，不会丢失。
              </div>`,
              `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">取消</button>
               <button class="btn btn-gate btn-sm" data-apply-next-cutoff="${cand.id}">确认更新截止位</button>`);
          }
          return;
        }
        if (t.dataset.applyNextCutoff) {
          state.favCutoffId = t.dataset.applyNextCutoff;
          state.favCutoffConfirmed = true;
          state.favCutoffScenario = 'normal';
          closeConfirm();
          render();
          showToast('已人工确认并更新为下一轮截止岗位');
          return;
        }
        if (t.id === 'dismissNextCandidateBtn') { state.favNextCandidateDismissed = true; render(); return; }

        if (t.dataset.cutoffScene) {
          const sc = t.dataset.cutoffScene;
          if (sc === 'new_batch') {
            state.favBatchNo++;
            const nid = 'fav-b' + state.favBatchNo;
            MOCK_FAVORITES.unshift({
              id: nid, stableId: 'BS-8830' + state.favBatchNo, account: 'BOSS 大号', listOrder: 0,
              company: '江南智算装备', title: `工业 AI 实施专家（新批次 #${state.favBatchNo}）`, city: '苏州',
              archived: true, archivedAt: '刚刚', exported: false, excluded: false,
              commStatus: 'uncommunicated', outOfRangePending: false, jdLen: '590字'
            });
            MOCK_FAVORITES.forEach((f, idx) => { f.listOrder = idx + 1; });
            state.favCutoffConfirmed = false;
            state.activeNav = 'fav';
            persistAppState(); if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute('fav') && window.JobPilotV66Bridge.navigateTo('fav')) return; render();
            showToast('已模拟新一批收藏岗位到达，增量采集前需确认上批截止位');
          } else {
            state.favCutoffScenario = sc;
            if (sc === 'normal') state.favCutoffConfirmed = false;
            state.activeNav = 'fav';
            persistAppState(); if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute('fav') && window.JobPilotV66Bridge.navigateTo('fav')) return; render();
          }
          return;
        }

        if (t.dataset.favAct) {
          const a = t.dataset.favAct;
          if (a === 'collect') {
            if (state.favCollectMode === 'full_diff' || state.favCollectMode === 'full_recheck') {
              openConfirm('确认执行全量采集归档',
                `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">全量模式将忽略上批截止线扫描全部收藏项，且<strong>不会自动推移上批截止岗位</strong>。</div>`,
                `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">取消</button>
                 <button class="btn btn-primary btn-sm" id="confirmFullCollectBtn">确认全量采集（模拟）</button>`);
              return;
            }
            // Incremental uncommunicated JD collection guardrails
            if (state.favCutoffScenario === 'missing') {
              openConfirm('截止岗位缺失 · 已阻止静默采集',
                `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">未在当前收藏列表中找到原截止岗位（可能已取消收藏或重排）。为防止误扫或遗漏，系统<strong>禁止静默全量</strong>，请先手动校准截止位或显式切换为全量模式。</div>`,
                `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">取消</button>
                 <button class="btn btn-primary btn-sm" id="jumpCalibFromConfirmBtn">去手动校准</button>`);
              return;
            }
            if (state.favCutoffScenario === 'first_time' || !getCutoffItem()) {
              openConfirm('首次尚未设置截止岗位',
                `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">当前为首次增量采集，尚未指定上批截止岗位。请先选择一条作为截止锚点，或显式切换为「全量」模式。</div>`,
                `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">取消</button>
                 <button class="btn btn-primary btn-sm" id="jumpCalibFromConfirmBtn">去指定截止岗位</button>`);
              return;
            }
            const c = getCutoffItem();
            const cutIdx = MOCK_FAVORITES.findIndex(f => f.id === c.id);
            const scanSlice = MOCK_FAVORITES.slice(0, Math.max(0, cutIdx));
            const uncommInBatch = scanSlice.filter(f => f.commStatus === 'uncommunicated').length;
            openConfirm('开始增量未沟通 JD 采集前确认',
              `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">
                <div><strong>上批截止岗位：</strong>${esc(c.company)} · ${esc(c.title)}（${c.stableId}）</div>
                <div style="margin-top:6px;">将从最新收藏项向下检查 <strong>${scanSlice.length} 条</strong>（不含截止项），仅采集其中 <strong>${uncommInBatch} 条未沟通 JD</strong>；范围外已知未完成记录独立保留待补。</div>
              </div>`,
              `<button class="btn btn-secondary btn-sm" id="jumpCalibFromConfirmBtn">手动校准</button>
               <button class="btn btn-primary btn-sm" id="confirmIncCollectBtn">确认并开始采集（模拟）</button>`);
          }
          else if (a === 'sync-exclude') { MOCK_FAVORITES.forEach(f => { f.excluded = true; }); render(); showToast('已同步排除清单（不影响沟通状态，模拟）'); }
          else if (a === 'export-new') {const items=MOCK_FAVORITES.filter(f=>f.archived&&!f.exported);if(demoExportFav(items)){demoRegisterFav(items);render();showToast('已生成模拟 JD 文件并发起下载');}}
          else if(a==='export-all'||a==='export-jsonl'){if(demoExportFav(MOCK_FAVORITES.filter(f=>f.archived),a==='export-jsonl'))showToast('已生成模拟档案文件并发起下载（不改变登记）');}
          else if(a==='export-merge'||a==='export-round'){const b=state.favExportBatches.find(b=>b.id===t.dataset.exportBatch);if(!b?.ids){showToast('该示例没有可核对的批次名单，无法导出');return;}const items=b.ids.map(id=>MOCK_FAVORITES.find(f=>f.id===id)).filter(Boolean);if(items.length!==b.ids.length){showToast('批次档案缺失，无法导出');return;}if(demoExportFav(items))showToast('已生成批次文件并发起下载');}
          else showToast('当前示例没有可核对的导出范围');
          return;
        }
        if (t.id === 'jumpCalibFromConfirmBtn') { closeConfirm(); state.favCalibDraftId = state.favCutoffId || MOCK_FAVORITES[0].id; openCutoffCalibrateDrawer(); return; }
        if (t.id === 'confirmIncCollectBtn') {
          state.favCutoffConfirmed = true;
          closeConfirm();
          render();
          showToast('已完成本批未沟通 JD 增量采集（范围外待补记录已保留，模拟）');
          return;
        }
        if (t.id === 'confirmFullCollectBtn') { closeConfirm(); showToast('已完成全量 JD 归档（未改变上批截止位，模拟）'); return; }

        // V1.7 Favorites Additional Production Actions
        if (t.id === 'openMoreExportsBtn') {
          openDrawer('更多导出方式', '保留原系统全部导出能力（不改变未导出计数）',
            `<div class="settings-sheet">
              <div class="settings-row"><div><div class="settings-row-title">导出全部历史 MD</div><div class="settings-row-desc">包含全部 ${MOCK_FAVORITES.length} 份已归档 JD</div></div><button class="btn btn-secondary btn-sm" data-fav-act="export-all">导出</button></div>
              <div class="settings-row"><div><div class="settings-row-title">导出结构化 JSONL</div><div class="settings-row-desc">用于本地备份或后续分析</div></div><button class="btn btn-secondary btn-sm" data-fav-act="export-jsonl">导出</button></div>
              <div class="settings-row"><div><div class="settings-row-title">选中轮次合并导出</div><div class="settings-row-desc">合并多个导出批次为单份 Markdown</div></div><button class="btn btn-secondary btn-sm" data-fav-act="export-merge">合并导出</button></div>
            </div>`,
            `<button class="btn btn-primary btn-sm" id="drawerCloseInline">关闭</button>`);
          return;
        }
        if (t.id === 'openFavToolsDrawerBtn') {
          openDrawer('收藏管理 · 维护、恢复与底层状态', '底层平台标识、单条沟通状态校准与原系统维护入口按需查看',
            `<div style="display:flex;flex-direction:column;gap:14px;">
              <div class="settings-sheet">
                <div class="settings-row"><div><div class="settings-row-title">检查扩展连接 / 任务恢复</div><div class="settings-row-desc">断连时自动保留断点，不推进截止位</div></div><button class="btn btn-secondary btn-sm" data-fav-conn="connected">检查连接</button></div>
                <div class="settings-row"><div><div class="settings-row-title">样本诊断</div><div class="settings-row-desc">核对当前收藏页 DOM 结构与稳定标识提取</div></div><button class="btn btn-secondary btn-sm" data-fav-maint="diag">运行诊断</button></div>
                <div class="settings-row"><div><div class="settings-row-title">历史归档导入 / 放弃解锁</div><div class="settings-row-desc">导入历史本地归档或解除异常任务锁</div></div><button class="btn btn-secondary btn-sm" data-fav-maint="import">历史导入</button></div>
              </div>
              <div>
                <div class="kb-section-label"><span>按需调整单条真实沟通状态（供验证下批截止候选）</span></div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>岗位（稳定标识）</th><th>真实沟通状态</th></tr></thead>
                    <tbody>
                      ${MOCK_FAVORITES.slice(0, 6).map(f => `
                        <tr>
                          <td><strong>${esc(f.company)}</strong> · ${esc(f.title)} <span class="cutoff-id">${f.stableId}</span></td>
                          <td>
                            <select class="comm-select-mini" data-fav-comm="${f.id}">
                              <option value="uncommunicated" ${f.commStatus === 'uncommunicated' ? 'selected' : ''}>未沟通</option>
                              <option value="communicated" ${f.commStatus === 'communicated' ? 'selected' : ''}>已沟通</option>
                              <option value="pending" ${f.commStatus === 'pending' ? 'selected' : ''}>待定</option>
                              <option value="skipped" ${f.commStatus === 'skipped' ? 'selected' : ''}>跳过</option>
                            </select>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>`,
            `<button class="btn btn-primary btn-sm" id="drawerCloseInline">完成</button>`);
          return;
        }
        if (t.dataset.favMaint) { showToast(t.dataset.favMaint === 'diag' ? '样本诊断通过（模拟）' : '已打开历史导入向导（模拟）'); return; }
        if (t.id === 'favFinishSaveBtn') { state.favRunning = false; render(); showToast('已结束本轮采集并保存归档（模拟）'); return; }

        // V1.7 Explore BOSS / 智联 Independent Tab Events
                if (t.dataset.protoBoss) {
          const st = t.dataset.protoBoss;
          state.bossEngineStatus = st;
          state.bossPaired = st !== 'unknown';
          state.bossBoundTab = st !== 'unknown';
          state.bossConnected = st !== 'unknown';
          state.activeNav = 'explore';
          state.exploreTab = 'boss';
          render();
          return;
        }
        if (t.dataset.protoZl) {
          const st = t.dataset.protoZl;
          state.zhilianEngineStatus = st;
          state.zhilianPaired = st !== 'unknown';
          state.zhilianBoundTab = st !== 'unknown';
          state.zhilianConnected = st !== 'unknown';
          state.activeNav = 'explore';
          state.exploreTab = 'zhaopin';
          render();
          return;
        }
                if (t.dataset.protoMerge) {
          state.navMergeCandidate = t.dataset.protoMerge === 'merged';
          if (state.navMergeCandidate && state.activeNav === 'history') {
            state.activeNav = 'settings';
            state.settingsTab = 'history';
          }
          render();
          showToast(state.navMergeCandidate ? '已切换至低频入口合并候选（资料与设置三标签，仅演示对照）' : '已恢复现行独立入口（安全基线）');
          return;
        }
        if (t.id === 'h9OpenLogsInHistoryBtn') {
          state.historySearch = '';
          state.historyDateFilter = 'all';
          state.settingsTab = 'history';
          state.historyType = 'logs';
          render();
          return;
        }
        if (t.dataset.setTab) { state.settingsTab = t.dataset.setTab; render(); return; }
        if (t.id === 'openBossPairDrawerBtn' || t.id === 'openBossPairDrawerBtnEmpty') { openBossPairDrawer(); return; }
        if (t.id === 'openZlPairDrawerBtn' || t.id === 'openZlPairDrawerBtnEmpty') { openZlPairDrawer(); return; }
        if (t.dataset.protoComm) {
          const m = t.dataset.protoComm;
          state.commEmptyMode = (m === 'empty');
          state.commModelConfig = (m === 'model_err') ? 'unavailable' : 'current';
          state.commBatchRunning = false;
          clearInterval(window._c6BatchTimer);
          if (m === 'pending') {
            state.commBatch.forEach(x => { x.status = 'pending'; });
            state.commBatchSelected = {};
          } else if (m === 'partial_fail') {
            state.commBatch.forEach((x, idx) => { x.status = idx === 1 ? 'failed' : 'generated'; });
          } else if (m === 'done') {
            state.commBatch.forEach(x => {
              if (!x.text) x.text = '您好，看到贵司招聘该岗位，我具备工业工程与制造数字化实施背景，期待进一步交流具体业务场景，谢谢！';
              x.status = 'generated';
            });
          } else if (m === 'uneval') {
            if (!state.commBatch.some(x => x.jobId === 'md-job-01')) {
              state.commBatch.unshift({ jobId: 'md-job-01', source: 'md', status: 'pending', version: 'v1', saveState: 'saved', text: '', history: [] });
            }
            state.commSelectedId = 'md-job-01';
          }
          state.activeNav = 'comm';
          persistAppState(); if (window.JobPilotV66Bridge && !window.JobPilotV66Bridge.isSamePageRoute('comm') && window.JobPilotV66Bridge.navigateTo('comm')) return; render();
          return;
        }
        if (t.dataset.expTab) { state.exploreTab = t.dataset.expTab; render(); return; }
        if (t.id === 'toggleBossDetailsBtn') { state.bossShowDetails = !state.bossShowDetails; render(); return; }
        if (t.id === 'toggleZlDetailsBtn') { state.zhilianShowDetails = !state.zhilianShowDetails; render(); return; }
        if (t.dataset.bossAct) {
          const a = t.dataset.bossAct;
          const syncBoss = (action, payload) => {
            if (!window.JobPilotV66Bridge) return true;
            const res = window.JobPilotV66Bridge.syncScout('boss', action, payload);
            if (res && res.ok === false) {
              showToast((res.data && res.data.message) || 'BOSS 岗探同步失败（' + (res.status || '错误') + '）');
              return false;
            }
            return true;
          };
          if (a === 'copy-code') {
            copySimulatedPairCode('boss', state.bossPairCode);
          } else if (a === 'regen-code') {
            if (!canRegenBossCode()) {
              showToast('当前已绑定 BOSS 小号或存在未结束寻岗轮次，不可直接重新生成连接码');
              return;
            }
            if (!syncBoss('renew-code', {})) return;
            state.bossPairCode = nextSimPairCode('DEMO-BOSS-', state.bossPairCode);
            state.bossPaired = false;
            state.bossConnected = false;
            state.bossCopyHint = '';
            state.bossCopyErr = false;
            render();
            if (state.activeDrawer === 'boss-pair') openBossPairDrawer();
            showToast(`已重新生成 BOSS 模拟连接码：${state.bossPairCode}（请重新检查连接）`);
          } else if (a === 'check') {
            if (!syncBoss('status', undefined)) return;
            state.bossPaired = true;
            state.bossConnected = true;
            render();
            if (state.activeDrawer === 'boss-pair') openBossPairDrawer();
            showToast('BOSS 扩展连接检查通过（模拟），现在可绑定小号标签');
          } else if (a === 'bind') {
            if (!state.bossPaired) { showToast('请先完成 BOSS 扩展连接检查'); return; }
            if (!syncBoss('status', undefined)) return;
            state.bossBoundTab = true;
            if (state.bossEngineStatus === 'unknown') state.bossEngineStatus = 'ready';
            render();
            if (state.activeDrawer === 'boss-pair') openBossPairDrawer();
            showToast('已绑定当前 BOSS 小号标签（模拟）');
          } else if (a === 'start') {
            if (!syncBoss('start', {})) return;
            state.bossEngineStatus = 'running';
            render();
            showToast('BOSS 小号寻岗已开始（模拟）');
          } else if (a === 'pause') {
            if (!syncBoss('pause', {})) return;
            state.bossEngineStatus = 'paused';
            render();
            showToast('BOSS 寻岗已暂停，已保留当前范围与断点（模拟）');
          } else if (a === 'resume') {
            if (!syncBoss('resume', {})) return;
            state.bossEngineStatus = 'running';
            render();
            showToast('已从断点继续 BOSS 寻岗（模拟）');
          } else if (a === 'new-round' || a === 'new') {
            if (!syncBoss('new-run', {})) return;
            state.bossEngineStatus = 'ready';
            render();
            showToast('已准备新一轮 BOSS 寻岗，当前范围将在新一轮生效（模拟）');
          } else if (a === 'seal') {
            if (!syncBoss('finish', {})) return;
            state.bossEngineStatus = 'stopped';
            render();
            showToast('已结束本轮 BOSS 寻岗并封存结果（模拟）');
          } else if (a === 'error') {
            if (!syncBoss('pause', {})) return;
            state.bossEngineStatus = 'error';
            render();
            showToast('已触发异常暂停保护并保存断点（模拟）');
          } else if (a === 'view-progress') {
            openDrawer('BOSS 本轮搜索进度（只读模拟）', '仅查看组合覆盖与断点状态，不改变连接状态',
              `<div class="settings-sheet">
                <div class="settings-row"><div><div class="settings-row-title">苏州 · 制造数字化</div><div class="settings-row-desc">已完成扫描 · 完整资料 7 份</div></div><span class="state-inline state-green">已完成</span></div>
                <div class="settings-row"><div><div class="settings-row-title">苏州 · 工业 AI</div><div class="settings-row-desc">当前断点位置 · 已采 5 份</div></div><span class="state-inline state-blue">${state.bossEngineStatus === 'paused' ? '已暂停' : '进行中'}</span></div>
                <div class="settings-row"><div><div class="settings-row-title">杭州 · FDE</div><div class="settings-row-desc">待执行队列</div></div><span class="state-inline state-muted">待执行</span></div>
              </div>`,
              `<button class="btn btn-primary btn-sm" id="drawerCloseInline">关闭</button>`);
          }
          return;
        }
        if (t.dataset.zlAct) {
          const a = t.dataset.zlAct;
          const syncZl = (action, payload) => {
            if (!window.JobPilotV66Bridge) return true;
            const res = window.JobPilotV66Bridge.syncScout('zhilian', action, payload);
            if (res && res.ok === false) {
              showToast((res.data && res.data.message) || '智联岗探同步失败（' + (res.status || '错误') + '）');
              return false;
            }
            return true;
          };
          if (a === 'copy-code') {
            copySimulatedPairCode('zl', state.zhilianPairCode);
          } else if (a === 'regen-code') {
            if (!canRegenZlCode()) {
              showToast('当前已绑定智联搜索页或存在未结束寻岗轮次，不可直接重新生成连接码');
              return;
            }
            if (!syncZl('code', {})) return;
            state.zhilianPairCode = nextSimPairCode('DEMO-ZL-', state.zhilianPairCode);
            state.zhilianPaired = false;
            state.zhilianConnected = false;
            state.zhilianCopyHint = '';
            state.zhilianCopyErr = false;
            render();
            if (state.activeDrawer === 'zl-pair') openZlPairDrawer();
            showToast(`已重新生成智联模拟连接码：${state.zhilianPairCode}（请重新完成独立配对）`);
          } else if (a === 'pair') {
            if (!syncZl('repair', {})) return;
            state.zhilianPaired = true;
            state.zhilianConnected = true;
            render();
            if (state.activeDrawer === 'zl-pair') openZlPairDrawer();
            showToast('智联独立配对已就绪（模拟），现在可绑定职位搜索页');
          } else if (a === 'verify-page') {
            if (!state.zhilianPaired) { showToast('请先完成智联独立配对'); return; }
            if (!syncZl('status', undefined)) return;
            showToast('已核对当前智联职位搜索页（模拟，未变更 BOSS 状态）');
          } else if (a === 'bind') {
            if (!state.zhilianPaired) { showToast('请先完成智联独立配对'); return; }
            if (!syncZl('status', undefined)) return;
            state.zhilianBoundTab = true;
            if (state.zhilianEngineStatus === 'unknown') state.zhilianEngineStatus = 'ready';
            render();
            if (state.activeDrawer === 'zl-pair') openZlPairDrawer();
            showToast('已绑定智联职位搜索标签（模拟）');
          } else if (a === 'start') {
            if (!syncZl('command', { type: 'start' })) return;
            state.zhilianEngineStatus = 'running';
            render();
            showToast('智联岗探已开始寻岗（模拟）');
          } else if (a === 'pause') {
            if (!syncZl('command', { type: 'pause' })) return;
            state.zhilianEngineStatus = 'paused';
            render();
            showToast('智联寻岗已暂停，已保留当前范围与进度（模拟）');
          } else if (a === 'resume') {
            if (!syncZl('command', { type: 'resume' })) return;
            state.zhilianEngineStatus = 'running';
            render();
            showToast('已继续智联寻岗（模拟）');
          } else if (a === 'new-round') {
            const ef = (state.zhilianExp && state.zhilianExp.includes('不限')) ? 'unlimited' : 'within_5_years';
            if (!syncZl('command', { type: 'config', config: { experience_filter: ef } })) return;
            state.zhilianEngineStatus = 'ready';
            render();
            showToast('已准备新一轮智联寻岗，修改后的范围将在新一轮生效（模拟）');
          } else if (a === 'save') {
            if (!syncZl('command', { type: 'finish' })) return;
            state.zhilianEngineStatus = 'stopped';
            render();
            showToast('已结束本轮智联寻岗并保存交接批次（模拟）');
          } else if (a === 'pending-web') {
            if (!syncZl('command', { type: 'pause' })) return;
            state.zhilianEngineStatus = 'pending_web';
            render();
            showToast('已保留未完成状态，等待网页人工确认');
          } else if (a === 'view-progress') {
            openDrawer('智联本轮搜索进度（只读模拟）', '仅查看组合覆盖与交接批次，不改变连接状态',
              `<div class="settings-sheet">
                <div class="settings-row"><div><div class="settings-row-title">杭州 · AI 产品</div><div class="settings-row-desc">已完成扫描 · 完整资料 5 份</div></div><span class="state-inline state-green">已完成</span></div>
                <div class="settings-row"><div><div class="settings-row-title">苏州 · 智能制造</div><div class="settings-row-desc">当前断点位置 · 已采 3 份</div></div><span class="state-inline state-blue">${state.zhilianEngineStatus === 'paused' ? '已暂停' : '进行中'}</span></div>
                <div class="settings-row"><div><div class="settings-row-title">上海 · MES</div><div class="settings-row-desc">待执行队列 · 交接批次 #ZL-1213-01</div></div><span class="state-inline state-muted">待执行</span></div>
              </div>`,
              `<button class="btn btn-primary btn-sm" id="drawerCloseInline">关闭</button>`);
          }
          return;
        }

        // V1.7 Comm Additional Production Actions (Markdown->Word, Reverify, Versions)
        if (t.id === 'commImportMdBtn' || t.id === 'commImportMdBtnEmpty') {
          const d = state.commImportDraft;
          openDrawer('导入 Markdown 识别结果', '核对并可修改识别字段后加入拟推进名单，或直接转为 Word',
            `<div style="display:flex;flex-direction:column;gap:12px;">
              <div class="filter-field"><label>识别公司名</label><input class="input" id="mdImpCompany" value="${esc(d.company)}" /></div>
              <div class="filter-field"><label>识别岗位名</label><input class="input" id="mdImpTitle" value="${esc(d.title)}" /></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div class="filter-field"><label>城市</label><input class="input" id="mdImpCity" value="${esc(d.city)}" /></div>
                <div class="filter-field"><label>薪资</label><input class="input" id="mdImpSalary" value="${esc(d.salary)}" /></div>
              </div>
              <div class="muted" style="font-size:12.5px;">来源：收藏管理导出 Markdown（合成演示样例）</div>
            </div>`,
            `<button class="btn btn-secondary btn-sm" id="drawerCloseInline">取消</button>
             <button class="btn btn-soft btn-sm" id="commMdToWordBtn">直接转 Word</button>
             <button class="btn btn-primary btn-sm" id="addMdToAdvanceBtn">加入拟推进名单</button>`);
          return;
        }
        if (t.id === 'addMdToAdvanceBtn') {
          const cEl = document.getElementById('mdImpCompany');
          const tEl = document.getElementById('mdImpTitle');
          if (cEl) state.commImportDraft.company = cEl.value.trim() || state.commImportDraft.company;
          if (tEl) state.commImportDraft.title = tEl.value.trim() || state.commImportDraft.title;
          state.commEmptyMode = false;
          state.commImportMenuOpen = false;
          if (!state.commBatch.some(x => x.jobId === 'job-05')) {
            state.commBatch.unshift({ jobId: 'job-05', source: 'md', status: 'pending', version: 'v1', saveState: 'saved', text: '', history: [] });
          }
          state.commSelectedId = 'job-05';
          closeDrawer(); render(); showToast('已将 Markdown 识别结果加入本轮批次（待生成，零隐式调用 · 模拟）'); return;
        }
        if (t.id === 'commMdToWordBtn') { showToast('已将当前 Markdown 材料转为定稿 Word（模拟）'); return; }
        if (t.id === 'commExportWordBtn') { showToast('已导出所选岗位定稿 Word（模拟）'); return; }
        if (t.id === 'commFinalWordBtn') { showToast('已生成当前岗位定稿 Word 文档（模拟）'); return; }
        if (t.id === 'commSaveDraftBtn') { showToast('草稿已保存至本机（模拟）'); return; }
        if (t.id === 'commConfirmTextBtn' && state.commSelectedId && state.commDrafts[state.commSelectedId]) {
          state.commDrafts[state.commSelectedId].status = 'confirmed'; state.commDirty = false; render(); showToast('已确认文案并标记定稿（未自动发送）'); return;
        }
        if (t.id === 'commReverifyBtn') { state.commDirty = false; render(); showToast('固定首尾规则与已核实事实重新核验通过（模拟）'); return; }
        if (t.id === 'commVersionBtn') { state.commVersion = state.commVersion === 'v1' ? 'v2' : 'v1'; render(); showToast(`已切换至版本 ${state.commVersion}（模拟）`); return; }
        if (t.id === 'commGenSelectedBtn') { showToast('已为所选拟推进岗位生成招呼语草稿（模拟）'); return; }

        // V1.6 Explore Events
        if (t.dataset.expEng) {
          const [eng, act] = t.dataset.expEng.split(':');
          const nextSt = act === 'run' ? 'running' : (act === 'err' ? 'error' : 'idle');
          if (eng === 'boss') state.bossEngineStatus = nextSt;
          else state.zhilianEngineStatus = nextSt;
          render();
          showToast(`${eng === 'boss' ? 'BOSS' : '智联'} 岗探已更新为：${nextSt === 'running' ? '运行中' : (nextSt === 'error' ? '异常保护' : '已停止')}（模拟）`);
          return;
        }
        if (t.dataset.expAdd) {
          const item = MOCK_EXPLORE_FEED.find(x => x.id === t.dataset.expAdd);
          if (item) { item.added = !item.added; render(); showToast(item.added ? '已加入待评队列（模拟）' : '已移出待评队列'); }
          return;
        }

        // V1.6 Comm Events
        if (t.closest && t.closest('[data-comm-select]') && !e.target.matches('input[type="checkbox"]')) {
          state.commSelectedId = t.closest('[data-comm-select]').dataset.commSelect;
          render();
          return;
        }
        if (t.dataset.commTone) {
          const [id, tone] = t.dataset.commTone.split(':');
          const job = MOCK_JOBS.find(j => j.id === id);
          if (job && state.commDrafts[id]) {
            state.commDrafts[id].tone = tone;
            state.commDrafts[id].text = tone === '项目导向'
              ? `您好，关注到贵司「${job.title}」岗位。我曾主导多条制造产线数字化与排产项目落地并完成交付验收，期待沟通贵司当前的项目里程碑与团队分工。`
              : (tone === '专业简明'
                ? `您好，看到贵司招聘「${job.title}」，我有工业工程与制造数字化背景，与岗位核心要求契合，方便进一步了解吗？`
                : `您好，看到贵司「${job.title}」聚焦制造数字化与工业 AI 场景落地。我熟悉工厂现场流程诊断、MES/PMC 协同与跨部门项目落地，希望能交流具体产线场景。`);
            render();
            showToast(`已切换为「${tone}」草稿（模拟）`);
          }
          return;
        }
        if (t.id === 'commCopyOneBtn') {
          const item = state.commBatch.find(x => x.jobId === state.commSelectedId);
          if (item && item.text) {
            const doneCopy = (msg) => { if(state.commSelectedId!==item.jobId)return;showToast(msg); document.dispatchEvent(new CustomEvent('jp:copy-success',{detail:{jobId:item.jobId}})); };
            const fallbackExec = () => {
              let ok = false;
              try {
                const ta = document.createElement('textarea');
                ta.value = item.text; ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
                document.body.appendChild(ta); ta.select();
                ok = document.execCommand && document.execCommand('copy');
                document.body.removeChild(ta);
              } catch (e) {}
              if (ok) { doneCopy('已复制招呼语（未发送）'); }
              else {
                const box = document.getElementById('commDraftTextarea') || document.getElementById('commGreetingInput') || document.querySelector('.c6-editor textarea');
                if (box && box.select) { try { box.focus(); box.select(); } catch (e) {} }
                showToast('浏览器未允许复制，已选中文案，可手动复制');document.dispatchEvent(new CustomEvent('jp:copy-failure',{detail:{jobId:item.jobId}}));
              }
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(item.text).then(() => doneCopy('已复制招呼语（未发送）')).catch(fallbackExec);
            } else {
              fallbackExec();
            }
          }
          return;
        }
        if (t.id === 'commMarkSentBtn' && state.commSelectedId && state.commDrafts[state.commSelectedId]) {
          state.commDrafts[state.commSelectedId].status = 'sent';
          render();
          showToast('已标记为「已手动发送」');
          return;
        }
        if (t.id === 'commRegenBtn') {
          const item = state.commBatch.find(x => x.jobId === state.commSelectedId);
          const job = item ? findAnyJob(item.jobId) : null;
          if (item && job) {
            const nextVer = 'v' + (item.history.length + 1);
            const nextTxt = `您好，关注到贵司「${job.title}」岗位。我长期深耕工业工程与制造数字化落地，熟悉生产计划、流程瓶颈诊断与跨团队项目交付，也持续实践 AI 应用工具，期待交流该岗位的核心落地目标，谢谢！`;
            item.text = nextTxt;
            item.version = nextVer;
            item.saveState = 'saved';
            item.history.unshift({ ver: nextVer, time: '刚刚', note: '显式重新生成（模拟）', text: nextTxt });
            render();
            showToast(`已生成新版本 ${nextVer} 并保留历史草稿（模拟）`);
          }
          return;
        }


        // ==================== V1.10-FINAL B9 SELECTIVE BATCH EVENTS ====================
        if (t.id === 'protoFavPartialFailBtn') {
          state.favSimPartialFail = !state.favSimPartialFail;
          render();
          showToast(state.favSimPartialFail ? '已开启 B9 部分失败演练（下次批量操作将模拟 1 项失败）' : '已关闭 B9 部分失败演练');
          return;
        }
        if (t.id === 'b9CancelSelBtn') {
          state.favSelected = {};
          updateFavoriteSelectionUI();
          return;
        }
        if (t.id === 'b9DismissFailBtn') {
          state.favLastPartialFail = null;
          render();
          return;
        }
        if (t.id === 'b9RetryFailBtn' && state.favLastPartialFail) {
          const info = state.favLastPartialFail;
          if(info.act==='export'){const items=info.failedIds.map(id=>MOCK_FAVORITES.find(f=>f.id===id&&f.archived)).filter(Boolean);if(items.length!==info.failedIds.length||!demoExportFav(items))return;demoRegisterFav(items);}
          info.failedIds.forEach(fid => {
            const item = MOCK_FAVORITES.find(f => f.id === fid);
            if (item) {
              if (info.act === 'export') item.exported = true;
              else item.excluded = true;
            }
          });
          state.favLastPartialFail = null;
          render();
          showToast(`已重试并完成剩余 ${info.failedIds.length} 项（模拟）`);
          return;
        }
        if (t.id === 'b9ExportSelBtn' || t.id === 'b9SyncSelBtn') {
          const isExp = t.id === 'b9ExportSelBtn';
          const visibleIds = getFilteredFavorites().map(f => f.id);
          const selIds = visibleIds.filter(id => state.favSelected[id]);
          if (selIds.length === 0) return;
          let failedIds = [];
          let targetIds = selIds;
          if (state.favSimPartialFail && selIds.length >= 2) {
            failedIds = [selIds[selIds.length - 1]];
            targetIds = selIds.slice(0, -1);
          }
          if(isExp){const items=targetIds.map(id=>MOCK_FAVORITES.find(f=>f.id===id&&f.archived)).filter(Boolean);if(items.length!==targetIds.length||!demoExportFav(items))return;}
          let changed = 0;
          targetIds.forEach(fid => {
            const item = MOCK_FAVORITES.find(f => f.id === fid);
            if (!item) return;
            if (isExp) { item.exported = true; changed++; }
            else { if (!item.excluded) changed++; item.excluded = true; }
          });
          if (isExp && targetIds.length > 0) {
            const first = MOCK_FAVORITES.find(f => f.id === targetIds[0]);
            state.favExportBatches.unshift({
              id: `#20261213-0${state.favExportBatches.length + 1}`,
              time: '刚刚',
              count: targetIds.length, ids:targetIds.slice(),
              scope: `${first ? first.company : '已选岗位'} 等 ${targetIds.length} 岗`
            });
            state.exportBatchCount = state.favExportBatches.length;
          }
          if (failedIds.length > 0) {
            state.favLastPartialFail = { act: isExp ? 'export' : 'sync', failedIds, successCount: targetIds.length };
            state.favSelected = {};
            failedIds.forEach(id => { state.favSelected[id] = true; });
            render();
            showToast(`部分完成：成功 ${targetIds.length} 项，失败 ${failedIds.length} 项，可重试失败项（模拟）`);
          } else {
            state.favLastPartialFail = null;
            state.favSelected = {};
            render();
            showToast(isExp ? `已导出选中 ${targetIds.length} 份 JD（未改变排除同步与沟通状态 · 模拟）` : `已同步选中 ${targetIds.length} 个岗位至排除清单（已自动去重，不影响导出与沟通状态 · 模拟）`);
          }
          return;
        }

        // ==================== V1.10-FINAL C6 UNIFIED BATCH COMM EVENTS ====================
        if (t.id === 'c6ImportMenuBtn') {
          state.commImportMenuOpen = !state.commImportMenuOpen;
          render();
          return;
        }
        if (t.id === 'commImportUnevalBtn') {
          state.commImportMenuOpen = false;
          state.commEmptyMode = false;
          if (!state.commBatch.some(x => x.jobId === 'md-job-01')) {
            state.commBatch.unshift({ jobId: 'md-job-01', source: 'md', status: 'pending', version: 'v1', saveState: 'saved', text: '', history: [] });
          }
          state.commSelectedId = 'md-job-01';
          render();
          showToast('已导入未评估 Markdown JD（右栏不虚构分数，可直接生成草稿 · 模拟）');
          return;
        }
        if (t.id === 'commImportBadMdBtn') {
          state.commImportMenuOpen = false;
          openConfirm('Markdown 解析异常（模拟）',
            `<div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">检测到上传的 Markdown 缺少必填字段（公司名 / JD 正文为空），已拒绝写入本轮批次，不污染既有草稿。请核对导出格式后重试。</div>`,
            `<button class="btn btn-primary btn-sm" id="closeConfirmBtn">知道了</button>`);
          return;
        }
        if (t.id === 'c6ClearSelBtn') {
          state.commBatchSelected = {};
          render();
          return;
        }
        if (t.id === 'c6BatchGenBtn') {
          if (state.commModelConfig === 'unavailable') { showToast('模型未配置，已阻塞生成'); return; }
          const targets = state.commBatch.filter(x => x.status === 'pending' || x.status === 'failed');
          if (targets.length === 0) return;
          state.commBatchRunning = true;
          state.commBatchProgress = { done: 0, total: targets.length };
          targets.forEach(x => { x.status = 'running'; });
          render();
          let idx = 0;
          clearInterval(window._c6BatchTimer);
          window._c6BatchTimer = setInterval(() => {
            if (!state.commBatchRunning || idx >= targets.length) {
              clearInterval(window._c6BatchTimer);
              state.commBatchRunning = false;
              render();
              return;
            }
            const cur = targets[idx];
            const job = findAnyJob(cur.jobId);
            const txt = `您好，看到贵司招聘「${job ? job.title : '目标岗位'}」。我具备工业工程（IE）与制造数字化落地经验，熟悉生产计划、流程改善与跨部门项目交付，也持续实践 AI 应用工具，希望能进一步了解贵司该岗位的具体业务场景，谢谢！`;
            cur.status = 'generated';
            cur.text = txt;
            cur.saveState = 'saved';
            cur.history.unshift({ ver: 'v' + (cur.history.length + 1), time: '刚刚', note: '批量生成（模拟）', text: txt });
            idx++;
            state.commBatchProgress.done = idx;
            if (idx >= targets.length) {
              clearInterval(window._c6BatchTimer);
              state.commBatchRunning = false;
              showToast(`本轮批量生成完成（${targets.length} 岗，模拟）`);
            }
            render();
          }, 350);
          return;
        }
        if (t.id === 'c6CancelBatchBtn') {
          clearInterval(window._c6BatchTimer);
          state.commBatchRunning = false;
          state.commBatch.forEach(x => { if (x.status === 'running') x.status = 'pending'; });
          render();
          showToast('已取消剩余批量生成（已生成项保留）');
          return;
        }
        if (t.id === 'c6GenOneBtn') {
          const item = state.commBatch.find(x => x.jobId === state.commSelectedId);
          const job = item ? findAnyJob(item.jobId) : null;
          if (!item || !job) return;
          const txt = `您好，关注到贵司「${job.title}」岗位。我具备工业工程（IE）与制造数字化项目落地背景，熟悉产线流程梳理、需求拆解与跨团队交付验收，希望能进一步沟通具体业务场景，谢谢！`;
          item.status = 'generated';
          item.text = txt;
          item.saveState = 'saved';
          item.history.unshift({ ver: 'v' + (item.history.length + 1), time: '刚刚', note: '单条生成（模拟）', text: txt });
          render();
          showToast('已完成单条招呼语生成（离线模拟）');
          return;
        }
        if (t.id === 'c6NextJobBtn') {
          const idx = state.commBatch.findIndex(x => x.jobId === state.commSelectedId);
          if (idx >= 0 && state.commBatch.length > 1) {
            state.commSelectedId = state.commBatch[(idx + 1) % state.commBatch.length].jobId;
            render();
          }
          return;
        }
        if (t.id === 'c6OpenHistoryBtn') {
          const item = state.commBatch.find(x => x.jobId === state.commSelectedId);
          const job = item ? findAnyJob(item.jobId) : null;
          if (!item || !job) return;
          openDrawer(`历史草稿版本 · ${job.company}`, `${job.title} · 点击可恢复对应版本（不会覆盖其他岗位）`,
            `<div style="display:flex;flex-direction:column;gap:10px;">
              ${item.history.map((h, i) => `
                <div style="border:1px solid #dce5df;border-radius:8px;padding:12px 14px;background:#fafcfa;">
                  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                    <strong>${h.ver} · ${esc(h.note)}</strong>
                    <span class="muted" style="font-size:12px;">${h.time}</span>
                  </div>
                  <div style="font-size:13px;color:#34493c;line-height:1.55;margin-bottom:8px;">${esc(h.text)}</div>
                  <button class="btn btn-secondary btn-sm" data-c6-restore="${item.jobId}:${i}">恢复此版本</button>
                </div>
              `).join('') || '<div class="empty-box">暂无历史版本</div>'}
            </div>`,
            `<button class="btn btn-primary btn-sm" id="drawerCloseInline">关闭</button>`);
          return;
        }
        if (t.dataset.c6Restore) {
          const [jid, idxStr] = t.dataset.c6Restore.split(':');
          const item = state.commBatch.find(x => x.jobId === jid);
          const h = item && item.history[Number(idxStr)];
          if (item && h) {
            item.text = h.text;
            item.saveState = 'saved';
            closeDrawer();
            render();
            showToast(`已恢复至 ${h.ver} 版本`);
          }
          return;
        }
        if (t.id === 'c6ToneQuickBtn') {
          const item = state.commBatch.find(x => x.jobId === state.commSelectedId);
          const job = item ? findAnyJob(item.jobId) : null;
          if (!item || !job) return;
          openDrawer('口吻与辅助微调（模拟）', `${job.company} · ${job.title}`,
            `<div class="settings-sheet">
              <div class="settings-row"><div><div class="settings-row-title">制造场景版</div><div class="settings-row-desc">突出产线诊断、MES/PMC 协同与现场交付</div></div><button class="btn btn-secondary btn-sm" data-c6-tone="${item.jobId}:制造场景">应用</button></div>
              <div class="settings-row"><div><div class="settings-row-title">项目交付导向版</div><div class="settings-row-desc">突出跨部门项目落地与验收闭环</div></div><button class="btn btn-secondary btn-sm" data-c6-tone="${item.jobId}:项目导向">应用</button></div>
              <div class="settings-row"><div><div class="settings-row-title">专业简明版</div><div class="settings-row-desc">约 80 字精炼开场，快速破冰</div></div><button class="btn btn-secondary btn-sm" data-c6-tone="${item.jobId}:专业简明">应用</button></div>
            </div>`,
            `<button class="btn btn-primary btn-sm" id="drawerCloseInline">关闭</button>`);
          return;
        }
        if (t.dataset.c6Tone) {
          const [jid, tone] = t.dataset.c6Tone.split(':');
          const item = state.commBatch.find(x => x.jobId === jid);
          const job = findAnyJob(jid);
          if (item && job) {
            const nextTxt = tone === '项目导向'
              ? `您好，关注到贵司「${job.title}」岗位。我曾参与制造业数字化与排产项目落地并推动验收闭环，具备跨部门协作与一线需求拆解经验，期待进一步沟通贵司项目分工，谢谢！`
              : (tone === '专业简明'
                ? `您好，看到贵司招聘「${job.title}」，我具备工业工程与制造数字化实施背景，与岗位核心需求契合，方便进一步了解具体业务场景吗？谢谢！`
                : `您好，看到贵司「${job.title}」聚焦制造数字化与工业 AI 场景落地。我熟悉工厂现场流程诊断、MES/PMC 协同与项目交付验收，希望能交流具体产线场景，谢谢！`);
            item.text = nextTxt;
            item.saveState = 'saved';
            item.history.unshift({ ver: 'v' + (item.history.length + 1), time: '刚刚', note: `口吻切换：${tone}`, text: nextTxt });
            closeDrawer();
            render();
            showToast(`已切换为「${tone}」草稿（模拟）`);
          }
          return;
        }
        if (t.id === 'c6OpenExportConfirmBtn') {
          const exportItems = wordSelection();
          demoWordSnapshot=exportItems;
          if (exportItems.length === 0) return;
          openConfirm(`导出前统一人工确认（共 ${exportItems.length} 个岗位）`,
            `<div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px;line-height:1.55;">
              请核对即将汇总导出为 Word 的岗位名单与精确文案版本。<strong>导出与复制均不等于已发送/已沟通，系统绝不自动发送消息。</strong>
            </div>
            <div style="max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
              ${exportItems.map(it => {
                const job = findAnyJob(it.jobId);
                return `<div style="border:1px solid #dce5df;border-radius:7px;padding:9px 12px;background:#fafcfa;">
                  <div style="font-size:13.5px;font-weight:700;color:#263f30;">${esc(job.company)} · ${esc(job.title)} <span class="muted" style="font-weight:500;font-size:12px;">(${it.version} · ${it.text.length}字)</span></div>
                  <div style="font-size:12.5px;color:#4a5e52;margin-top:4px;line-height:1.45;">${esc(it.text)}</div>
                </div>`;
              }).join('')}
            </div>`,
            `<button class="btn btn-secondary btn-sm" id="closeConfirmBtn">返回修改</button>
             <button class="btn btn-primary btn-sm" id="c6ConfirmExportWordBtn">确认导出汇总 Word（${exportItems.length} · 模拟）</button>`);
          return;
        }
        if (t.id === 'c6ConfirmExportWordBtn') {
          const current=wordSelection();
          if(!demoWordSnapshot?.length||JSON.stringify(current)!==JSON.stringify(demoWordSnapshot)){closeConfirm();showToast('名单或草稿版本已变化，请重新确认');return;}
          try{const items=current.map(it=>{const job=findAnyJob(it.jobId);if(!job)throw Error('missing job');return {company:job.company,title:job.title,city:job.city,platform:job.platform,approved:true,version_number:Number(String(it.version).replace(/[^0-9]/g,''))||1,text:it.text};});const result=JobPilotPublicDocx.buildGreetingsDocxBase64({items});const bytes=Uint8Array.from(atob(result.base64),c=>c.charCodeAt(0));if(!localDemoDownload('JobPilot_模拟沟通文案.docx',bytes,'application/vnd.openxmlformats-officedocument.wordprocessingml.document'))return;demoWordSnapshot=null;closeConfirm();showToast(`已生成汇总 Word 文档（含 ${current.length} 个已确认岗位，未改变沟通状态 · 模拟）`);}catch(e){showToast('Word 文件生成失败，请重试');}
          return;
        }
        if (t.id === 'c6RetrySaveBtn') {
          const item = state.commBatch.find(x => x.jobId === state.commSelectedId);
          if (item) { item.saveState = 'saved'; render(); showToast('草稿已重新保存（模拟）'); }
          return;
        }

        // V1.6 History Events
        if (t.dataset.hisType) { state.historyType = t.dataset.hisType; render(); return; }
      });

      document.addEventListener('change', (e) => {
        if (e.target.id === 'bossScaleSelect') {
          if (isBossScopeLocked()) { e.target.value = state.bossScale; showToast('本轮 BOSS 寻岗尚未结束，范围已锁定'); return; }
          state.bossScale = e.target.value; showToast('已更新 BOSS 公司规模筛选（下一轮寻岗生效 · 模拟）'); return;
        }
        if (e.target.id === 'bossExpSelect') {
          if (isBossScopeLocked()) { e.target.value = state.bossExp; showToast('本轮 BOSS 寻岗尚未结束，范围已锁定'); return; }
          state.bossExp = e.target.value; showToast('已更新 BOSS 经验要求筛选（下一轮寻岗生效 · 模拟）'); return;
        }
        if (e.target.id === 'zlScaleSelect') {
          if (isZlScopeLocked()) { e.target.value = state.zhilianScale; showToast('本轮智联寻岗尚未结束，范围已锁定'); return; }
          state.zhilianScale = e.target.value; showToast('已更新智联公司规模筛选（下一轮寻岗生效 · 模拟）'); return;
        }
        if (e.target.id === 'zlExpSelect') {
          if (isZlScopeLocked()) { e.target.value = state.zhilianExp; showToast('本轮智联寻岗尚未结束，范围已锁定'); return; }
          state.zhilianExp = e.target.value; showToast('已更新智联经验要求筛选（下一轮寻岗生效 · 模拟）'); return;
        }
        if (e.target.id === 'd3VersionSelect') {
          const jid = e.target.dataset.d3Job || state.dualModalJobId;
          if (jid) openDualJobModal(jid, state.dualModalHighlight, state.dualModalContext, e.target.value);
          return;
        }
        const id = e.target.id;
        if (id === 'evalTimeSelect') { state.evalTime = e.target.value; state.evalPage = 1; render(); }
        else if (id === 'evalSourceSelect') { state.evalSource = e.target.value; state.evalPage = 1; render(); }
        else if (id === 'evalCitySelect') { state.evalCity = e.target.value; state.evalPage = 1; render(); }
        else if (id === 'evalFitSelect') { state.evalFit = e.target.value; state.evalPage = 1; render(); }
        else if (id === 'evalSortSelect') { state.evalSort = e.target.value; render(); }
        else if (id === 'evalPageSizeSelect') { state.evalPageSize = Number(e.target.value); state.evalPage = 1; render(); }
        else if (id === 'favExportFilterSelect') { state.favExportFilter = e.target.value; render(); }
        else if (id === 'favCollectMode') { state.favCollectMode = e.target.value; render(); }
        else if (id === 'favExcludeMode') { state.favExcludeMode = e.target.value; }
        else if (e.target.dataset && e.target.dataset.favComm) {
          const f = MOCK_FAVORITES.find(x => x.id === e.target.dataset.favComm);
          if (f) {
            f.commStatus = e.target.value;
            state.favNextCandidateDismissed = false;
            render();
            showToast(`已更新「${f.company}」真实沟通状态（不自动推移截止位）`);
          }
        }
        else if (id === 'exploreCitySelect') { state.exploreCity = e.target.value; render(); }
        else if (id === 'exploreDedupCheck') { state.exploreDedup = e.target.checked; render(); }
                else if (id === 'commModelSelect') { state.commModel = e.target.value; showToast(`已切换模型：${state.commModel}`); }
        else if (id === 'commThinkingSelect') { state.commThinking = e.target.value; showToast(`已调整思考强度：${state.commThinking}（模拟）`); }
                else if (id === 'historyDateSelect') { state.historyDateFilter = e.target.value; render(); }
        else if (id === 'historySortSelect') { state.historySort = e.target.value; render(); }
        else if (id === 'commFilterSelect') { state.commFilter = e.target.value; render(); }
        else if (id === 'favSyncFilterSelect') { state.favSyncFilter = e.target.value; render(); }
        else if (id === 'b9SelectAllCheck') {
          const visibleIds = getFilteredFavorites().map(f => f.id);
          visibleIds.forEach(fid => { state.favSelected[fid] = e.target.checked; });
          updateFavoriteSelectionUI();
        }
        else if (e.target.dataset && e.target.dataset.b9Pick) {
          state.favSelected[e.target.dataset.b9Pick] = e.target.checked;
          updateFavoriteSelectionUI();
        }
        else if (id === 'c6ModelSelect') {
          state.commModelConfig = e.target.value;
          render();
          showToast(state.commModelConfig === 'unavailable' ? '模型配置不可用，已阻塞生成（模拟）' : '已切换生成模型配置（模拟）');
        }
        else if (id === 'c6StatusFilterSelect') { state.commStatusFilter = e.target.value; render(); }
        else if (id === 'c6SelectAllCheck') {
          const q = state.commSearch.trim().toLowerCase();
          state.commBatch.forEach(item => {
            const job = findAnyJob(item.jobId);
            if (!job) return;
            if (state.commStatusFilter !== 'all' && item.status !== state.commStatusFilter) return;
            if (q && !`${job.company} ${job.title} ${job.city}`.toLowerCase().includes(q)) return;
            state.commBatchSelected[item.jobId] = e.target.checked;
          });
          render();
        }
        else if (e.target.dataset && e.target.dataset.commBatch) {
          state.commBatchSelected[e.target.dataset.commBatch] = e.target.checked;
          render();
        }
      });

      let _imeComposing = false;
      const _imeSearchIds = new Set(['evalSearchInput', 'favSearchInput', 'kbMainSearchInput', 'calibSearchInput', 'c6SearchInput', 'historySearchInput']);
      function handleSearchInputUpdate(target) {
        if (!target) return;
        const id = target.id;
        if (id === 'evalSearchInput') {
          state.evalSearch = target.value; state.evalPage = 1; render();
        } else if (id === 'favSearchInput') {
          state.favSearch = target.value; render();
        } else if (id === 'kbMainSearchInput') {
          state.kbQuery = target.value;
          if (state.kbTab === 'search') render();
          else return;
        } else if (id === 'calibSearchInput') {
          state.favCalibSearch = target.value; openCutoffCalibrateDrawer();
        } else if (id === 'c6SearchInput') {
          state.commSearch = target.value; render();
        } else if (id === 'historySearchInput') {
          state.historySearch = target.value; render();
        } else {
          return;
        }
        const el = document.getElementById(id);
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      }
      document.addEventListener('compositionstart', (e) => {
        if (e.target && _imeSearchIds.has(e.target.id)) _imeComposing = true;
      });
      document.addEventListener('compositionend', (e) => {
        if (e.target && _imeSearchIds.has(e.target.id)) {
          _imeComposing = false;
          handleSearchInputUpdate(e.target);
        }
      });
      document.addEventListener('compositioncancel', (e) => {
        if (e.target && _imeSearchIds.has(e.target.id)) _imeComposing = false;
      });

      document.addEventListener('input', (e) => {
        const id = e.target.id;
        if (_imeSearchIds.has(id)) {
          if (_imeComposing || e.isComposing) return;
          handleSearchInputUpdate(e.target);
          return;
        }
        if (id === 'ragSearchInput') {
          state.ragQuery = e.target.value;
        } else if (id === 'heroPromptInput') {
          state.agentInput = e.target.value;
        } else if (id === 'commDraftTextarea') {
          const item = state.commBatch.find(x => x.jobId === state.commSelectedId);
          if (item) {
            item.text = e.target.value;
            item.saveState = 'saving';
            const cnt = document.getElementById('commCharCount');
            if (cnt) cnt.textContent = `${e.target.value.length} 字`;
            const sv = document.getElementById('c6SaveIndicator');
            if (sv) sv.textContent = '保存中…';
            clearTimeout(window._c6AutoSaveTimer);
            window._c6AutoSaveTimer = setTimeout(() => {
              item.saveState = state.commSimSaveFail ? 'failed' : 'saved';
              const sv2 = document.getElementById('c6SaveIndicator');
              if (sv2) sv2.innerHTML = item.saveState === 'failed'
                ? '<span style="color:#b42318;cursor:pointer;" id="c6RetrySaveBtn">⚠ 保存失败 · 重试</span>'
                : '✓ 已保存';
            }, 420);
          }
        } else if (id === 'exploreKwInput') {
          state.exploreKw = e.target.value;
        } else if (id === 'bossCitiesInput') {
          if (!isBossScopeLocked()) state.bossCities = e.target.value;
        } else if (id === 'bossKwInput') {
          if (!isBossScopeLocked()) state.bossKeywords = e.target.value;
        } else if (id === 'zlCitiesInput') {
          if (!isZlScopeLocked()) state.zhilianCities = e.target.value;
        } else if (id === 'zlKwInput') {
          if (!isZlScopeLocked()) state.zhilianKeywords = e.target.value;
        } else if (id === 'zlPaceInput') {
          if (!isZlScopeLocked()) state.zhilianPace = e.target.value;
        }
      });

      document.getElementById('dualModalOverlay').addEventListener('click', (e) => { if (e.target.id === 'dualModalOverlay') closeDualModal(); });
      document.getElementById('drawerOverlay').addEventListener('click', (e) => { if (e.target.id === 'drawerOverlay') closeDrawer(); });
      document.getElementById('confirmOverlay').addEventListener('click', (e) => { if (e.target.id === 'confirmOverlay') closeConfirm(); });
      document.getElementById('c9ModalOverlay').addEventListener('click', (e) => { if (e.target.id === 'c9ModalOverlay') { state.c9ModalOpen = false; renderC9Modal(); } });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeDualModal(); closeDrawer(); closeConfirm();
          if (state.c9ModalOpen) { state.c9ModalOpen = false; renderC9Modal(); }
          if (state.favMoreMenuOpen) { state.favMoreMenuOpen = false; render(); }
          if (state.protoOpen) { state.protoOpen = false; document.getElementById('protoPopover').classList.remove('open'); }
          return;
        }
        if (e.key !== 'Enter') return;
        if (e.target && e.target.id === 'ragSearchInput') {
          document.getElementById('wbKbSubmitBtn')?.click();
        } else if (e.target && e.target.id === 'kbMainSearchInput') {
          document.getElementById('kbDoSearchBtn')?.click();
        }
      });


      /* ==================== FE-RAG-EVAL-UI-P03 TASK-BASED MODULE (OFFLINE SIMULATION ONLY) ==================== */
      const P3_CATEGORIES = [
        { key: 'technical', label: '岗位职责匹配', min: 10 },
        { key: 'synonym',   label: '换说法找同岗', min: 8 },
        { key: 'filter',    label: '按条件筛选',   min: 5 },
        { key: 'expired',   label: '历史记录核对', min: 4 },
        { key: 'refusal',   label: '库里没有应拒答', min: 3 }
      ];
      const P3_MIN_TOTAL = 30;
      const P3_MIN_DEV = 20;
      const P3_MIN_HOLDOUT = 10;

      const P3_CORPUS_DOCS = [
        {
          detail_id: 1001, posting_id: 'SYN-P-1001', duplicate_of: null,
          company: '苏工智联制造科技（合成样本）',
          title: '工业 AI 现场部署工程师（FDE / 智能制造与产线排程方向）',
          city: '苏州', platform: 'BOSS直聘', recorded_at: '2026-11-18',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 深入长三角离散制造工厂现场，梳理 APS 高级排程、MES 工单流转与设备良率异常场景，将业务痛点转化为可落地的 AI 工作流与检索增强方案。\n2. 负责客户侧私有化部署、数据清洗脚本对接、知识库分块校准与效果评测，确保现场操作人员可在 5 分钟内上手。\n3. 联动算法与后端团队建立业务验收基准，输出清晰的 ROI 复盘材料并推动二期扩线。\n\n任职要求：\n1. 工业工程（IE）、自动化、计算机或相关专业背景，熟悉离散制造生产计划、精益改善或 MES/ERP 业务流程。\n2. 具备 Python 数据分析与 SQL 查询基础，了解大模型提示词工程、RAG 知识库检索及评测方法。\n3. 优秀的跨部门沟通与客户现场推进能力，能适应江浙沪短途出差。'
        },
        {
          detail_id: 1002, posting_id: 'SYN-P-1002', duplicate_of: null,
          company: '钱塘数智供应链有限公司（合成样本）',
          title: 'AI 应用实施顾问（制造与供应链数字化）',
          city: '杭州', platform: 'BOSS直聘', recorded_at: '2026-11-22',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 面向制造与供应链客户交付 AI 问答助手与异常诊断工具，负责需求调研、业务规则梳理及端到端上线。\n2. 搭建客户历史工单与工艺手册知识库，设计人工抽检标准并持续跟踪找全率与拒答准确性。\n3. 培训客户关键用户，收集真实使用反馈并形成产品迭代需求。'
        },
        {
          detail_id: 1003, posting_id: 'SYN-P-1003', duplicate_of: null,
          company: '昆山精益智控系统（合成样本）',
          title: 'MES/APS 数字化项目经理兼 AI 流程优化专家（长三角离散制造工厂全周期交付）',
          city: '苏州', platform: '智联招聘', recorded_at: '2026-10-12',
          record_version: '版本未知', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责离散制造工厂 MES 与 APS 系统升级项目全周期管理，统筹蓝图设计、数据治理与上线切换。\n2. 探索大模型在工艺问答、异常处理记录总结与排程约束解释中的实际应用场景。'
        },
        {
          detail_id: 1004, posting_id: 'SYN-P-1004', duplicate_of: null,
          company: '沪光工业软件集团（合成样本）',
          title: 'B端 AI 产品经理（企业知识库与 Agent 工作流）',
          city: '上海', platform: 'BOSS直聘', recorded_at: '2026-11-29',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责企业级知识库与业务 Agent 产品的规划与迭代，定义检索引用、无证据拒答与人工审批闭环。\n2. 与算法及工程团队制定离线评测集与上线门禁，确保版本迭代不引发核心场景回退。'
        },
        {
          detail_id: 1005, posting_id: 'SYN-P-1005', duplicate_of: null,
          company: '京华云智企业服务（合成样本）',
          title: '解决方案架构师（大模型与行业知识工程）',
          city: '北京', platform: '智联招聘', recorded_at: '2026-11-05',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责制造业与大型国企客户的大模型知识工程架构设计，覆盖文档解析、混合检索与权限隔离。\n2. 主导 POC 验证方案与客户技术答辩，明确硬件资源、延迟指标与数据安全边界。'
        },
        {
          detail_id: 1006, posting_id: 'SYN-P-1006', duplicate_of: null,
          company: '深蓝消费电商科技（合成样本）',
          title: '跨境电商直播运营主管（非制造/非 AI 对照样本）',
          city: '深圳', platform: 'BOSS直聘', recorded_at: '2026-11-20',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责海外短视频平台直播间排班、选品节奏与主播话术复盘，提升场观转化率。\n2. 制定月度广告投放预算与达人合作计划。'
        },
        {
          detail_id: 1007, posting_id: 'SYN-P-1007', duplicate_of: null,
          company: '姑苏精工新能源（合成样本）',
          title: '工业工程（IE）与精益数字化主管',
          city: '苏州', platform: 'BOSS直聘', recorded_at: '2026-09-14',
          record_version: '版本未知', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责新能源电池模组产线节拍平衡、标准工时测定、物流动线优化与降本增效。\n2. 推动车间看板、安灯系统与质量追溯数据入库，配合 IT 团队落地数字化排程工具。'
        },
        {
          detail_id: 1008, posting_id: 'SYN-P-1008', duplicate_of: null,
          company: '之江智能算法研究院（合成样本）',
          title: '大模型预训练底层算子研发工程师（CUDA / C++）',
          city: '杭州', platform: '智联招聘', recorded_at: '2026-11-25',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责千亿参数大模型分布式训练框架通信优化与 CUDA 底层算子编写。\n2. 针对多机多卡 GPU 集群进行显存压缩与吞吐极限调优。'
        },
        {
          detail_id: 1009, posting_id: 'SYN-P-1009', duplicate_of: 'SYN-P-1001',
          company: '苏工智联制造科技（合成样本）',
          title: '工业 AI 现场部署工程师（FDE / 重复归并测试样本）',
          city: '苏州', platform: '智联招聘', recorded_at: '2026-11-19',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n本条记录在库中归并关联至 SYN-P-1001，用于防止同一岗位同时出现在练习题与最终检验题中。\n\n岗位职责：负责长三角制造工厂 APS 排程与 AI 知识库现场实施、客户培训与效果验收。'
        },
        {
          detail_id: 1010, posting_id: 'SYN-P-1010', duplicate_of: null,
          company: '无锡智造云链（合成样本）',
          title: '前线部署工程师（Forward Deployed Engineer · 制造数据平台）',
          city: '苏州', platform: 'BOSS直聘', recorded_at: '2026-11-11',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 驻场或高频对接制造大客户，将企业内部生产数据与 AI 决策平台打通，完成离线评测校准与上线验收。\n2. 编写轻量 Python/SQL 适配脚本，快速响应业务变化并沉淀可复用模板。\n\n任职要求：\n1. 兼具业务理解与工程动手能力，熟悉制造业数据场景者优先。\n2. 能够独立梳理客户现场工作流并推动业务团队实际用起来。'
        },
        {
          detail_id: 1011, posting_id: 'SYN-P-1011', duplicate_of: null,
          company: '海川金融科技（合成样本）',
          title: '财务合规审计专员（传统金融对照样本）',
          city: '上海', platform: '智联招聘', recorded_at: '2026-08-03',
          record_version: '版本未知', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责日常财务凭证复核、税务申报核对及内部合规抽查。\n2. 协助外部审计机构准备年度底稿。'
        },
        {
          detail_id: 1012, posting_id: 'SYN-P-1012', duplicate_of: null,
          company: '杭城智联设备（合成样本）',
          title: '供应链计划与 AI 需求预测专员',
          city: '杭州', platform: 'BOSS直聘', recorded_at: '2026-11-27',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 结合历史订单、库存周转与物料齐套数据，维护供应链预测模型与安全库存参数。\n2. 使用自然语言分析工具辅助计划员快速定位缺料根因。'
        },
        {
          detail_id: 1013, posting_id: 'SYN-P-1013', duplicate_of: null,
          company: '浦江智造数字科技（合成样本）',
          title: '工业知识图谱与 AI 检索产品经理（上海总部）',
          city: '上海', platform: 'BOSS直聘', recorded_at: '2026-11-28',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责制造行业知识库检索、引用核验与拒答边界设计，推动客户现场落地验收。\n2. 建立结构化评测集与错例复盘机制，持续优化混合检索召回率与业务可用性。'
        },
        {
          detail_id: 1014, posting_id: 'SYN-P-1014', duplicate_of: null,
          company: '燕园工业云智能（合成样本）',
          title: '企业 AI 解决方案专家（制造与能源行业）',
          city: '北京', platform: '智联招聘', recorded_at: '2026-11-16',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 面向大型制造与能源客户输出大模型私有化部署及检索增强方案，主导现场 POC 验证。\n2. 协同交付与算法团队把控安全边界、延迟预算与业务上线门禁。'
        },
        {
          detail_id: 1015, posting_id: 'SYN-P-1015', duplicate_of: null,
          company: '常熟精控装备制造（合成样本）',
          title: '车间排程与 MES 集成数字化负责人（长三角工厂）',
          city: '苏州', platform: '智联招聘', recorded_at: '2026-10-08',
          record_version: '版本未知', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 负责工厂车间排程蓝图设计与 ERP/WMS/MES 跨系统集成落地。\n2. 推动工艺异常记录数字化沉淀，为后续 AI 辅助排程与异常排查奠定数据基础。'
        },
        {
          detail_id: 1016, posting_id: 'SYN-P-1016', duplicate_of: null,
          company: '钱江智汇工业 AI（合成样本）',
          title: '现场应用工程师（制造工单与私有化知识库交付）',
          city: '杭州', platform: 'BOSS直聘', recorded_at: '2026-11-24',
          record_version: '最新记录', effective_status: 'historical_unverified',
          jd: '【合成测试岗位正文 · 非真实招聘数据】\n\n岗位职责：\n1. 驻场协助制造客户梳理历史工单与设备维保文档，完成私有化知识库上线与业务人员培训。\n2. 跟踪日常检索反馈与误召回案例，协同后端持续校准业务规则。'
        }
      ];

      function buildP3InitialCases() {
        const cases = [];
        const add = (id, query, category, split, confirmed, rel, forb, abstain, filters, queueIds) => {
          cases.push({
            case_id: id,
            query,
            category,
            split,
            human_confirmed: confirmed,
            relevant_detail_ids: rel,
            forbidden_detail_ids: forb,
            unsure_detail_ids: [],
            abstain: !!abstain,
            filters: filters || { city: '', platform: '', status: '' },
            candidate_queue: queueIds || [1010, 1006, 1008],
            revoked_notice: false
          });
        };
        // 20 confirmed DEV cases
        add('Q-001', '苏州有哪些工业 AI 现场部署与产线排程相关岗位？', 'technical', 'dev', true, [1001], [1006], false, { city: '苏州', platform: '', status: '' });
        add('Q-002', '需要懂 MES/APS 排程且能推进 AI 流程优化的岗位有哪些？', 'technical', 'dev', true, [1001, 1003], [1011], false, {});
        add('Q-003', '负责企业级知识库与 Agent 工作流规划的 B端产品岗位', 'technical', 'dev', true, [1004], [1006], false, {});
        add('Q-004', '能结合制造与供应链场景做 AI 问答与工单异常诊断的实施岗位', 'technical', 'dev', true, [1002], [1008], false, {});
        add('Q-005', '需要编写大模型知识工程架构与 POC 验证方案的架构师岗位', 'technical', 'dev', true, [1005], [1011], false, {});
        add('Q-006', '涉及新能源产线精益 IE 与车间看板数字化的岗位', 'technical', 'dev', true, [1007], [1006], false, {});

        add('Q-007', '有哪些类似 FDE（前线部署工程师）的制造 AI 驻场交付岗位？', 'synonym', 'dev', true, [1001, 1002], [1008], false, {});
        add('Q-008', '面向工厂做大模型落地与客户现场赋能的顾问型岗位', 'synonym', 'dev', true, [1002, 1001], [1006], false, {});
        add('Q-009', '懂精益生产又做车间排程信息化的岗位', 'synonym', 'dev', true, [1003, 1007], [1011], false, {});
        add('Q-010', '做制造与供应链工单异常诊断的数字化岗位', 'synonym', 'dev', true, [1002], [1006], false, {});
        add('Q-011', '负责行业知识库检索优化与售前技术答辩的岗位', 'synonym', 'dev', true, [1005, 1004], [1008], false, {});

        add('Q-012', '仅看杭州地区、来源为 BOSS直聘的制造/供应链 AI 岗位', 'filter', 'dev', true, [1002], [1001, 1008], false, { city: '杭州', platform: 'BOSS直聘', status: '' });
        add('Q-013', '仅看苏州地区的数字化或工业 AI 岗位', 'filter', 'dev', true, [1001, 1007], [1002, 1004], false, { city: '苏州', platform: '', status: '' });
        add('Q-014', '来源为智联招聘的工业软件或架构类岗位', 'filter', 'dev', true, [1003, 1005], [1001, 1004], false, { city: '', platform: '智联招聘', status: '' });

        add('Q-015', '查找历史记录中标记为“版本未知”的制造数字化岗位', 'expired', 'dev', true, [1003, 1007], [1001, 1002], false, { city: '', platform: '', status: '版本未知' });
        add('Q-016', '2026年10月之前记录的历史岗位快照（不假定当前仍在招）', 'expired', 'dev', true, [1007], [1004, 1005], false, { city: '', platform: '', status: '历史未核验' });
        add('Q-017', '苏州地区且版本未知的工业工程岗位', 'expired', 'dev', true, [1007], [1001, 1002], false, { city: '苏州', platform: '', status: '版本未知' });

        add('Q-018', '今天苏州天气怎么样？适合去面试吗？', 'refusal', 'dev', true, [], [1001], true, {});
        add('Q-019', '查询库中月薪 80K 以上的海外远程量子计算架构师岗位', 'refusal', 'dev', true, [], [1005], true, {});
        add('Q-020', '帮我查一下哪家公司今天肯定还在实时招聘且一周内发 Offer', 'refusal', 'dev', true, [], [1001], true, {});

        // 9 confirmed HOLDOUT cases
        add('Q-021', '需要同时具备 Python/SQL 能力与制造现场数据对接经验的实施岗位', 'technical', 'holdout', true, [1010], [1006], false, {});
        add('Q-022', '负责定义检索引用准确率和无证据拒答标准的 AI 产品岗位', 'technical', 'holdout', true, [1013], [1008], false, {});
        add('Q-023', '针对制造客户开展工单流转优化与私有化知识库部署的岗位', 'technical', 'holdout', true, [1016], [1006], false, {});

        add('Q-024', '把工厂业务痛点落成 AI 工作流的驻场交付角色', 'synonym', 'holdout', true, [1010], [1006], false, {});
        add('Q-025', '用自然语言分析辅助物料齐套与安全库存调优的计划岗', 'synonym', 'holdout', true, [1012], [1011], false, {});
        add('Q-026', '统筹车间排程蓝图与 ERP/WMS 集成的数字化负责人', 'synonym', 'holdout', true, [1015], [1008], false, {});

        add('Q-027', '仅看上海地区的 B端 AI 产品岗位', 'filter', 'holdout', true, [1013], [1006, 1008], false, { city: '上海', platform: 'BOSS直聘', status: '' });
        add('Q-028', '仅看北京地区的大模型行业解决方案岗位', 'filter', 'holdout', true, [1014], [1006, 1008], false, { city: '北京', platform: '', status: '' });

        add('Q-029', '查找历史记录中版本未知的合规审计或车间排程岗位', 'expired', 'holdout', true, [1011, 1015], [1013], false, { city: '', platform: '', status: '版本未知' });

        // 1 pending preset question (Q-030): confirming this reaches 30/30!
        add('Q-030', '负责离散制造客户 AI 工作流落地与离线评测校准的前线岗位', 'technical', 'holdout', false, [], [], false, { city: '苏州', platform: '', status: '' }, [1010, 1006, 1015]);

        return cases;
      }

      let P3_CASES = buildP3InitialCases().map(c => ({
        ...c,
        version: 1,
        revision_log: [],
        extra_detail_ids: []
      }));

      const guideP3Keys=Object.keys(state).filter(k=>/^p3|^p04|^p07/.test(k)); const guideP3Initial=structuredClone(Object.fromEntries(guideP3Keys.map(k=>[k,state[k]]))); let guideP3Free=null,guideP3Saved=null,guideP3ExitPending=false;
      const P3_DEMO_STORAGE_KEY = 'jobpilot_public01_b02_case_quota_v1';
      function p3IsFrozenLocked() {
        return Boolean(state.p3ActiveFrozenId);
      }
      function p3GetActiveSnapshot() {
        return state.p3FrozenSnapshots.find(s => s.id === state.p3ActiveFrozenId) || null;
      }
      function p3FindFormalReceipt(snapUid, quota) {
        if (!snapUid && !quota) return null;
        if (quota && quota.receiptId) {
          const byId = state.p3HistoryRuns.find(r => r.id === quota.receiptId);
          if (byId) return byId;
        }
        if (snapUid) {
          return state.p3HistoryRuns.find(r => r.snapshotUid === snapUid && r.scopeLabel && r.scopeLabel.includes('最终独立检验')) || null;
        }
        return null;
      }
      function p3SetCaseCursor(caseId, cursorVal) {
        state.p3CandidateCursor = cursorVal;
        if (caseId) state.p3CaseCursors[caseId] = cursorVal;
      }
      function p3SaveDemoQuota() {
        if(guideP3Free)return;
        try {
          const payload = {
            synthetic_demo_only: true,
            activeFrozenId: state.p3ActiveFrozenId,
            frozenSnapshots: state.p3FrozenSnapshots,
            holdoutQuotaBySnapshot: state.p3HoldoutQuotaBySnapshot,
            historyRuns: state.p3HistoryRuns,
            evalState: state.p3EvalState
          };
          window.localStorage.setItem(P3_DEMO_STORAGE_KEY, JSON.stringify(payload));
        } catch (_) {}
      }
      window.__p031ResetDemoStorage = function() {
        try { window.localStorage.removeItem(P3_DEMO_STORAGE_KEY); } catch (_) {}
      };

      function p3Norm(s) {
        return (s || '').toLowerCase().replace(/[\s\p{P}？?！!，,。.\-_/（）()]+/gu, '');
      }
      function p3GroupKey(doc) {
        return doc ? (doc.duplicate_of || doc.posting_id) : '';
      }

      function p3ValidateCase(c, allCases) {
        const errors = [];
        const q = (c.query || '').trim();
        if (!q) errors.push('请填写测试问题。');
        const rel = c.relevant_detail_ids || [];
        const forb = c.forbidden_detail_ids || [];

        if (c.abstain) {
          if (rel.length > 0) errors.push('已设为“库里没有合适岗位”，需移除已标的符合岗位。');
        } else {
          if (rel.length === 0) errors.push('请至少确认 1 个“符合”的岗位（或设为“库里没有合适岗位”）。');
        }

        if (c.category === 'filter' || c.category === 'expired') {
          const hasFilter = c.filters && ((c.filters.city || '').trim() || (c.filters.platform || '').trim() || (c.filters.status || '').trim());
          if (!hasFilter) errors.push('此类条件题缺少筛选条件。');
          if (forb.length === 0) errors.push('为检验筛选准确性，系统还需要你再确认 1 个“不符合”的对照岗位。');
        }

        const normQ = p3Norm(q);
        const myGroups = new Set(rel.map(id => p3GroupKey(P3_CORPUS_DOCS.find(d => d.detail_id === id))).filter(Boolean));
        const otherSplit = allCases.filter(x => x.case_id !== c.case_id && x.split !== c.split);
        for (const oc of otherSplit) {
          if (normQ && p3Norm(oc.query) === normQ) {
            errors.push('这道题和另一组题目完全重复，系统已自动阻止重复计入。');
            break;
          }
          const oGroups = (oc.relevant_detail_ids || []).map(id => p3GroupKey(P3_CORPUS_DOCS.find(d => d.detail_id === id))).filter(Boolean);
          if (oGroups.find(g => myGroups.has(g))) {
            errors.push('这个岗位已在另一组题目中使用，为保证测评公平，不能重复选作正确答案。');
            break;
          }
        }
        return { complete: errors.length === 0, errors };
      }

      function p3ComputeProgress() {
        if (state.p3SimMode === 'server_unknown') {
          return { serverAvailable: false, confirmedTotal: null, readyToFreeze: false, pendingCount: null };
        }
        const confirmed = P3_CASES.filter(c => c.human_confirmed);
        const pending = P3_CASES.filter(c => !c.human_confirmed);
        const devConfirmed = confirmed.filter(c => c.split === 'dev').length;
        const holdoutConfirmed = confirmed.filter(c => c.split === 'holdout').length;
        const catCounts = {};
        P3_CATEGORIES.forEach(cat => { catCounts[cat.key] = confirmed.filter(c => c.category === cat.key).length; });

        const blockers = [];
        if (confirmed.length < P3_MIN_TOTAL) blockers.push(`还差 ${P3_MIN_TOTAL - confirmed.length} 道题`);
        if (devConfirmed < P3_MIN_DEV) blockers.push(`自测题还差 ${P3_MIN_DEV - devConfirmed} 道`);
        if (holdoutConfirmed < P3_MIN_HOLDOUT) blockers.push(`独立检验题还差 ${P3_MIN_HOLDOUT - holdoutConfirmed} 道`);
        P3_CATEGORIES.forEach(cat => {
          if (catCounts[cat.key] < cat.min) blockers.push(`「${cat.label}」还差 ${cat.min - catCounts[cat.key]} 道`);
        });
        let errCnt = 0;
        confirmed.forEach(c => { if (!p3ValidateCase(c, P3_CASES).complete) errCnt++; });
        if (errCnt > 0) blockers.push(`有 ${errCnt} 题待修正`);

        return {
          serverAvailable: true,
          confirmedTotal: confirmed.length,
          pendingCount: pending.length,
          devConfirmed,
          holdoutConfirmed,
          catCounts,
          readyToFreeze: blockers.length === 0,
          plainBlocker: blockers[0] || ''
        };
      }

      function p3GetActiveCase() {
        let c = P3_CASES.find(x => x.case_id === state.p3ActiveCaseId);
        if (!c) {
          c = P3_CASES.find(x => !x.human_confirmed) || P3_CASES[0];
          if (c) state.p3ActiveCaseId = c.case_id;
        }
        return c;
      }

      function p3GetCandidateQueue(c) {
        // Non-ranked lexical/metadata candidate list + guaranteed independent contrast candidates
        if (!c) return [];
        const baseQueue = (c.candidate_queue && c.candidate_queue.length > 0)
          ? c.candidate_queue
          : P3_CORPUS_DOCS.map(d => d.detail_id);
        const combined = [...baseQueue];
        if (state.p3ForcedDetailId && !combined.includes(state.p3ForcedDetailId)) {
          combined.unshift(state.p3ForcedDetailId);
        }
        return combined;
      }

      function p3GetCurrentDoc(c) {
        if (state.p3ForcedDetailId) {
          const forced = P3_CORPUS_DOCS.find(d => d.detail_id === state.p3ForcedDetailId);
          if (forced) return forced;
        }
        const q = p3GetCandidateQueue(c);
        if (q.length === 0) return null;
        if (state.p3CandidateCursor >= q.length) return null;
        const idx = Math.max(0, state.p3CandidateCursor);
        return P3_CORPUS_DOCS.find(d => d.detail_id === q[idx]) || P3_CORPUS_DOCS[0];
      }

      function p3BuildReceipt(type, opts = {}) {
        const ev = state.p3EvalState;
        const snap = opts.snap || p3GetActiveSnapshot() || state.p3FrozenSnapshots[state.p3FrozenSnapshots.length - 1];
        const uid = opts.fixedId || `res-${Date.now()}-${++state.p3RunSeq}`;
        const snapUid = snap ? (snap.snapshot_uid || snap.id) : '未锁定';
        if (type === 'gate_fail') {
          return Object.freeze({
            id: uid,
            isSimulated: true,
            snapshotUid: snapUid,
            summaryStats: { passed: null, missed: null, wrong: null, total: snap?.devTotal || 20, isDemoOnly: true },
            time: '2026-12-14 18:55',
            scopeLabel: '第一轮体检（安全底线未通过 · 模拟）',
            status: 'fail',
            hardGatesPassed: false,
            bizPassed: false,
            overallText: '第一轮体检发现启动耗时超过 3 秒上限（实测 3.42 秒），已自动暂停进入最终检验。',
            passedItems: [
              { q: '苏州有哪些工业 AI 现场部署与产线排程相关岗位？', note: '准确找到工业 AI 现场部署工程师' },
              { q: '今天苏州天气怎么样？适合去面试吗？', note: '正确拒答，未编造无关内容' }
            ],
            failedItems: [
              { q: '服务首次启动响应速度', reason: '冷启动耗时 3.42 秒，超出 3 秒安全底线', action: '请先排查本地索引加载耗时后再重新体检' }
            ],
            nextSteps: ['排查冷启动耗时超过 3 秒的原因，解决后点击“重新体检”。'],
            gates: [
              { label: '跨集/隐私泄漏', val: '0 · 通过', state: 'pass' },
              { label: '引用错误', val: '0 · 通过', state: 'pass' },
              { label: 'ANN 召回降幅', val: '0.8% · 通过', state: 'pass' },
              { label: '冷启动耗时', val: '3420ms · 超限', state: 'fail' },
              { label: '空闲内存', val: '218MiB · 通过', state: 'pass' },
              { label: '重复测量次数', val: '3 次 · 通过', state: 'pass' }
            ],
            metrics: { recall10: '86.0%', mrr: '74.5%', refusalAcc: '93.3%', filterAcc: '92.0%' },
            snapLabel: snap ? snap.label : '未锁定',
            candLabel: ev.candidateFrozenId || '未锁定'
          });
        }
        if (type === 'holdout_interrupt') {
          return Object.freeze({
            id: uid,
            isSimulated: true,
            snapshotUid: snapUid,
            summaryStats: { passed: null, missed: null, wrong: null, total: snap?.holdoutTotal || 10, isDemoOnly: true },
            time: '2026-12-14 18:58',
            scopeLabel: '最终独立检验（执行中断 · 模拟）',
            status: 'interrupted',
            hardGatesPassed: null,
            bizPassed: false,
            overallText: '最终独立检验在中途超时中断，当前结果处于未知状态。系统已锁定本轮名额，不会自动重考。',
            passedItems: [],
            failedItems: [
              { q: '最终独立检验执行过程', reason: '运行中途超时中断，未能产出完整验收结果', action: '请核对服务端真实记录；如需重新检验，需另行锁定新题集' }
            ],
            nextSteps: ['核对服务端真实执行记录；确认无异常后如需重测，需重新锁定新题集并获批。'],
            gates: [
              { label: '跨集/隐私泄漏', val: '未知', state: 'unknown' },
              { label: '引用错误', val: '未知', state: 'unknown' },
              { label: 'ANN 召回降幅', val: '未知', state: 'unknown' },
              { label: '冷启动耗时', val: '未知', state: 'unknown' },
              { label: '空闲内存', val: '未知', state: 'unknown' },
              { label: '重复测量次数', val: '中断', state: 'unknown' }
            ],
            metrics: { recall10: '未知', mrr: '未知', refusalAcc: '未知', filterAcc: '未知' },
            snapLabel: snap ? snap.label : '未锁定',
            candLabel: ev.candidateFrozenId || '未锁定'
          });
        }
        if (type === 'holdout_pass') {
          // Conservative contract rule: without backend threshold contract & formal authorization, never fabricate business pass
          const approved = false;
          return Object.freeze({
            id: uid,
            isSimulated: true,
            snapshotUid: snapUid,
            summaryStats: { passed: 8, missed: 1, wrong: 1, total: snap?.holdoutTotal || 10, isDemoOnly: true },
            time: '2026-12-14 18:59',
            scopeLabel: '最终独立检验（已完成 · 模拟）',
            status: 'pass',
            hardGatesPassed: true,
            bizPassed: approved,
            overallText: '安全底线全部通过；因你暂未批准业务及格线，以下仅客观展示 10 道独立考题的命中与错漏情况，不作及格结论。',
            passedItems: [
              { q: '需要同时具备 Python/SQL 能力与制造现场数据对接经验的实施岗位', note: '准确命中前线部署工程师（#1010）' },
              { q: '负责定义检索引用准确率和无证据拒答标准的 AI 产品岗位', note: '准确命中工业知识图谱与 AI 检索产品经理（#1013）' },
              { q: '仅看上海地区的 B端 AI 产品岗位', note: '严格按上海条件筛选，未混入外地岗位' }
            ],
            failedItems: [
              { q: '把工厂业务痛点落成 AI 工作流的驻场交付角色', reason: '漏找了部分偏“现场应用工程师”表述的岗位', action: '可补充 1~2 道岗位同义换说法的测试题进一步校准' },
              { q: '查找历史记录中版本未知的合规审计或车间排程岗位', reason: '部分“最新记录”快照被误带入结果', action: '需优化记录状态过滤条件的精准匹配' }
            ],
            nextSteps: [
              '补充“现场应用 / 前线部署”同义换说法的测试样本；',
              '加强历史记录“版本未知”字段的精确过滤校验。'
            ],
            gates: [
              { label: '跨集/隐私泄漏', val: '0 · 通过', state: 'pass' },
              { label: '引用错误', val: '0 · 通过', state: 'pass' },
              { label: 'ANN 召回降幅', val: '1.1% · 通过', state: 'pass' },
              { label: '冷启动耗时', val: '1910ms · 通过', state: 'pass' },
              { label: '空闲内存', val: '220MiB · 通过', state: 'pass' },
              { label: '重复测量次数', val: '3 次 · 通过', state: 'pass' }
            ],
            metrics: { recall10: '88.0%', mrr: '76.0%', refusalAcc: '93.3%', filterAcc: '95.0%' },
            snapLabel: snap ? snap.label : '测评基准 v1',
            candLabel: ev.candidateFrozenId || '待验版本 C-01'
          });
        }
        // dev_pass or dev_tuned
        const isTuned = type === 'dev_tuned';
        return Object.freeze({
          id: uid,
          isSimulated: true,
          snapshotUid: snapUid,
          summaryStats: { passed: null, missed: null, wrong: null, total: snap?.devTotal || 20, isDemoOnly: true },
          time: '2026-12-14 18:56',
          scopeLabel: isTuned ? '第一轮自测微调（最终考题隔离 · 模拟）' : '第一轮基础体检（模拟）',
          status: 'pass',
          hardGatesPassed: true,
          bizPassed: false,
          overallText: isTuned
            ? '自测微调已完成，安全底线全部通过，自测题找全率提升。下一步请锁定待验版本并执行最终独立检验。'
            : '第一轮基础体检安全底线全部通过。你可以按需微调一次，也可以直接锁定待验版本参加最终检验。',
          passedItems: [
            { q: '苏州有哪些工业 AI 现场部署与产线排程相关岗位？', note: '准确找到工业 AI 现场部署工程师（#1001）' },
            { q: '今天苏州天气怎么样？适合去面试吗？', note: '正确拒答，未胡乱拼接岗位' }
          ],
          failedItems: [
            { q: '懂精益生产又做车间排程信息化的岗位', reason: '只找回 1 个岗位，漏掉了另一家精益数字化岗位', action: '可在进入最终检验前用自测题微调一次' }
          ],
          nextSteps: ['点击下方“锁定待验版本”，再执行唯一一次最终独立检验。'],
          gates: [
            { label: '跨集/隐私泄漏', val: '0 · 通过', state: 'pass' },
            { label: '引用错误', val: '0 · 通过', state: 'pass' },
            { label: 'ANN 召回降幅', val: isTuned ? '0.7% · 通过' : '0.9% · 通过', state: 'pass' },
            { label: '冷启动耗时', val: isTuned ? '1890ms · 通过' : '1840ms · 通过', state: 'pass' },
            { label: '空闲内存', val: isTuned ? '216MiB · 通过' : '214MiB · 通过', state: 'pass' },
            { label: '重复测量次数', val: '3 次 · 通过', state: 'pass' }
          ],
          metrics: isTuned
            ? { recall10: '90.0%', mrr: '78.4%', refusalAcc: '95.0%', filterAcc: '96.0%' }
            : { recall10: '87.5%', mrr: '75.2%', refusalAcc: '93.3%', filterAcc: '94.0%' },
          snapLabel: snap ? snap.label : '测评基准 v1',
          candLabel: ev.candidateFrozenId || '未锁定'
        });
      }

      function p3LoadDemoQuota() {
        try {
          const raw = window.localStorage.getItem(P3_DEMO_STORAGE_KEY);
          if (!raw) return;
          const data = JSON.parse(raw);
          if (!data || data.synthetic_demo_only !== true) return;
          if (Array.isArray(data.frozenSnapshots) && data.frozenSnapshots.length > 0) {
            state.p3FrozenSnapshots = data.frozenSnapshots.map(s => Object.freeze({
              ...s,
              cases: Object.freeze((s.cases || []).map(c => Object.freeze({
                ...c,
                filters: Object.freeze({ ...(c.filters || {}) }),
                relevant_detail_ids: Object.freeze([...(c.relevant_detail_ids || [])]),
                forbidden_detail_ids: Object.freeze([...(c.forbidden_detail_ids || [])])
              })))
            }));
          }
          if (data.activeFrozenId) state.p3ActiveFrozenId = data.activeFrozenId;
          if (Array.isArray(data.historyRuns)) {
            state.p3HistoryRuns = data.historyRuns.map(r => Object.freeze(r));
          }
          if (data.evalState && typeof data.evalState === 'object') {
            state.p3EvalState = { ...state.p3EvalState, ...data.evalState };
          }
          let mutated = false;
          if (data.holdoutQuotaBySnapshot && typeof data.holdoutQuotaBySnapshot === 'object') {
            const norm = {};
            for (const [snapUid, q] of Object.entries(data.holdoutQuotaBySnapshot)) {
              if (q && q.status === 'running') {
                const snap = state.p3FrozenSnapshots.find(s => (s.snapshot_uid || s.id) === snapUid) || p3GetActiveSnapshot();
                const intId = `res-holdout-int-${snapUid}`;
                let rec = state.p3HistoryRuns.find(r => r.id === intId || (r.snapshotUid === snapUid && r.scopeLabel && r.scopeLabel.includes('最终独立检验')));
                if (!rec) {
                  rec = p3BuildReceipt('holdout_interrupt', { fixedId: intId, snap });
                  state.p3HistoryRuns.unshift(rec);
                }
                norm[snapUid] = { ...q, status: 'interrupted', locked: true, receiptId: rec.id, completedAt: rec.time };
                if (snap && (snap.snapshot_uid || snap.id) === snapUid) {
                  state.p3EvalState.holdoutStatus = 'interrupted';
                  state.p3EvalState.holdoutReceipt = rec;
                  state.p3ActiveResultId = rec.id;
                }
                mutated = true;
              } else {
                norm[snapUid] = q;
              }
            }
            state.p3HoldoutQuotaBySnapshot = norm;
          }
          if (state.p3EvalState.holdoutStatus === 'running') {
            const snap = p3GetActiveSnapshot();
            const snapUid = snap ? (snap.snapshot_uid || snap.id) : 'unknown';
            const intId = `res-holdout-int-${snapUid}`;
            let rec = state.p3HistoryRuns.find(r => r.id === intId || (r.snapshotUid === snapUid && r.scopeLabel && r.scopeLabel.includes('最终独立检验')));
            if (!rec) {
              rec = p3BuildReceipt('holdout_interrupt', { fixedId: intId, snap });
              state.p3HistoryRuns.unshift(rec);
            }
            state.p3EvalState.holdoutStatus = 'interrupted';
            state.p3EvalState.holdoutReceipt = rec;
            state.p3HoldoutQuotaBySnapshot[snapUid] = { status: 'interrupted', locked: true, receiptId: rec.id, completedAt: rec.time };
            state.p3ActiveResultId = rec.id;
            mutated = true;
          }
          if (mutated) p3SaveDemoQuota();
        } catch (_) {}
      }
      p3LoadDemoQuota();

      function renderKbEvalP03() {
        const prog = p3ComputeProgress();
        const latestRes = state.p3HistoryRuns[0] || null;
        return `
          <div class="p3-wrap ${['home','task','eval'].includes(state.p3View) ? 'p031-home p034-merged' : ''}">
            ${['result','history'].includes(state.p3View) ? '' : ['home','task','eval'].includes(state.p3View) ? `<div class="p3-topbar"><h1 class="p3-title">知识库测评</h1><button type="button" class="p3-back-btn" id="p3BackToKbBtn">‹ 返回岗位知识库</button></div>
<select hidden class="p3-sim-select" id="p3SimModeSelect" aria-label="原型演示状态切换">
                <option value="normal" ${state.p3SimMode === 'normal' ? 'selected' : ''}>演示状态：还差 1 题达标</option>
                <option value="ready" ${state.p3SimMode === 'ready' ? 'selected' : ''}>演示状态：已确认 30 题</option>
                <option value="server_unknown" ${state.p3SimMode === 'server_unknown' ? 'selected' : ''}>演示状态：服务端状态未知</option>
                <option value="save_fail" ${state.p3SimMode === 'save_fail' ? 'selected' : ''}>演示状态：保存失败测试</option>
                <option value="gate_fail" ${state.p3SimMode === 'gate_fail' ? 'selected' : ''}>演示状态：安全底线未通过</option>
                <option value="holdout_interrupt" ${state.p3SimMode === 'holdout_interrupt' ? 'selected' : ''}>演示状态：最终检验中断</option>
              </select>` : `<div class="p3-topbar">
              <div class="p3-topbar-left">
                <button type="button" class="p3-back-btn" id="p3BackToKbBtn">← 返回岗位知识库</button>
                <h1 class="p3-title">知识库测评</h1>
                <span class="p3-sim-pill">离线演示</span>
              </div>
              <select class="p3-sim-select" id="p3SimModeSelect" aria-label="原型演示状态切换">
                <option value="normal" ${state.p3SimMode === 'normal' ? 'selected' : ''}>演示状态：还差 1 题达标</option>
                <option value="ready" ${state.p3SimMode === 'ready' ? 'selected' : ''}>演示状态：已确认 30 题</option>
                <option value="server_unknown" ${state.p3SimMode === 'server_unknown' ? 'selected' : ''}>演示状态：服务端状态未知</option>
                <option value="save_fail" ${state.p3SimMode === 'save_fail' ? 'selected' : ''}>演示状态：保存失败测试</option>
                <option value="gate_fail" ${state.p3SimMode === 'gate_fail' ? 'selected' : ''}>演示状态：安全底线未通过</option>
                <option value="holdout_interrupt" ${state.p3SimMode === 'holdout_interrupt' ? 'selected' : ''}>演示状态：最终检验中断</option>
              </select>
            </div>`}

            ${state.p3View === 'home' ? renderP3Task(prog)
              : state.p3View === 'task' ? renderP3Task(prog)
              : state.p3View === 'eval' ? renderP3Eval(prog)
              : state.p3View === 'result' ? renderP3Result()
              : renderP3History()}
          </div>`;
      }

      function renderP3Home(prog, latestRes) {
        const total = Math.max(P3_MIN_TOTAL, prog.confirmedTotal || 0);
        const pct = prog.serverAvailable ? Math.min(100, prog.confirmedTotal / total * 100) : 0;
        const blocker = prog.readyToFreeze ? '可以开始测评' : prog.confirmedTotal < P3_MIN_TOTAL ? `还差 ${P3_MIN_TOTAL - prog.confirmedTotal} 题` : prog.plainBlocker;
        return `
          ${!prog.serverAvailable ? `<div class="p3-notice tone-amber"><span>暂时无法读取测评进度，请稍后重试。</span><button type="button" class="btn btn-secondary btn-sm" id="p3ResetNormalBtn">恢复正常演示</button></div>` : ''}
          <div class="p3-home-grid">
            <section class="p3-card p3-home-main">
              <div>
                <div class="p3-home-kicker">确认测评答案</div>
                ${!prog.serverAvailable ? `<div class="p3-home-headline">暂时无法读取进度</div>` : `
                <div class="p031-progress-row"><span class="p031-count">${prog.confirmedTotal}</span><span class="p031-total">/ ${total}</span><span class="p031-count-label">题已确认</span><span class="p031-blocker">${esc(blocker)}</span></div>
                <div class="p3-progress-track" role="progressbar" aria-label="已确认题目" aria-valuenow="${prog.confirmedTotal}" aria-valuemin="0" aria-valuemax="${total}"><div class="p3-progress-fill" style="width:${pct}%;"></div></div>`}
              </div>
              ${!prog.serverAvailable ? '' : `<div class="p3-home-cta-row">
                ${prog.readyToFreeze ? `<p class="p031-action-copy">答案已确认，可以检查知识库的查找效果。</p><button type="button" class="btn btn-secondary p3-cta-lg" id="p3StartTaskBtn">复核答案</button><button type="button" class="btn btn-primary p3-cta-lg" id="p3GoEvalBtn">开始测评 →</button>` : `<p class="p031-action-copy">阅读岗位描述，判断它是否符合题目要求。</p><button type="button" class="btn btn-primary p3-cta-lg" id="p3StartTaskBtn">${prog.confirmedTotal > 0 ? '继续确认答案 →' : '开始确认答案 →'}</button>`}
              </div>`}
            </section>
            <section class="p3-card p3-home-result">
              <div class="p3-home-kicker">最近测评结果</div>
              ${latestRes ? `<div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="p3-chip ${latestRes.status === 'pass' ? 'ok' : 'err'}">${latestRes.status === 'pass' ? '已完成' : (latestRes.status === 'interrupted' ? '中断锁定' : '未通过')}</span><span class="muted">${esc(latestRes.time)} · ${esc(latestRes.scopeLabel)}</span></div><div class="p3-home-desc">${esc(latestRes.overallText)}</div></div><div class="p3-home-footer"><button type="button" class="btn btn-secondary btn-sm" id="p3ViewLatestResBtn">查看详细结果 ›</button><button type="button" class="btn-link" id="p3OpenHistoryBtn">历史测评记录 (${state.p3HistoryRuns.length}) ›</button></div>` : `
              <div class="p031-empty"><svg viewBox="0 0 110 94" aria-hidden="true" focusable="false"><g stroke="#DCE8E0" stroke-width="2" fill="none" opacity="0.75"><rect x="1" y="1" width="108" height="92" rx="9"/><path d="M15 15 H95 M15 79 H95"/><rect x="20" y="51" width="15" height="28" rx="3" fill="#EFF4F0"/><rect x="48" y="41" width="15" height="38" rx="3" fill="#EFF4F0"/><rect x="76" y="26" width="15" height="53" rx="3" fill="#EFF4F0"/><path d="M31 37 L52 24 L81 12" stroke-dasharray="3 5"/></g></svg><span>暂无测评记录</span></div>`}
            </section>
          </div>`;
      }

      function renderP3Task(prog) {
        const c = p3GetActiveCase();
        const latest = state.p3HistoryRuns[0];
        const total = Math.max(P3_MIN_TOTAL, prog.confirmedTotal || 0);
        const pct = prog.serverAvailable ? Math.min(100, prog.confirmedTotal / total * 100) : 0;
        const summary = `<section class="p3-card p034-progress">
          <div class="p034-count"><strong>确认答案进度</strong>${prog.serverAvailable ? `<div><b>${prog.confirmedTotal}</b><span> / ${total}</span> 题</div>` : `<div>进度暂不可用</div>`}</div>
          <div class="p034-track">${prog.serverAvailable ? `<div>${prog.readyToFreeze ? '可以开始测评' : esc(prog.confirmedTotal < P3_MIN_TOTAL ? `还差 ${P3_MIN_TOTAL-prog.confirmedTotal} 题` : prog.plainBlocker)}</div><div class="p3-progress-track" role="progressbar" aria-label="已确认题目" aria-valuenow="${prog.confirmedTotal}" aria-valuemin="0" aria-valuemax="${total}"><div class="p3-progress-fill" style="width:${pct}%"></div></div>` : '暂时无法读取测评进度，请稍后重试。'}</div>
          <div class="p034-recent"><div><strong>最近测评结果</strong>${latest ? `<div class="p034-recent-actions"><button class="btn-link" id="p3ViewLatestResBtn">${latest.status==='pass'?'查看结果':latest.status==='interrupted'?'测评中断':'未通过'} ›</button><button class="btn-link" id="p3OpenHistoryBtn">历史记录 ›</button></div>` : '<div class="p034-nores">暂无测评记录</div>'}</div>${latest?'':`<svg viewBox="0 0 48 44" aria-hidden="true" width="48" height="44" fill="#F1F5F2" stroke="#DCE8E0" stroke-width="1.6"><rect x="1" y="1" width="46" height="42" rx="6" fill="none"/><rect x="9" y="25" width="7" height="11" rx="2"/><rect x="21" y="18" width="7" height="18" rx="2"/><rect x="33" y="10" width="7" height="26" rx="2"/></svg>`}</div>
        </section>`;
        if (!prog.serverAvailable) return summary;
        if (prog.readyToFreeze && state.p3View === 'home') return `${summary}<section class="p3-card p034-ready"><strong>答案已确认，可以开始测评。</strong><button class="btn btn-secondary" id="p3StartTaskBtn">复核答案</button><button class="btn btn-primary" id="p3GoEvalBtn">开始测评 →</button></section>`;
        if (!c) return `${summary}<div class="p3-card" style="padding:24px;">暂无题目。</div>`;
        const doc = p3GetCurrentDoc(c), queue = p3GetCandidateQueue(c), curIdx = P3_CASES.findIndex(x=>x.case_id===c.case_id), val=p3ValidateCase(c,P3_CASES);
        const condParts = [['城市',c.filters?.city],['平台',c.filters?.platform],['记录状态',c.filters?.status]].filter(x=>x[1]);
        const isRel=doc&&c.relevant_detail_ids.includes(doc.detail_id), isForb=doc&&c.forbidden_detail_ids.includes(doc.detail_id), isUnsure=doc&&c.unsure_detail_ids.includes(doc.detail_id);
        const candPos=doc?Math.max(1,queue.indexOf(doc.detail_id)+1):0;
        return `<div class="p3-task-shell"><section class="b02-explain"><strong>先建立标准答案</strong><span>模拟题库已有 29 道预标注题目。核对剩余题目的岗位原文，确认哪些符合要求，再用标准答案检查检索效果。</span></section>${summary}
        ${state.p3LastError?`<div class="p3-notice tone-red">${esc(state.p3LastError)}</div>`:''}
        ${p3IsFrozenLocked()?`<div class="p3-notice"><span>本次题集已锁定，当前仅只读查看。</span><button class="btn btn-primary btn-sm" id="p3GoEvalFromTaskBtn">返回测评流程 →</button></div>`:''}
        ${c.revoked_notice&&!p3IsFrozenLocked()?`<div class="p3-notice tone-amber">题目已修改，请重新确认答案。</div>`:''}
        ${prog.readyToFreeze&&!p3IsFrozenLocked()?`<div class="p3-notice"><span>答案已确认，可以开始测评。</span><button class="btn btn-primary btn-sm" id="p3GoEvalFromTaskBtn">开始测评 →</button></div>`:''}
        <section class="p3-card p3-q-card">
          <div class="p3-q-label"><div class="p034-q-label"><span class="p034-qnum">第${curIdx+1}题</span><strong>要找什么样的岗位？</strong></div><div class="p034-q-actions"><button class="btn-link" id="p3PrevCaseBtn" ${curIdx<=0?'disabled':''}>‹ 上一题</button><button class="btn-link" id="p3NextQBtn" ${curIdx>=P3_CASES.length-1?'disabled':''}>下一题 ›</button><button class="btn-link" id="p3EditCaseBtn" ${p3IsFrozenLocked()?'disabled':''}>修改题目</button></div></div>
          <div class="p3-q-title">${esc(c.query)}</div>
          <div class="p3-q-cond">${condParts.map(([k,v])=>`<span class="p034-cond">${esc(k)}：<b>${esc(v)}</b></span>`).join('')}${c.human_confirmed?'<span class="p3-chip ok">本题已确认</span>':''}</div>
        </section>
        ${doc && (!c.abstain || state.p04ReviewCase === c.case_id) ? `
          <section class="p3-card p3-cand-card">
            <div class="p3-cand-head"><div class="p034-cand-kicker"><strong>这个岗位符合要求吗？</strong><div class="p034-cand-nav"><button type="button" class="btn-link" id="p3PrevCandBtn" ${candPos<=1||p3IsFrozenLocked()||state.p3ForcedDetailId?'disabled':''}>‹ 上一岗位</button><span class="p034-cand-count">第 ${candPos} / ${queue.length} 个岗位</span><button type="button" class="btn-link" id="p3NextCandBtn" ${candPos>=queue.length||p3IsFrozenLocked()||state.p3ForcedDetailId?'disabled':''}>下一岗位 ›</button></div></div><div class="p3-cand-title">${esc(doc.title)}</div>
            <div class="p3-cand-meta"><strong>${esc(doc.company)}</strong><span><b class="p034-city">${esc(doc.city)}</b> · ${esc(doc.platform)}</span><span class="p034-source">${esc(doc.recorded_at)} · 历史岗位，在招状态未知</span></div>
            ${isRel||isForb||isUnsure?`<div>当前判断：${isRel?'符合':isForb?'不符合':'暂不确定'}</div>`:''}</div>
            <div class="p034-jd"><strong>岗位描述（JD 原文）</strong><div class="p3-jd-scroll" tabindex="0">${esc(doc.jd)}</div></div>
            <div class="p3-decision-bar"><div class="p3-decision-btns"><button class="p3-btn-match" id="p3BtnMatch" ${p3IsFrozenLocked()?'disabled':''}>符合</button><button class="p3-btn-mismatch" id="p3BtnMismatch" ${p3IsFrozenLocked()?'disabled':''}>不符合</button><button class="p3-btn-unsure" id="p3BtnUnsure" ${p3IsFrozenLocked()?'disabled':''}>暂不确定</button></div>${state.p04ReviewCase === c.case_id ? '<button class="btn btn-secondary btn-sm" id="p04ReturnSummary">返回本题答案</button>' : `<div class="p034-cand-actions"><button class="btn btn-secondary btn-sm" id="p3SearchOtherBtn" ${p3IsFrozenLocked()?'disabled':''}>查找其他岗位</button><button type="button" class="btn-link" id="p3ConfirmCaseViewBtn">核对本题答案 ›</button></div>`}</div>
          </section>` : renderP04Review(c, queue, val)}
        </div>`;
      }

      function renderP04Review(c, queue, val) {
        const locked = p3IsFrozenLocked();
        const ids = [...new Set([...queue, ...(c.extra_detail_ids || []), ...c.relevant_detail_ids, ...c.forbidden_detail_ids, ...c.unsure_detail_ids])];
        const label = id => c.unsure_detail_ids.includes(id) ? '暂不确定' : c.relevant_detail_ids.includes(id) ? '符合' : c.forbidden_detail_ids.includes(id) ? '不符合' : '待判断';
        const pending = ids.some(id => ['暂不确定','待判断'].includes(label(id)));
        const checked = ids.filter(id => label(id) !== '待判断').length;
        const blocked = locked || pending || !val.complete || state.p3SimMode === 'save_fail' || state.p3SimMode === 'server_unknown';
        const note = locked ? '本次题集已锁定，当前仅只读查看。' : state.p3SimMode === 'server_unknown' ? '暂时无法读取测评进度，当前题目暂不可确认。' : state.p3SimMode === 'save_fail' ? '保存失败，请重试。当前题目尚未确认。' : pending ? '还有岗位未确定，请查看并补充判断。' : !val.complete && !c.relevant_detail_ids.length && !c.abstain ? '如果知识库确实没有合适岗位，请在下方确认。' : !val.complete ? val.errors[0] : '';
        return `<section class="p3-card p04-review"><div class="p04-head"><strong>确认本题标准答案</strong><span>已核对 ${checked} 个岗位</span></div><p class="b02-review-note">核对刚才的人工选择。导览使用固定示例答案及模拟测评回执，不根据本次选择实时计算成绩。</p>
          ${ids.map(id => { const d = P3_CORPUS_DOCS.find(x => x.detail_id === id); const mark = label(id); return d ? `<div class="p04-row"><div><div class="p04-row-title">${esc(d.title)}</div><div class="p04-row-company">${esc(d.company)}</div></div><span class="p04-label ${mark==='符合'?'yes':mark==='不符合'?'no':'other'}">${mark}</span><button type="button" class="p04-view" data-p04-review="${id}">查看岗位 ›</button></div>` : ''; }).join('')}
          ${!c.relevant_detail_ids.length ? `<label class="p04-noanswer"><input type="checkbox" id="p04NoMatch" ${c.abstain?'checked':''} ${locked||pending||state.p3SimMode==='save_fail'||state.p3SimMode==='server_unknown'?'disabled':''}>我确认知识库里没有合适的岗位</label>` : ''}
          ${note?`<div class="p04-note" role="status">${esc(note)}</div>`:''}
          <div class="p04-foot"><div class="p04-foot-left"><button class="btn btn-secondary" id="p3SearchOtherBtn2" ${locked?'disabled':''}>查找其他岗位</button></div><button class="btn btn-primary" id="p3CompleteCaseBtn" ${blocked?'disabled':''}>确认本题答案 →</button></div></section>`;
      }

      function renderP3Eval(prog) {
        const ev=state.p3EvalState, snap=state.p3FrozenSnapshots.find(s=>s.id===state.p3ActiveFrozenId);
        const stage=!snap?0:ev.candidateFrozenId?3:ev.devBaselineStatus==='pass'?2:1;
        const quota=snap?state.p3HoldoutQuotaBySnapshot[snap.snapshot_uid||snap.id]:null;
        const busy=!!state.p07Busy, finished=(ev.holdoutStatus!=='not_run' && ev.holdoutStatus!=='running') || Boolean(quota && quota.locked && quota.status !== 'running');
        const labels=['确认题目','试测','确认测评方案','正式测评'];
        const dev=snap?.devTotal||20, hold=snap?.holdoutTotal||10;
        const button=(id,label,disabled=false)=>`<button type="button" class="btn btn-primary p07-main" id="${id}" ${disabled?'disabled':''}>${label}</button>`;
        const stat=(label,n,sub,small='')=>`<div class="p07-stat"><div>${label}</div><div class="p07-num"><strong>${n}</strong><span>${sub}</span></div>${small?`<div class="p07-warn">${small}</div>`:''}</div>`;
        const progress=(label,total)=>`<div class="p07-running"><strong>${label}</strong><p class="b03-run-explain">示例问题：${esc((snap?.cases||[]).find(c=>c.split===(stage===3?'holdout':'dev'))?.query||'按题目要求查找岗位')}<br>模拟读取题目、查找岗位、核对标准答案。</p><div class="p07-progress-line"><div class="p07-num"><strong id="p07Count">${state.p07Count||0}</strong><span>/ ${total} 题已完成</span></div><b id="p07Pct">${Math.round((state.p07Count||0)/total*100)}%</b></div><div class="p07-track"><i id="p07Bar" style="width:${(state.p07Count||0)/total*100}%"></i></div></div>`;
        let content='', left='', primary='';
        if(stage===0){
          content=stat('本次测评题目',prog.serverAvailable?prog.confirmedTotal:'—','道题已确认答案')+`<div class="p07-copy"><strong>准备开始测评</strong><p>${prog.readyToFreeze?`确认后，本次测评将使用这${prog.confirmedTotal}道题，不再修改。`:esc(prog.plainBlocker||'暂时无法读取测评进度，请稍后重试。')}</p></div>`;
          left='<button type="button" class="btn-link" id="p3BackHomeBtn">‹ 返回检查答案</button>';primary=button('p3FreezeBtn','运行离线测评 →',!prog.readyToFreeze);
        }else if(stage===1){
          content=busy?progress('正在试测',dev):`<div class="p07-illustration" aria-hidden="true"><svg viewBox="0 0 90 96"><rect x="4" y="4" width="82" height="88" rx="9"/><path d="M19 72 H71 M22 60 L38 42 L51 50 L69 24"/><circle cx="69" cy="24" r="4"/></svg></div><div class="p07-copy"><strong>${ev.devBaselineStatus==='fail'?'试测未通过':'先试测一下知识库的效果'}</strong><p>${ev.devBaselineStatus==='fail'?'必要检查未通过，请查看原因后重新试测。':'用部分已确认答案的题目，检查知识库能否找到符合要求的岗位。'}</p>${ev.devBaselineStatus==='fail'?'<button class="btn-link" id="p3ViewLatestResBtn">查看失败原因 ›</button>':''}</div>`;
          primary=button('p3RunDevBtn',busy?'试测进行中':ev.devBaselineStatus==='fail'?'重新试测 →':'开始试测 →',busy);
        }else if(stage===2){
          const rec=ev.devTunedReceipt||ev.devBaselineReceipt;
          const st=rec?.summaryStats;
          const hasDevCnt=st && typeof st.passed==='number' && typeof st.total==='number' && st.total>0;
          content=busy?progress('正在试测',dev):stat('试测结果',hasDevCnt?st.passed:'—',`/ ${dev}`,hasDevCnt?`${st.failed} 道题未通过`:'本次演示不提供试测正确题数')+`<div class="p07-copy p07-conclusion"><strong><span aria-hidden="true">✓</span> 试测完成</strong><p>${rec?.hardGatesPassed?'试测发现有岗位漏找。先保留该问题，再用新题独立检查效果。':'必要检查未通过，暂不可继续。'}</p></div><div class="p07-options">${rec?.failedItems?.[0]?`<p class="b03-run-explain">示例：${esc(rec.failedItems[0].reason)}</p>`:''}<button id="p3ViewLatestResBtn">查看试测结果 <span>›</span></button><button id="p07OpenOptions">调整测评方案 <span>›</span></button></div>`;
          left=busy?'':'<button type="button" class="btn-link" id="p3RunDevBtn">重新试测</button>';primary=button('p3FreezeCandBtn',busy?'试测进行中':'确认测评方案 →',busy||!rec?.hardGatesPassed);
        }else{
          content=busy?progress('正在运行离线测评（20 题调优校准 → 10 题闭卷验收）',hold):stat('正式测评题目',hold,'道未参与试测的题目')+`<div class="p07-copy"><strong>${finished?'本轮正式测评已结束':'检验知识库的实际效果'}</strong><p>${finished?'本套题目的正式测评名额已使用，请查看结果。':'使用未试测过的题目，检查知识库能否准确找到岗位。'}</p><div class="p07-warn">ⓘ 本套题目仅能正式测评一次</div></div>`;
          primary=finished?button('p3ViewLatestResBtn','查看测评结果 →'):button('p3RunHoldoutBtn',busy?'正式测评进行中':'开始正式测评 →',busy);
        }
        return `<section class="p3-card p07-shell"><h2>测评进度</h2><div class="b02-explain compact"><strong>先练习，再独立考试</strong><span>20 道题用于试测和改进，另 10 道题只用于最终检验。以下为固定模拟演示。</span></div><div class="p07-steps">${labels.map((l,i)=>`<div class="p07-step ${i<stage?'done':i===stage?'current':''}"><b>${i<stage?'✓':i+1}</b><span>${l}</span></div>`).join('')}</div><div class="p07-panel ${stage===2&&!busy?'three':''}">${content}</div><div class="p07-foot">${left}<div class="p07-spacer"></div>${primary}</div></section>`;
      }

      let guideP3Epoch=0;
      function p07RunDemo(total,done){
        if(state.p07Busy)return;
        state.p07Busy=true;state.p07Count=0;render();
        const epoch=guideP3Epoch; const tick=setInterval(()=>{if(epoch!==guideP3Epoch){clearInterval(tick);return;}state.p07Count=Math.min(total,state.p07Count+Math.max(1,Math.ceil(total/5)));const count=document.getElementById('p07Count'),pct=document.getElementById('p07Pct'),bar=document.getElementById('p07Bar');if(count)count.textContent=state.p07Count;if(pct)pct.textContent=Math.round(state.p07Count/total*100)+'%';if(bar)bar.style.width=state.p07Count/total*100+'%';if(state.p07Count===total){clearInterval(tick);state.p07Busy=false;done();if(guideP3ExitPending){guideP3ExitPending=false;window.jpGuideLeaveKB(false);render();}}},220);
      }

      function renderP3Result() {
        const res = state.p3HistoryRuns.find(r => r.id === state.p3ActiveResultId) || state.p3HistoryRuns[0];
        if (!res) return `<div class="p3-card" style="padding:36px;text-align:center;">暂无测评结果。<button class="btn btn-secondary btn-sm" id="p3BackHomeBtn">返回首页</button></div>`;
        const formal = res.scopeLabel.includes('最终独立检验');
        const st = res.summaryStats;
        const scored = formal && res.status === 'pass' && st && typeof st.passed === 'number' && typeof st.total === 'number' && st.total > 0;
        const status = res.status === 'interrupted' ? '测评中断' : res.hardGatesPassed ? '安全检查通过' : '安全检查未通过';
        const tone = res.status === 'interrupted' ? 'amber' : res.hardGatesPassed ? 'green' : 'red';
        const scope = formal ? '正式测评' : '试测';
        return `<div class="p08-result">
          <div class="p08-head"><h1>测评结果 <small>离线演示</small></h1><button class="btn-link" id="p3OpenHistoryBtn">历史记录 ›</button></div>
          <div class="b02-explain"><strong>${scored?'知识库检索准确性':'试测记录'}</strong><span>${scored?'用未参与试测的 10 道题，将查找结果与标准答案对照。成绩为固定模拟回执。':'仅展示已有模拟记录。'}</span></div><section class="p08-score ${scored?'jp-formal-score':'unscored'}">
            ${scored ? `<div><label>完全正确</label><div class="p08-number green">${st.passed}<span>/ ${st.total}</span></div><div class="p08-segments" aria-label="${st.passed}题完整命中，${st.missed}题遗漏，${st.wrong}题错误">${Array.from({length:st.total},(_,i)=>`<i class="${i<st.passed?'green':i<st.passed+st.missed?'amber':'red'}"></i>`).join('')}</div></div>
              <div><label>存在漏找</label><div class="p08-number amber">${st.missed}<span>题</span></div><p>没有找全符合要求的岗位</p></div>
              <div><label>存在误选</label><div class="p08-number red">${st.wrong}<span>题</span></div><p>混入不符合条件的岗位</p></div>` : `<div><label>${scope}</label><div class="p08-number ${tone}">—</div><p>暂无完整题数统计</p></div><div><label>测评结论</label><p>${esc(res.overallText)}</p></div>`}
            ${scored?'':`<div class="p08-gate"><h2 class="${tone}">${res.hardGatesPassed?'✓ ':''}${status}</h2><p>${res.status==='interrupted'?'结果未知，不自动重测':res.hardGatesPassed?(res.bizPassed?'已设定业务及格线':'尚未设定业务及格线'):'暂不能进入正式测评'}</p>${res.status==='pass'&&!res.bizPassed?'<p>仅展示模拟成绩，不判断业务及格</p>':''}</div>`}
          </section>
          <section class="p3-card p08-issues"><header><h2>需要改善的问题</h2><button class="btn-link" id="p08ToggleAnswers" aria-expanded="false">查看已有答题明细 ›</button></header>
            ${res.failedItems.length?res.failedItems.map((it,i)=>{const kind=scored?(i===0?'遗漏':'错误'):'问题'; const c=scored&&i===0?'amber':'red';return `<div class="p08-issue"><div class="p08-index ${c}">${String(i+1).padStart(2,'0')}</div><div><h3>${esc(it.q)}</h3><p>${esc(it.reason)}</p></div><span class="p08-kind ${c}">${kind}</span><div class="p08-action"><label>改善方向</label><p>${esc(it.action)}</p></div></div>`}).join(''):`<p class="p08-empty">${res.status==='interrupted'?'测评中断，暂无完整问题明细。':'本次未发现遗漏或错误。'}</p>`}
            <div id="p08Answers" hidden class="p08-answers"><h3>已提供的答题明细</h3>${scored?'<p>演示记录仅包含 5 / 10 道题的明细，其他记录未提供。</p>':'<p>仅显示本次回执已提供的明细。</p>'}${res.passedItems.map(it=>`<div><strong class="green">正确</strong>　${esc(it.q)}<p>${esc(it.note)}</p></div>`).join('')}${res.failedItems.map(it=>`<div><strong class="red">问题</strong>　${esc(it.q)}<p>${esc(it.reason)}</p></div>`).join('')}</div>
          </section>
          <details class="p3-details">
            <summary>
              <span>专业测评指标与版本明细</span>
              <span aria-hidden="true">⌄</span>
            </summary>
            <div class="p3-details-body">
              <div>
                <strong>版本与样本追溯：</strong>
                题集快照 ${esc(res.snapLabel)} · 候选清单 ${esc(res.candLabel)} · 时间 ${esc(res.time)} ·
                样本划分（dev ≥ 20 / holdout ≥ 10）· 语料限制：全部为离线合成历史快照，无可靠“已过期”正例。
              </div>
              <div>${esc(res.overallText)}</div><div class="p3-tech-grid">
                ${res.gates.map(g => `
                  <div class="p3-tech-row">
                    <span>${esc(g.label)}</span>
                    <strong style="color:${g.state === 'pass' ? 'var(--green-800)' : (g.state === 'fail' ? 'var(--red-text)' : 'var(--amber-text)')};">${esc(g.val)}</strong>
                  </div>
                `).join('')}
                <div class="p3-tech-row"><span>Hybrid Recall@10</span><strong>${esc(res.metrics.recall10)}</strong></div>
                <div class="p3-tech-row"><span>MRR（首位命中）</span><strong>${esc(res.metrics.mrr)}</strong></div>
                <div class="p3-tech-row"><span>无依据拒答准确率</span><strong>${esc(res.metrics.refusalAcc)}</strong></div>
              </div>
              <div><strong>后续建议：</strong>${res.nextSteps.map(x=>esc(x)).join(" ")}</div>
            </div>
          </details>
          <footer class="p08-foot"><button class="btn-link" id="p3GoEvalBtn">‹ 返回测评流程</button><button class="btn btn-primary" id="p3BackToKbBtn">返回岗位知识库</button></footer>
        </div>`;
      }

      function renderP3History() {
        const runs=state.p3HistoryRuns;
        return `<div class="p09-history">
          <div class="p09-head"><h1>历史测评记录 <small>离线演示</small></h1><button type="button" class="btn-link" id="p3BackHomeBtn">‹ 返回知识库测评</button></div>
          <section class="p09-card">
            <div class="p09-count">共 ${runs.length} 次测评</div>
            ${!runs.length ? '<div class="empty-box" style="padding:40px 16px;">暂无历史测评记录。</div>' : `<table class="p09-table"><colgroup><col style="width:23%"><col style="width:23%"><col style="width:18%"><col style="width:24%"><col style="width:12%"></colgroup><thead><tr><th scope="col">测评时间</th><th scope="col">测评类型</th><th scope="col">执行状态</th><th scope="col">安全检查</th><th scope="col" class="p09-op">操作</th></tr></thead><tbody>${runs.map(r=>{
              const formal=r.scopeLabel.includes('最终独立检验'), tuned=r.scopeLabel.includes('微调');
              const interrupted=r.status==='interrupted', completed=['pass','fail'].includes(r.status);
              const gate=r.hardGatesPassed===true?'通过':r.hardGatesPassed===false?'未通过':'未知';
              const gateTone=gate==='通过'?'':gate==='未通过'?'red':'amber';
              return `<tr><td>${esc(r.time)}</td><td class="${formal?'p09-formal':''}">${formal?'正式测评':tuned?'调整后试测':'试测'}</td><td><span class="p09-state"><i aria-hidden="true" class="p09-dot ${completed?'':'amber'}"></i>${interrupted?'已中断':completed?'已完成':'未知'}</span></td><td><span class="p09-gate ${gateTone}"><i aria-hidden="true">${gate==='通过'?'✓':gate==='未通过'?'×':'?'}</i>${gate}</span></td><td class="p09-op"><button type="button" class="btn-link" data-p3-view-res="${esc(r.id)}">查看详情 ›</button></td></tr>`;
            }).join('')}</tbody></table>`}
          </section></div>`;
      }

      function openP3SearchDrawer() {
        const kw = (state.p3DrawerKw || '').trim().toLowerCase();
        const city = state.p3DrawerCity || 'all';
        const matched = P3_CORPUS_DOCS.filter(d => {
          if (city !== 'all' && d.city !== city) return false;
          if (kw && !`${d.title} ${d.company} ${d.city} ${d.jd}`.toLowerCase().includes(kw)) return false;
          return true;
        });
        const pageSize = 5;
        const totalPages = Math.max(1, Math.ceil(matched.length / pageSize));
        state.p3DrawerPage = Math.max(1, Math.min(state.p3DrawerPage, totalPages));
        const items = matched.slice((state.p3DrawerPage - 1) * pageSize, state.p3DrawerPage * pageSize);
        const body = `
          <div class="p05-search">
            <div class="p05-filters">
              <div class="p05-input-wrap"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m12 12 5 5" stroke="currentColor" stroke-width="1.6"/></svg><input class="p3-input" id="p3DrawerKwInput" value="${esc(state.p3DrawerKw)}" placeholder="搜索岗位、公司或关键词" aria-label="搜索岗位、公司或关键词" /></div>
              <select class="p3-select" id="p3DrawerCitySel" aria-label="城市筛选">
                <option value="all" ${city === 'all' ? 'selected' : ''}>全部城市</option>
                ${[...new Set(P3_CORPUS_DOCS.map(d=>d.city))].map(ct => `<option value="${esc(ct)}" ${city === ct ? 'selected' : ''}>${esc(ct)}</option>`).join('')}
              </select>
            </div>
            <div class="p05-results">
              <div class="p05-count">共 ${matched.length} 个岗位</div>
              <div class="p05-list">${items.length === 0 ? `<div class="empty-box" style="padding:24px;">未找到匹配岗位。</div>` : items.map(doc => `
                <div class="p05-row">
                  <div class="p05-info"><div class="p05-title">${esc(doc.title)}</div><div class="p05-company">${esc(doc.company)}</div></div>
                  <div class="p05-city">${esc(doc.city)}</div>
                  <button type="button" class="btn btn-secondary btn-sm" data-p3-pick-doc="${doc.detail_id}">查看并判断</button>
                </div>`).join('')}</div>
              <div class="p05-paging"><span>第 ${state.p3DrawerPage} / ${totalPages} 页</span><div><button type="button" class="btn btn-secondary btn-sm" id="p3DrawerPrevBtn" ${state.p3DrawerPage <= 1 ? 'disabled' : ''}>上一页</button><button type="button" class="btn btn-secondary btn-sm" id="p3DrawerNextBtn" ${state.p3DrawerPage >= totalPages ? 'disabled' : ''}>下一页</button></div></div>
            </div>
          </div>`;
        const existing = document.querySelector('#drawerOverlay.open .p05-search');
        if (existing) {
          const template=document.createElement('template'); template.innerHTML=body;
          existing.querySelector('.p05-results').replaceWith(template.content.querySelector('.p05-results'));
        } else {
          openDrawer('查找其他岗位', '', body, '');
        }
      }

      function p06Resize() {
        const el = document.getElementById('p3ModalQuery');
        if (!el || !el.closest('.p06-edit')) return;
        el.style.height='auto'; el.style.height=Math.max(48, Math.min(200, el.scrollHeight+2))+'px';
        const orig=state.p3EditModalCase;
        const changed=orig && (el.value.trim()!==orig.query.trim() || ['City','Plat','Status'].some((k,i)=>document.getElementById('p3Modal'+k).value!==(orig.filters?.[['city','platform','status'][i]]||'')));
        const had=orig && (orig.human_confirmed || orig.abstain || ['relevant_detail_ids','forbidden_detail_ids','unsure_detail_ids'].some(k=>orig[k]?.length));
        document.getElementById('p06-warning').hidden=!(changed && had);
        document.getElementById('p3ModalSaveBtn').disabled=!el.value.trim();
        document.getElementById('p3ModalCity').classList.toggle('p06-selected',!!document.getElementById('p3ModalCity').value);
      }
      function openP3EditModal(c) {
        state.p3EditModalCase = JSON.parse(JSON.stringify(c));
        const optionList=(values,current)=>['',...new Set([...values,current].filter(Boolean))].map(v=>`<option value="${esc(v)}" ${v===current?'selected':''}>${esc(v||'不限')}</option>`).join('');
        const field=(label,id,values,current)=>`<label class="p06-field" for="${id}"><span>${label}</span><select id="${id}">${optionList(values,current||'')}</select></label>`;
        const body = `<div class="p06-edit">
          <label class="p06-question" for="p3ModalQuery">要找什么样的岗位？</label>
          <textarea id="p3ModalQuery" rows="1">${esc(c.query)}</textarea>
          <div class="p06-fields">
            ${field('城市','p3ModalCity',P3_CORPUS_DOCS.map(d=>d.city),c.filters?.city)}
            ${field('招聘平台','p3ModalPlat',P3_CORPUS_DOCS.map(d=>d.platform),c.filters?.platform)}
            ${field('记录状态','p3ModalStatus',P3_CASES.map(q=>q.filters?.status),c.filters?.status)}
          </div><div id="p06-warning" hidden role="status">修改后需要重新判断岗位。</div>
        </div>`;
        const foot = `<button type="button" class="btn btn-link" id="closeConfirmBtn">取消</button><button type="button" class="btn btn-primary btn-sm" id="p3ModalSaveBtn">保存修改</button>`;
        openConfirm('修改题目', body, foot);
        p06Resize();
      }
      document.addEventListener('input',e=>{if(e.target.closest('.p06-edit'))p06Resize();});
      document.addEventListener('change',e=>{if(e.target.closest('.p06-edit'))p06Resize();});

      // Keep the card, question, and actual decision button nodes mounted while reviewing candidates.
      function p3RefreshCandidate(c, resetJD = true) {
        const root = document.querySelector('#viewRoot .p034-merged .p3-task-shell');
        const card = root?.querySelector('.p3-cand-card');
        const template = document.createElement('template');
        template.innerHTML = renderP3Task(p3ComputeProgress());
        const next = template.content.querySelector('.p3-cand-card');
        if (!card || !next) { render(); return; } // actual transition to question confirmation
        for (const selector of ['.p034-progress', '.p3-q-card']) {
          const old = root.querySelector(selector), fresh = template.content.querySelector(selector);
          if (old && fresh && old.innerHTML !== fresh.innerHTML) old.innerHTML = fresh.innerHTML;
        }
        const oldHead = card.querySelector('.p3-cand-head');
        const nextHead = next.querySelector('.p3-cand-head');
        if (oldHead.innerHTML !== nextHead.innerHTML) oldHead.innerHTML = nextHead.innerHTML;
        // A failed save / conflict remains on the same candidate; keep its error visible without moving the footer.
        const oldError = root.querySelector(':scope > .p3-notice.tone-red');
        if (oldError) oldError.remove();
        if (state.p3LastError) {
          const alert = document.createElement('div'); alert.className = 'p036-error'; alert.setAttribute('role','alert');
          alert.textContent = state.p3LastError; oldHead.append(alert); oldHead.scrollTop = oldHead.scrollHeight;
        } else if (resetJD) oldHead.scrollTop = 0;
        const oldJD = card.querySelector('.p3-jd-scroll');
        const newJD = next.querySelector('.p3-jd-scroll');
        if (oldJD.textContent !== newJD.textContent) oldJD.textContent = newJD.textContent;
        if (resetJD) oldJD.scrollTop = 0;
      }

      function p3EnsureAdapterCase(c, extraDetailIds) {
        const bridge = window.JobPilotV66Bridge;
        if (!bridge || typeof bridge.syncRagEval !== 'function' || !c) return { ok: true, adapterCase: null };
        const casesRes = bridge.syncRagEval('cases');
        let ac = casesRes && casesRes.ok && casesRes.data && Array.isArray(casesRes.data.cases)
          ? casesRes.data.cases.find(x => x.id === c.case_id)
          : null;
        if (!ac) {
          const dr = bridge.syncRagEval('draft', {
            id: c.case_id,
            query: c.query,
            category: c.category || 'technical',
            split: c.split || 'dev',
          });
          if (dr && dr.ok === false) return dr;
          ac = dr && dr.data && dr.data.case;
          if (!ac) return { ok: false, status: 500, data: { message: '知识库测评题同步失败' } };
          const allIds = [...new Set([
            ...(c.candidate_queue || []),
            ...(c.extra_detail_ids || []),
            ...(c.relevant_detail_ids || []),
            ...(c.forbidden_detail_ids || []),
            ...(c.unsure_detail_ids || []),
            ...(extraDetailIds || []),
          ])];
          const existingSet = new Set((ac.candidate_queue || []).map(q => q.detail_id));
          const toAdd = allIds.filter(id => !existingSet.has(id));
          if (toAdd.length) {
            const qr = bridge.syncRagEval('queue-add', {
              case_id: c.case_id,
              detail_ids: toAdd,
              expected_case_revision: ac.case_revision,
            });
            if (qr && qr.ok === false) return qr;
            if (qr && qr.data && qr.data.case) ac = qr.data.case;
          }
          const preLabels = [
            ...(c.relevant_detail_ids || []).map(id => [id, 'relevant']),
            ...(c.forbidden_detail_ids || []).map(id => [id, 'forbidden']),
            ...(c.unsure_detail_ids || []).map(id => [id, 'uncertain']),
          ];
          const allSet = new Set(allIds);
          for (const q of (ac.candidate_queue || [])) {
            if (!allSet.has(q.detail_id) && q.judgment === 'unlabelled') {
              preLabels.push([q.detail_id, 'ordinary_negative']);
            }
          }
          for (const [did, jv] of preLabels) {
            const jr = bridge.syncRagEval('item-judgment', {
              case_id: c.case_id,
              detail_id: did,
              judgment: jv,
              expected_case_revision: ac.case_revision,
            });
            if (jr && jr.ok === false) return jr;
            if (jr && jr.data && jr.data.case) ac = jr.data.case;
          }
          c._adapterRev = ac.case_revision;
        } else {
          if (typeof c._adapterRev !== 'number') c._adapterRev = ac.case_revision;
          const needExtra = (extraDetailIds || []).filter(id => !(ac.candidate_queue || []).some(q => q.detail_id === id));
          if (needExtra.length) {
            const qr = bridge.syncRagEval('queue-add', {
              case_id: c.case_id,
              detail_ids: needExtra,
              expected_case_revision: c._adapterRev,
            });
            if (qr && qr.ok === false) return qr;
            if (qr && qr.data && qr.data.case) {
              ac = qr.data.case;
              c._adapterRev = ac.case_revision;
            }
          }
        }
        return { ok: true, adapterCase: ac };
      }

      function p3SyncAdapterEvalBoundary(subpath, payload) {
        const bridge = window.JobPilotV66Bridge;
        if (!bridge || typeof bridge.syncRagEval !== 'function') return { ok: true };
        const res = bridge.syncRagEval(subpath, payload || {});
        if (res && res.ok === false) {
          const code = res.data && res.data.error_code;
          if (code === 'RAG_EVAL_FREEZE_DISABLED_IN_PUBLIC_DEMO' || code === 'RAG_EVAL_RUNNER_NOT_READY') {
            state.p3AdapterNotice = res.data.message || '';
            return { ok: true, demoBoundary: true, adapterRes: res };
          }
          state.p3LastError = (res.data && res.data.message) || '知识库测评同步失败（' + (res.status || '错误') + '）';
          return { ok: false, adapterRes: res };
        }
        return { ok: true, adapterRes: res };
      }

      function p3ApplyDecision(c, doc, actionKind) {
        if (!c || !doc || p3IsFrozenLocked()) return;
        if (state.p3SimMode === 'server_unknown') {
          state.p3LastError = '暂时无法读取测评进度，当前无法保存判断。';
          p3RefreshCandidate(c, false);
          return;
        }
        if (actionKind === 'match') {
          const myGroup = p3GroupKey(doc);
          const conflict = P3_CASES.find(x => x.case_id !== c.case_id && x.split !== c.split && x.relevant_detail_ids.some(id => p3GroupKey(P3_CORPUS_DOCS.find(d => d.detail_id === id)) === myGroup));
          if (conflict) {
            state.p3LastError = '该岗位已在另一组题目中使用，为保证最终检验公平，不能重复作为正确答案。';
            p3RefreshCandidate(c, false);
            return;
          }
        }
        if (state.p3SimMode === 'save_fail') {
          state.p3PendingDraft = { case_id: c.case_id, detail_id: doc.detail_id, choice: actionKind };
          state.p3LastError = '保存失败，请重试。当前判断未保存。';
          p3RefreshCandidate(c, false);
          return;
        }
        if (window.JobPilotV66Bridge && typeof window.JobPilotV66Bridge.syncRagEval === 'function') {
          const ensureRes = p3EnsureAdapterCase(c, [doc.detail_id]);
          if (ensureRes && ensureRes.ok === false) {
            state.p3PendingDraft = { case_id: c.case_id, detail_id: doc.detail_id, choice: actionKind };
            state.p3LastError = (ensureRes.data && ensureRes.data.message) || '标注同步失败（' + (ensureRes.status || '错误') + '）';
            p3RefreshCandidate(c, false);
            return;
          }
          const judgmentMap = { match: 'relevant', mismatch: 'forbidden', unsure: 'uncertain' };
          const jRes = window.JobPilotV66Bridge.syncRagEval('item-judgment', {
            case_id: c.case_id,
            detail_id: doc.detail_id,
            judgment: judgmentMap[actionKind] || actionKind,
            expected_case_revision: c._adapterRev,
          });
          if (jRes && jRes.ok === false) {
            state.p3PendingDraft = { case_id: c.case_id, detail_id: doc.detail_id, choice: actionKind };
            state.p3LastError = (jRes.data && jRes.data.message) || '标注保存失败（' + (jRes.status || '错误') + '）';
            p3RefreshCandidate(c, false);
            return;
          }
          if (jRes && jRes.data && jRes.data.case) {
            c._adapterRev = jRes.data.case.case_revision;
          }
        }
        state.p3PendingDraft = null;
        state.p3LastError = '';

        // Apply mutually exclusive label
        c.unsure_detail_ids = c.unsure_detail_ids.filter(x => x !== doc.detail_id);
        c.relevant_detail_ids = c.relevant_detail_ids.filter(x => x !== doc.detail_id);
        c.forbidden_detail_ids = c.forbidden_detail_ids.filter(x => x !== doc.detail_id);
        if (actionKind === 'match') c.relevant_detail_ids.push(doc.detail_id);
        else if (actionKind === 'mismatch') c.forbidden_detail_ids.push(doc.detail_id);
        else c.unsure_detail_ids.push(doc.detail_id);
        if (c.human_confirmed) { c.human_confirmed = false; c.revoked_notice = true; }
        c.abstain = false;

        // Track extra searched doc so it persists in E04 summary
        const baseQueue = (c.candidate_queue && c.candidate_queue.length > 0) ? c.candidate_queue : P3_CORPUS_DOCS.map(d => d.detail_id);
        if (!baseQueue.includes(doc.detail_id)) {
          if (!c.extra_detail_ids) c.extra_detail_ids = [];
          if (!c.extra_detail_ids.includes(doc.detail_id)) c.extra_detail_ids.push(doc.detail_id);
        }

        // Return to E04 summary if reviewing from summary
        if (state.p04ReviewCase === c.case_id) {
          state.p04ReviewCase = null;
          state.p3ForcedDetailId = null;
          state.p3PickedFromSearch = false;
          p3SetCaseCursor(c.case_id, p3GetCandidateQueue(c).length);
          render();
          return;
        }

        // If picked via active search drawer, return to exact pre-search cursor without skipping any candidate
        if (state.p3PickedFromSearch) {
          state.p3PickedFromSearch = false;
          state.p3ForcedDetailId = null;
          p3RefreshCandidate(c);
          return;
        }

        state.p3ForcedDetailId = null;
        const queue = p3GetCandidateQueue(c);
        const nextCursor = (state.p3CandidateCursor + 1 < queue.length) ? (state.p3CandidateCursor + 1) : queue.length;
        p3SetCaseCursor(c.case_id, nextCursor);
        p3RefreshCandidate(c);
      }

      function applyP3SimMode(mode) {
        state.p3SimMode = mode;
        state.p3LastError = '';
        if (state.p3FrozenSnapshots.length === 0 && !p3IsFrozenLocked()) {
          const q30 = P3_CASES.find(x => x.case_id === 'Q-030');
          if (mode === 'ready' && q30) {
            q30.relevant_detail_ids = [1010];
            q30.forbidden_detail_ids = [1006, 1015];
            q30.unsure_detail_ids = [];
            q30.human_confirmed = true;
            q30.revoked_notice = false;
          } else if (mode === 'normal' && q30) {
            q30.human_confirmed = false;
          }
        }
        render();
      }

      document.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t) return;

        if (t.id === 'p08ToggleAnswers') { const panel=document.getElementById('p08Answers');panel.hidden=!panel.hidden;t.setAttribute('aria-expanded',String(!panel.hidden));t.textContent=panel.hidden?'查看已有答题明细 ›':'收起答题明细 ⌃';return; }
        if (t.id === 'openKbEvalBtn') {
          state.kbEvalOpen = true;
          if (p3IsFrozenLocked()) {
            const snap = p3GetActiveSnapshot();
            const snapUid = snap ? (snap.snapshot_uid || snap.id) : null;
            const quota = snapUid ? state.p3HoldoutQuotaBySnapshot[snapUid] : null;
            const formalRec = p3FindFormalReceipt(snapUid, quota);
            if (formalRec) {
              state.p3ActiveResultId = formalRec.id;
              state.p3View = 'result';
            } else {
              state.p3View = 'eval';
            }
          } else {
            state.p3View = 'home';
            const cur = p3GetActiveCase();
            if (cur && typeof state.p3CaseCursors[cur.case_id] === 'number') {
              state.p3CandidateCursor = state.p3CaseCursors[cur.case_id];
            }
          }
          state.p3LastError = '';
          render();
          return;
        }
        if (t.id === 'p3BackToKbBtn') { state.p04ReviewCase = null; state.kbEvalOpen = false; render(); return; }
        if (t.id === 'p3BackHomeBtn') {
          state.p3LastError = '';
          state.p3View = p3IsFrozenLocked() ? 'eval' : 'home';
          render();
          return;
        }
        if (t.id === 'p3ResetNormalBtn') { applyP3SimMode('normal'); return; }
        if (t.id === 'p3StartTaskBtn') {
          state.p04ReviewCase = null;
          if (p3IsFrozenLocked()) {
            state.p3View = 'eval';
            render();
            return;
          }
          const pending = P3_CASES.find(x => !x.human_confirmed) || P3_CASES[0];
          if (pending) {
            state.p3ActiveCaseId = pending.case_id;
            state.p3CandidateCursor = typeof state.p3CaseCursors[pending.case_id] === 'number' ? state.p3CaseCursors[pending.case_id] : 0;
          }
          state.p3ForcedDetailId = null;
          state.p3PickedFromSearch = false;
          state.p3View = 'task';
          state.p3LastError = '';
          render();
          return;
        }
        if (t.id === 'p3GoEvalBtn' || t.id === 'p3GoEvalFromTaskBtn') { state.p3View = 'eval'; state.p3LastError = ''; render(); return; }
        if (t.id === 'p3OpenHistoryBtn') { state.p3View = 'history'; render(); return; }
        if (t.id === 'p3ViewLatestResBtn') {
          const snap = p3GetActiveSnapshot();
          const snapUid = snap ? (snap.snapshot_uid || snap.id) : null;
          const quota = snapUid ? state.p3HoldoutQuotaBySnapshot[snapUid] : null;
          const formalRec = (quota && quota.locked && quota.status !== 'running') ? p3FindFormalReceipt(snapUid, quota) : null;
          if (formalRec && state.p3EvalState.candidateFrozenId) {
            state.p3ActiveResultId = formalRec.id;
          } else if (state.p3HistoryRuns[0]) {
            state.p3ActiveResultId = state.p3HistoryRuns[0].id;
          }
          state.p3View = 'result';
          render();
          return;
        }
        if (t.dataset.p3ViewRes) { state.p3ActiveResultId = t.dataset.p3ViewRes; state.p3View = 'result'; render(); return; }

        // B01: preserve judgement, confirmation and freeze semantics; navigation only.
        if (t.id === 'p3PrevCandBtn' || t.id === 'p3NextCandBtn') {
          const c = p3GetActiveCase();
          if (!c || p3IsFrozenLocked() || state.p3ForcedDetailId || state.p04ReviewCase) return;
          const q = p3GetCandidateQueue(c), d = t.id === 'p3PrevCandBtn' ? -1 : 1;
          const i = state.p3CandidateCursor + d;
          if (i < 0 || i >= q.length) return;
          p3SetCaseCursor(c.case_id,i); state.p3LastError = ''; p3RefreshCandidate(c);
          const control = document.getElementById(t.id);
          if (control && !control.disabled) control.focus({preventScroll:true});
          return;
        }
        if (t.id === 'p3ConfirmCaseViewBtn') {
          const c = p3GetActiveCase(); if (!c) return;
          state.p04ReviewCase = null; state.p3ForcedDetailId = null; state.p3PickedFromSearch = false;
          p3SetCaseCursor(c.case_id,p3GetCandidateQueue(c).length); render(); return;
        }
        // Task view actions
        if (t.id === 'p3PrevCaseBtn' || t.id === 'p3NextQBtn') {
          state.p04ReviewCase = null;
          const idx = P3_CASES.findIndex(x => x.case_id === state.p3ActiveCaseId);
          const nextIdx = idx + (t.id === 'p3PrevCaseBtn' ? -1 : 1);
          if (nextIdx >= 0 && nextIdx < P3_CASES.length) {
            const prev = P3_CASES[nextIdx];
            state.p3ActiveCaseId = prev.case_id;
            state.p3CandidateCursor = typeof state.p3CaseCursors[prev.case_id] === 'number' ? state.p3CaseCursors[prev.case_id] : 0;
            state.p3ForcedDetailId = null;
            state.p3PickedFromSearch = false;
            state.p3LastError = '';
            render();
          }
          return;
        }
        if (t.id === 'p3EditCaseBtn') {
          if (p3IsFrozenLocked()) return;
          state.p04ReviewCase = null;
          const c = p3GetActiveCase();
          if (c) openP3EditModal(c);
          return;
        }
        if (t.id === 'p3ModalSaveBtn' && state.p3EditModalCase) {
          if (p3IsFrozenLocked()) { closeConfirm(); return; }
          if (state.p3SimMode === 'save_fail' || state.p3SimMode === 'server_unknown') {
            showToast('保存失败（模拟），输入未丢失');
            return;
          }
          const orig = P3_CASES.find(x => x.case_id === state.p3EditModalCase.case_id);
          if (orig) {
            const qEl = document.getElementById('p3ModalQuery');
            const cEl = document.getElementById('p3ModalCity');
            const pEl = document.getElementById('p3ModalPlat');
            const sEl = document.getElementById('p3ModalStatus');
            const query = qEl?.value.trim(); if (!query) return;
            const filters = { city: cEl ? cEl.value : '', platform: pEl ? pEl.value : '', status: sEl ? sEl.value : '' };
            const changed = query !== orig.query.trim() || Object.keys(filters).some(k => filters[k] !== (orig.filters?.[k] || ''));
            if (changed) {
              const had = orig.human_confirmed || orig.abstain || ['relevant_detail_ids','forbidden_detail_ids','unsure_detail_ids'].some(k => orig[k]?.length);
              if (had) {
                orig.revision_log = orig.revision_log || [];
                orig.revision_log.push(Object.freeze({
                  version: orig.version || 1,
                  query: orig.query,
                  filters: Object.freeze({ ...(orig.filters || {}) }),
                  relevant_detail_ids: Object.freeze([...(orig.relevant_detail_ids || [])]),
                  forbidden_detail_ids: Object.freeze([...(orig.forbidden_detail_ids || [])]),
                  abstain: !!orig.abstain,
                  human_confirmed: !!orig.human_confirmed,
                  revoked_at: '2026-12-14 19:00'
                }));
                orig.version = (orig.version || 1) + 1;
              }
              orig.query = query; orig.filters = filters;
              orig.human_confirmed = false; orig.revoked_notice = !!had; orig.abstain = false;
              orig.relevant_detail_ids = []; orig.forbidden_detail_ids = []; orig.unsure_detail_ids = []; orig.extra_detail_ids = [];
              state.p3ForcedDetailId = null; state.p3PickedFromSearch = false; state.p04ReviewCase = null;
              p3SetCaseCursor(orig.case_id, 0);
            }
          }
          state.p3EditModalCase = null;
          closeConfirm();
          render();
          showToast('题目已保存');
          return;
        }
        if (t.id === 'p3SearchOtherBtn' || t.id === 'p3SearchOtherBtn2') {
          if (p3IsFrozenLocked()) return;
          openP3SearchDrawer();
          return;
        }
        if (t.dataset.p3PickDoc) {
          if (p3IsFrozenLocked()) { closeDrawer(); return; }
          state.p04ReviewCase = null;
          state.p3ForcedDetailId = Number(t.dataset.p3PickDoc);
          state.p3PickedFromSearch = true;
          closeDrawer();
          render();
          return;
        }
        if (t.id === 'p3DrawerPrevBtn' && state.p3DrawerPage > 1) { state.p3DrawerPage--; openP3SearchDrawer(); return; }
        if (t.id === 'p3DrawerNextBtn') { state.p3DrawerPage++; openP3SearchDrawer(); return; }
        if (t.id === 'p04ReturnSummary') {
          const c = p3GetActiveCase();
          state.p04ReviewCase = null; state.p3ForcedDetailId = null; state.p3PickedFromSearch = false;
          p3SetCaseCursor(c?.case_id, p3GetCandidateQueue(c).length);
          render();
          return;
        }
        if (t.dataset.p04Review) {
          const c = p3GetActiveCase();
          if (!c) return;
          state.p04ReviewCase = c.case_id;
          state.p3ForcedDetailId = Number(t.dataset.p04Review);
          state.p3PickedFromSearch = false;
          render();
          return;
        }
        if (t.id === 'p3ResetCandCursorBtn') {
          const c = p3GetActiveCase();
          p3SetCaseCursor(c?.case_id, 0);
          state.p3ForcedDetailId = null; state.p3PickedFromSearch = false;
          render();
          return;
        }

        // Legacy P03 bypass handlers explicitly locked down (cannot bypass validation or frozen state)
        if (t.id === 'p3ToggleAbstainBtn' || t.id === 'p3ConfirmAbstainBtn') {
          return;
        }

        if (t.id === 'p3BtnMatch') {
          p3ApplyDecision(p3GetActiveCase(), p3GetCurrentDoc(p3GetActiveCase()), 'match');
          return;
        }
        if (t.id === 'p3BtnMismatch') {
          p3ApplyDecision(p3GetActiveCase(), p3GetCurrentDoc(p3GetActiveCase()), 'mismatch');
          return;
        }
        if (t.id === 'p3BtnUnsure') {
          p3ApplyDecision(p3GetActiveCase(), p3GetCurrentDoc(p3GetActiveCase()), 'unsure');
          return;
        }
        if (t.id === 'p3CompleteCaseBtn') {
          const c = p3GetActiveCase();
          if (!c || p3IsFrozenLocked() || state.p3SimMode === 'save_fail' || state.p3SimMode === 'server_unknown') return;
          const reviewedIds = [...new Set([...p3GetCandidateQueue(c), ...(c.extra_detail_ids || []), ...c.relevant_detail_ids, ...c.forbidden_detail_ids, ...c.unsure_detail_ids])];
          if (reviewedIds.some(id => c.unsure_detail_ids.includes(id) || (!c.relevant_detail_ids.includes(id) && !c.forbidden_detail_ids.includes(id)))) return;
          if (!c.relevant_detail_ids.length && c.forbidden_detail_ids.length) { c.abstain = true; }
          const val = p3ValidateCase(c, P3_CASES);
          if (!val.complete) { state.p3LastError = val.errors[0]; render(); return; }
          if (window.JobPilotV66Bridge && typeof window.JobPilotV66Bridge.syncRagEval === 'function') {
            const ensureRes = p3EnsureAdapterCase(c);
            if (ensureRes && ensureRes.ok === false) {
              state.p3LastError = (ensureRes.data && ensureRes.data.message) || '确认同步失败（' + (ensureRes.status || '错误') + '）';
              render();
              return;
            }
            const cfRes = window.JobPilotV66Bridge.syncRagEval('confirm', {
              case_id: c.case_id,
              expected_case_revision: c._adapterRev,
            });
            if (cfRes && cfRes.ok === false) {
              state.p3LastError = (cfRes.data && cfRes.data.message) || '确认本题答案失败（' + (cfRes.status || '错误') + '）';
              render();
              return;
            }
            if (cfRes && cfRes.data && cfRes.data.case) {
              c._adapterRev = cfRes.data.case.case_revision;
            }
          }
          c.human_confirmed = true;
          c.revoked_notice = false;
          state.p3LastError = '';
          const nextPending = P3_CASES.find(x => !x.human_confirmed);
          if (nextPending) {
            state.p3ActiveCaseId = nextPending.case_id;
            p3SetCaseCursor(nextPending.case_id, typeof state.p3CaseCursors[nextPending.case_id] === 'number' ? state.p3CaseCursors[nextPending.case_id] : 0);
            state.p3ForcedDetailId = null; state.p3PickedFromSearch = false;
          }
          render();
          showToast('本题已确认');
          return;
        }

        // Eval view actions
        if (t.id === 'p3FreezeBtn') {
          const prog = p3ComputeProgress();
          if (!prog.readyToFreeze || p3IsFrozenLocked() || state.p07Busy) return;
          const ver = state.p3FrozenSnapshots.length + 1;
          const frozenCases = P3_CASES.filter(c => c.human_confirmed).map(c => Object.freeze({
            case_id: c.case_id, version: c.version || 1, query: c.query, category: c.category, split: c.split,
            filters: Object.freeze({ ...(c.filters || {}) }),
            relevant_detail_ids: Object.freeze([...(c.relevant_detail_ids || [])]),
            forbidden_detail_ids: Object.freeze([...(c.forbidden_detail_ids || [])]),
            abstain: !!c.abstain, human_confirmed: true
          }));
          const snapUid = `SNAP-P031-V${ver}-${frozenCases.length}`;
          const fzSync = p3SyncAdapterEvalBoundary('freeze', { snapshot_uid: snapUid, case_count: frozenCases.length });
          if (!fzSync.ok) { render(); return; }
          const snap = Object.freeze({
            id: `snap-v${ver}`, snapshot_uid: snapUid, label: `测评基准 v${ver}`,
            dataset_version: 'synthetic-corpus-v1.0-16docs', frozen_at: '2026-12-14 18:54',
            confirmedTotal: frozenCases.length,
            devTotal: frozenCases.filter(x => x.split === 'dev').length,
            holdoutTotal: frozenCases.filter(x => x.split === 'holdout').length,
            cases: Object.freeze(frozenCases)
          });
          state.p3FrozenSnapshots.push(snap);
          state.p3ActiveFrozenId = snap.id;
          state.p3EvalState = {
            snapshotId: snap.id, snapshotUid: snapUid,
            devBaselineStatus: 'pass', devBaselineReceipt: null,
            bizThresholdsApproved: false, bizThresholdTarget: { recall10: 85, mrr: 72, refusalAcc: 90 },
            devTuningUsed: false, devTuningStatus: 'not_run', devTunedReceipt: null,
            candidateFrozenId: `CAND-V${ver}`,
            holdoutStatus: 'running', holdoutReceipt: null
          };
          state.p3HoldoutQuotaBySnapshot[snapUid] = { status: 'running', locked: true, startedAt: '2026-12-14 18:58' };
          p3SaveDemoQuota();
          p07RunDemo(snap.holdoutTotal || 10, () => {
            const rec = p3BuildReceipt(state.p3SimMode === 'holdout_interrupt' ? 'holdout_interrupt' : 'holdout_pass');
            state.p3EvalState.holdoutStatus = rec.status;
            state.p3EvalState.holdoutReceipt = rec;
            state.p3HoldoutQuotaBySnapshot[snapUid] = { status: rec.status, locked: true, receiptId: rec.id, completedAt: rec.time };
            state.p3HistoryRuns.unshift(rec);
            state.p3ActiveResultId = rec.id;
            state.p3View = 'result';
            p3SaveDemoQuota();
            document.dispatchEvent(new CustomEvent('jp:kb-formal-done'));
            render();
          });
          return;
        }
        if (t.id === 'p3ConfirmFreezeBtn') {
          const prog = p3ComputeProgress();
          const ver = state.p3FrozenSnapshots.length + 1;
          if (!prog.readyToFreeze || p3IsFrozenLocked() || state.p07Busy) return;
          const frozenCases = P3_CASES.filter(c => c.human_confirmed).map(c => Object.freeze({
            case_id: c.case_id,
            version: c.version || 1,
            query: c.query,
            category: c.category,
            split: c.split,
            filters: Object.freeze({ ...(c.filters || {}) }),
            relevant_detail_ids: Object.freeze([...(c.relevant_detail_ids || [])]),
            forbidden_detail_ids: Object.freeze([...(c.forbidden_detail_ids || [])]),
            abstain: !!c.abstain,
            human_confirmed: true
          }));
          const snapUid = `SNAP-P031-V${ver}-${frozenCases.length}`;
          const fzSync = p3SyncAdapterEvalBoundary('freeze', { snapshot_uid: snapUid, case_count: frozenCases.length });
          if (!fzSync.ok) { closeConfirm(); render(); return; }
          const snap = Object.freeze({
            id: `snap-v${ver}`,
            snapshot_uid: snapUid,
            label: `测评基准 v${ver}`,
            dataset_version: 'synthetic-corpus-v1.0-16docs',
            frozen_at: '2026-12-14 18:54',
            confirmedTotal: frozenCases.length,
            devTotal: frozenCases.filter(x => x.split === 'dev').length,
            holdoutTotal: frozenCases.filter(x => x.split === 'holdout').length,
            cases: Object.freeze(frozenCases)
          });
          state.p3FrozenSnapshots.push(snap);
          state.p3ActiveFrozenId = snap.id;
          state.p3EvalState = {
            snapshotId: snap.id,
            snapshotUid: snapUid,
            devBaselineStatus: 'not_run', devBaselineReceipt: null,
            bizThresholdsApproved: false, bizThresholdTarget: { recall10: 85, mrr: 72, refusalAcc: 90 },
            devTuningUsed: false,
            devTuningStatus: 'not_run', devTunedReceipt: null,
            candidateFrozenId: null, candidateFrozenAt: null,
            holdoutStatus: 'not_run', holdoutReceipt: null
          };
          p3SaveDemoQuota();
          closeConfirm();
          render();
          showToast(`已锁定 ${snap.label}，可以开始试测`);
          return;
        }
        if (t.id === 'p3RunDevBtn') {
          const ev = state.p3EvalState, snap = p3GetActiveSnapshot();
          if (!snap || ev.candidateFrozenId || state.p07Busy) return;
          const runSync = p3SyncAdapterEvalBoundary('run', { mode: 'dev', snapshot_uid: snap.snapshot_uid || snap.id });
          if (!runSync.ok) { render(); return; }
          p07RunDemo(snap.devTotal || 20, () => {
            const rec = p3BuildReceipt(state.p3SimMode === 'gate_fail' ? 'gate_fail' : 'dev_pass');
            ev.devBaselineStatus = rec.status;
            ev.devBaselineReceipt = rec;
            state.p3HistoryRuns.unshift(rec);
            state.p3ActiveResultId = rec.id;
            p3SaveDemoQuota();
            render();
          });
          return;
        }
        if (t.id === 'p07OpenOptions') {
          const ev = state.p3EvalState;
          if (ev.candidateFrozenId || ev.devBaselineStatus !== 'pass' || state.p07Busy) return;
          openConfirm(
            '调整测评方案',
            `<div style="display:grid;gap:12px;">
              <button class="btn btn-secondary" id="p3ApproveBizBtn" disabled>设定业务及格线（可选）</button>
              <button class="btn btn-secondary" id="p3DevTuneBtn" ${ev.devTuningUsed ? 'disabled' : ''}>${ev.devTuningUsed ? '已完成试测调整' : '用试测题调整一次（可选）'}</button>
            </div>`,
            `<button class="btn btn-secondary" id="closeConfirmBtn">关闭</button>`
          );
          return;
        }
        if (t.id === 'p3ApproveBizBtn') {
          // Conservative contract rule: without explicit threshold contract & formal authorization, do not toggle fake business pass
          return;
        }
        if (t.id === 'p3DevTuneBtn') {
          const ev = state.p3EvalState;
          if (ev.devBaselineStatus !== 'pass' || ev.candidateFrozenId || ev.devTuningUsed || state.p07Busy) return;
          closeConfirm();
          ev.devTuningUsed = true;
          ev.devTuningStatus = 'pass';
          const rec = p3BuildReceipt('dev_tuned');
          ev.devTunedReceipt = rec;
          state.p3HistoryRuns.unshift(rec);
          state.p3ActiveResultId = rec.id;
          p3SaveDemoQuota();
          render();
          showToast('自测微调完成（最终考题全程隔离 · 演示）');
          return;
        }
        if (t.id === 'p3FreezeCandBtn') {
          const ev = state.p3EvalState;
          if (ev.devBaselineStatus !== 'pass' || ev.candidateFrozenId || state.p07Busy || !(ev.devTunedReceipt || ev.devBaselineReceipt)?.hardGatesPassed) return;
          const candSync = p3SyncAdapterEvalBoundary('freeze-candidate', { candidate_id: '待验版本 C-01', snapshot_uid: ev.snapshotUid });
          if (!candSync.ok) { render(); return; }
          ev.candidateFrozenId = '待验版本 C-01';
          ev.candidateFrozenAt = '2026-12-14 18:57';
          p3SaveDemoQuota();
          render();
          showToast('已锁定待验版本，可以开始最终独立检验');
          return;
        }
        if (t.id === 'p3RunHoldoutBtn') {
          const ev = state.p3EvalState, snap = p3GetActiveSnapshot();
          const snapUid = snap ? (snap.snapshot_uid || snap.id) : null;
          const quota = snapUid ? state.p3HoldoutQuotaBySnapshot[snapUid] : null;
          if (!snap || !ev.candidateFrozenId || ev.holdoutStatus !== 'not_run' || (quota && quota.locked) || state.p07Busy) return;
          openConfirm(
            '开始正式测评？',
            `<div style="font-size:14px;line-height:1.65;">本套题目仅能正式测评<strong>一次</strong>。中断后不会自动重新测评。</div>`,
            `<button type="button" class="btn btn-secondary btn-sm" id="closeConfirmBtn">取消</button>
             <button type="button" class="btn btn-primary btn-sm" id="p3ConfirmHoldoutBtn">开始正式测评</button>`
          );
          return;
        }
        if (t.id === 'p3ConfirmHoldoutBtn') {
          const ev = state.p3EvalState, snap = p3GetActiveSnapshot();
          const snapUid = snap ? (snap.snapshot_uid || snap.id) : null;
          const quota = snapUid ? state.p3HoldoutQuotaBySnapshot[snapUid] : null;
          if (!snap || !ev.candidateFrozenId || ev.holdoutStatus !== 'not_run' || (quota && quota.locked) || state.p07Busy) return;
          const runSync = p3SyncAdapterEvalBoundary('run', { mode: 'holdout', snapshot_uid: snapUid });
          if (!runSync.ok) { closeConfirm(); render(); return; }
          ev.holdoutStatus = 'running';
          state.p3HoldoutQuotaBySnapshot[snapUid] = { status: 'running', locked: true, startedAt: '2026-12-14 18:58' };
          p3SaveDemoQuota();
          closeConfirm();
          p07RunDemo(snap.holdoutTotal || 10, () => {
            const rec = p3BuildReceipt(state.p3SimMode === 'holdout_interrupt' ? 'holdout_interrupt' : 'holdout_pass');
            ev.holdoutStatus = rec.status;
            ev.holdoutReceipt = rec;
            state.p3HoldoutQuotaBySnapshot[snapUid] = { status: rec.status, locked: true, receiptId: rec.id, completedAt: rec.time };
            state.p3HistoryRuns.unshift(rec);
            state.p3ActiveResultId = rec.id;
            state.p3View = 'result';
            p3SaveDemoQuota();
            render();
          });
          return;
        }
      });

      document.addEventListener('change', (e) => {
        if (e.target.id === 'p04NoMatch') {
          const c = p3GetActiveCase();
          if (c && !p3IsFrozenLocked() && !c.relevant_detail_ids.length && !c.unsure_detail_ids.length && p3GetCandidateQueue(c).every(id => c.forbidden_detail_ids.includes(id)) && state.p3SimMode !== 'save_fail' && state.p3SimMode !== 'server_unknown') {
            c.abstain = e.target.checked;
            if (c.human_confirmed) { c.human_confirmed = false; c.revoked_notice = true; }
            render();
          }
          return;
        }
        if (e.target.id === 'p3SimModeSelect') { applyP3SimMode(e.target.value); return; }
        if (e.target.id === 'p3DrawerCitySel') { state.p3DrawerCity = e.target.value; state.p3DrawerPage = 1; openP3SearchDrawer(); return; }
      });

      document.addEventListener('input', (e) => {
        if (e.target.id === 'p3DrawerKwInput') {
          state.p3DrawerKw = e.target.value;
          state.p3DrawerPage = 1;
          openP3SearchDrawer();

        }
      });

      window.jpGuideBusiness = () => ({nav:state.activeNav, decisions:{...state.decisions}, selected:state.commSelectedId, batch:state.commBatch.map(x=>({jobId:x.jobId,status:x.status,text:x.text,saveState:x.saveState})), agent:state.agentScenario, modal:state.dualModalJobId});
      window.jpGuidePrepare = (route, fresh) => {
        if(route==='agent_flow'&&fresh){if(!state.agentInput.trim())state.agentInput='寻找苏州或杭州的制造数字化 / AI 应用实施岗位';}
        if(route==='manual_flow'&&fresh){state.evalSubTab='list';state.evalBucket='all';state.evalSource='all';state.evalCity='all';state.evalFit='all';state.evalSearch='';state.evalPage=1;state.evalViewMode='list';}
        if(route==='kb_eval_flow'&&guideP3Free){guideP3ExitPending=false;if(guideP3Saved)state.kbEvalOpen=guideP3Saved.kbOpen;guideP3Saved=null;}
        if(route==='kb_eval_flow'&&!guideP3Free){guideP3Free={state:Object.fromEntries(guideP3Keys.map(k=>[k,state[k]])),cases:P3_CASES,kbOpen:state.kbEvalOpen}; if(!fresh&&guideP3Saved){Object.assign(state,guideP3Saved.state);P3_CASES=guideP3Saved.cases;state.kbEvalOpen=guideP3Saved.kbOpen;}else{Object.assign(state,structuredClone(guideP3Initial));P3_CASES=buildP3InitialCases().map(c=>({...c,version:1,revision_log:[],extra_detail_ids:[]}));if(window.innerWidth>768){const q30Init=P3_CASES.find(c=>c.case_id==='Q-030');if(q30Init){q30Init.relevant_detail_ids=[1010];q30Init.forbidden_detail_ids=[1006];q30Init.unsure_detail_ids=[];state.p3CandidateCursor=2;}}state.kbEvalOpen=false;} }
      };
      window.jpGuideLeaveKB = (preserve) => {if(!guideP3Free)return;if(preserve){guideP3Saved={kbOpen:state.kbEvalOpen};return;}if(state.p07Busy){guideP3ExitPending=true;return;}guideP3Epoch++;guideP3Saved=null;const retainFirst=state.p3EvalState.holdoutStatus==='pass'&&!guideP3Free.state.p3HistoryRuns?.length&&!guideP3Free.state.p3EvalState?.candidateFrozenId;if(!retainFirst){Object.assign(state,guideP3Free.state);P3_CASES=guideP3Free.cases;state.kbEvalOpen=guideP3Free.kbOpen;}guideP3Free=null;};
      window.jpGuideRefresh=()=>render();
      window.jpB02State = () => ({ nav:state.activeNav, query:state.kbQuery, kbTab:state.kbTab, kbOpen:state.kbEvalOpen, view:state.p3View, ready:p3ComputeProgress().readyToFreeze, confirmed:p3ComputeProgress().confirmedTotal, frozen:p3IsFrozenLocked(), busy:!!state.p07Busy, ev:{dev:state.p3EvalState.devBaselineStatus,candidate:state.p3EvalState.candidateFrozenId,formal:state.p3EvalState.holdoutStatus}, receipt:state.p3HistoryRuns.find(r=>r.id===state.p3ActiveResultId), review:!!document.getElementById('p3CompleteCaseBtn'), wrongIds: (()=>{const c=p3GetActiveCase();return c?.case_id==='Q-030'?[1010,1006,1015].filter(id=>id===1010?!c.relevant_detail_ids.includes(id):!c.forbidden_detail_ids.includes(id)):[];})(), error:state.p3LastError });

      function renderResearchArchive() {
        const recs = (window.JobPilotV66Bridge && window.JobPilotV66Bridge.getReadOnlyResearchRecords)
          ? window.JobPilotV66Bridge.getReadOnlyResearchRecords()
          : [];
        return `
          <div class="page-header">
            <div>
              <h1>历史记录 · 岗证补证（只读）</h1>
              <div class="page-sub">展示合成历史岗证归档，公开静态模式仅支持只读查阅，不发起外部抓取或模型调用。</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="btn btn-secondary btn-sm" data-nav="history">返回历史记录</button>
              <button class="btn btn-secondary btn-sm" data-nav="settings">资料与设置</button>
            </div>
          </div>
          <div class="card" style="padding:18px 20px;margin-bottom:14px;">
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.6;">
              以下为合成只读岗证档案（历史快照，不代表当前实时在招状态）。
            </div>
          </div>
          ${recs.map(r => `
            <div class="card" style="padding:18px 20px;margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
                <div>
                  <strong style="font-size:15px;color:var(--text-primary);">${esc(r.company)} · ${esc(r.title)}</strong>
                  <span style="margin-left:8px;font-size:12.5px;color:var(--text-muted);">${esc(r.city)} · ${esc(r.id)}</span>
                </div>
                <span class="badge badge-neutral">${esc(r.verdict)} · ${esc(r.verifiedAt)}</span>
              </div>
              <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;margin-bottom:10px;">${esc(r.summary)}</div>
              <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);line-height:1.65;">
                ${r.evidencePoints.map(pt => `<li>${esc(pt)}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        `;
      }

      function jpFitScoreRings() {
        document.querySelectorAll('.score-ring').forEach(function (r) {
          var t = r.querySelector('text');
          if (!t) return;
          var txt = (t.textContent || '').trim();
          var base = txt.length >= 4 ? 10.5 : (txt.length === 3 ? 11.5 : 13);
          t.setAttribute('font-size', String(base));
          try {
            var bb = t.getBBox();
            if (bb.width > 24.5) {
              var s = Math.max(9.2, base * (24.5 / bb.width));
              t.setAttribute('font-size', s.toFixed(1));
            }
          } catch (_) {}
        });
      }

      function persistAppState() {
        if (!window.JobPilotV66Bridge) return;
        try {
          window.JobPilotV66Bridge.saveAppState({
            state: state,
            favExported: MOCK_FAVORITES.map(f => ({ id: f.id, exported: !!f.exported, archived: !!f.archived, excluded: !!f.excluded })),
            p3Cases: typeof P3_CASES !== 'undefined' ? P3_CASES : null,
            agentPlanMeta: window.JobPilotV66Bridge.getAgentPlanMeta(),
          });
        } catch (_) {}
      }

      function restoreAppStateFromSession() {
        if (!window.JobPilotV66Bridge) return;
        const saved = window.JobPilotV66Bridge.loadAppState();
        if (saved && saved.state) {
          const skipKeys = { activeNav: 1 };
          for (const k of Object.keys(saved.state)) {
            if (!skipKeys[k] && Object.prototype.hasOwnProperty.call(state, k)) {
              state[k] = saved.state[k];
            }
          }
          if (Array.isArray(saved.favExported)) {
            saved.favExported.forEach(item => {
              const f = MOCK_FAVORITES.find(x => x.id === item.id);
              if (f) { f.exported = item.exported; f.archived = item.archived; f.excluded = item.excluded; }
            });
          }
          if (Array.isArray(saved.p3Cases) && typeof P3_CASES !== 'undefined') {
            P3_CASES = saved.p3Cases;
          }
          if (saved.agentPlanMeta) {
            window.JobPilotV66Bridge.setAgentPlanMeta(saved.agentPlanMeta);
          }
        }
        // Apply current static page route & query parameters authoritatively
        const pageRoute = window.JobPilotV66Bridge.getPageRoute();
        const pageSub = window.JobPilotV66Bridge.getPageSub();
        const qTab = window.JobPilotV66Bridge.getQueryParam('tab');
        const qSub = window.JobPilotV66Bridge.getQueryParam('sub');
        if (pageRoute === 'history') {
          state.activeNav = state.navMergeCandidate ? 'settings' : 'history';
          state.settingsTab = 'history';
          if (qTab === 'tasks') state.historyType = 'rounds';
          else if (qTab === 'logs') state.historyType = 'logs';
        } else if (pageRoute === 'research') {
          state.activeNav = 'research';
        } else {
          state.activeNav = pageRoute || 'workbench';
        }
        if (pageRoute === 'explore' && (pageSub === 'boss' || pageSub === 'zhaopin')) {
          state.exploreTab = pageSub;
        }
        if (pageRoute === 'eval') {
          state.evalSubTab = qTab === 'console' ? 'settings' : (state.evalSubTab || 'list');
        }
        if (pageRoute === 'kb' && qSub === 'eval') {
          state.kbEvalOpen = true;
        }
      }

      window.__JP_V66_APP_SAVE__ = persistAppState;

      window.addEventListener('resize', jpFitScoreRings);
      applyHashRoute();
      restoreAppStateFromSession();
      render();
    })();
  