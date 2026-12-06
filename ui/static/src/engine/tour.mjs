/** Explicit steps for the five-stage local walkthrough. */

export const CHAPTERS = Object.freeze([
  { id: 1, label: '设定条件', module: '资料与设置', outcome: '写下技能与求职要求' },
  { id: 2, label: '导入岗位', module: '发现与导入', outcome: '保存完整岗位原文' },
  { id: 3, label: '分析岗位', module: '智能分析', outcome: '提取信息，核对条件' },
  { id: 4, label: '核对依据', module: '求职工作台', outcome: '看过原文，再做决定' },
  { id: 5, label: '准备沟通', module: '沟通助手', outcome: '根据经历起草招呼语' },
]);

export const STEPS = Object.freeze({
  'profile-fill': {
    act: 1,
    route: 'profile',
    title: '载入示例求职画像',
    instruction: '点击「载入示例求职画像」，先填入本轮演练条件。',
    target: '[data-tour-id="profile-fill-btn"]',
    region: '[data-tour-id="profile-panel"]',
    preferredSide: 'right',
  },
  'profile-save': {
    act: 1,
    route: 'profile',
    title: '确认条件并保存画像',
    instruction: '浏览已填入的底线后，点击「保存求职画像」锁定本轮基准（仅写入演练沙盒）。',
    target: '[data-tour-id="profile-save-btn"]',
    region: '[data-tour-id="profile-fields"]',
    preferredSide: 'right',
  },
  'profile-receipt': {
    act: 1,
    route: 'profile',
    receipt: '求职画像已保存（演练沙盒）',
    title: '进入第 2 幕：导入岗位原文',
    instruction: '筛选基准已生效，准备好后点击「前往导入岗位原文」。',
    target: '[data-tour-id="profile-next-btn"]',
    region: '[data-tour-id="profile-receipt"]',
    preferredSide: 'below',
  },
  'import-fill': {
    act: 2,
    route: 'discover',
    title: '填入示例岗位原文',
    instruction: '点击「填入示例岗位原文」，先查看完整的原始招聘内容。',
    target: '[data-tour-id="import-fill-btn"]',
    region: '[data-tour-id="import-editor-card"]',
    preferredSide: 'right',
  },
  'import-parse': {
    act: 2,
    route: 'discover',
    receipt: '已填入「制造 AI 应用实施顾问」原文',
    title: '解析字段并检查重复',
    instruction: '点击「解析结构与查重」，看看同一批里的重复岗位会怎样处理。',
    target: '[data-tour-id="import-parse-btn"]',
    region: '[data-tour-id="import-editor-card"]',
    preferredSide: 'right',
  },
  'import-commit': {
    act: 2,
    route: 'discover',
    title: '确认信息无误后入库',
    instruction: '核对岗位与查重结果，确认无误后再入库。',
    target: '[data-tour-id="import-commit-btn"]',
    region: '[data-tour-id="import-preview-card"]',
    preferredSide: 'right',
  },
  'analysis-run': {
    act: 3,
    route: 'analysis',
    receipt: '岗位已入库',
    title: '启动单岗分析',
    instruction: '核对右侧待分析岗位与绑定画像，点击「开始单岗分析」（本地模拟 · ¥0）。',
    target: '[data-analysis-focus]',
    region: '[data-analysis-focus]',
    preferredSide: 'left',
  },
  'analysis-running': {
    act: 3,
    route: 'analysis',
    receipt: '已发起分析请求',
    title: '正在分析岗位',
    instruction: '本次分析包含安全扫描、条件抽取和规则核对。完成后在此查看结果。',
    target: '[data-analysis-focus]',
    region: '[data-analysis-focus]',
    preferredSide: 'left',
  },
  'analysis-receipt': {
    act: 3,
    route: 'analysis',
    title: '查看结果摘要后前往工作台',
    instruction: '确认原文依据与费用回执后，点击「前往工作台查看详情」。',
    target: '[data-analysis-focus]',
    region: '[data-analysis-focus]',
    preferredSide: 'left',
  },
  'workbench-open': {
    act: 4,
    route: 'workbench',
    title: '打开岗位进入原文核验',
    instruction: '可先用轮班样例练习排除与恢复，再打开主岗位核对原文。',
    target: '[data-tour-id="workbench-guide-row"]',
    region: '[data-tour-id="workbench-guide-row"]',
    preferredSide: 'below',
  },
  'detail-locate': {
    act: 4,
    route: 'detail',
    title: '从第一条依据看原文',
    instruction: '点击高亮的卡片，查看对应原句。',
    target: '[data-tour-id="detail-evidence-featured"]',
    region: '[data-tour-id="detail-evidence-featured"]',
    preferredSide: 'left',
  },
  'detail-evidence': {
    act: 4,
    route: 'detail',
    title: '核对原文，再做决定',
    instruction: '点任意卡片，查看对应的原文。',
    mobileInstruction: '切回「分析与依据」可继续核对其他条目。',
    target: '[data-tour-active-ev="true"]',
    region: '[data-tour-id="detail-evidence-section"]',
    allowTallRegion: true,
    secondaryTarget: '[data-tour-id="detail-jd-mark"]',
    sightlineSource: '[data-tour-active-ev="true"]',
    sightlineTarget: '[data-tour-id="detail-jd-mark"]',
    drawSightline: true,
    ctaLabel: '去做决定',
    ctaAction: 'tour:advance-to-decide',
    preferredSide: 'below-left',
  },
  'detail-decide': {
    act: 4,
    route: 'detail',
    title: '将岗位标为「待沟通」',
    instruction: '如果你想继续，选「待沟通」。',
    target: '[data-tour-id="detail-contact-btn"]',
    secondaryTarget: '[data-tour-id="detail-jd-mark"]',
    preferredSide: 'below',
  },
  'detail-handoff': {
    act: 4,
    route: 'detail',
    receipt: '已标为「待沟通」',
    title: '准备一份沟通草稿',
    instruction: '点击「准备文案」，选择可引用的经历。',
    target: '[data-tour-id="detail-to-chat-btn"]',
    region: '[data-tour-id="detail-decision-bar"]',
    preferredSide: 'below',
  },
  'chat-fact': {
    act: 5,
    route: 'chat',
    title: '选择可引用的示例经历',
    instruction: '勾选至少一条示例经历，再生成草稿。',
    target: '[data-tour-id="chat-facts-box"]',
    region: '[data-tour-id="chat-facts-box"]',
    preferredSide: 'right',
  },
  'chat-generate': {
    act: 5,
    route: 'chat',
    receipt: '已勾选可引用经历',
    title: '生成首轮沟通文案',
    instruction: '点击「生成沟通文案」，将勾选的经历与岗位职责自然结合。',
    target: '[data-tour-id="chat-generate-btn"]',
    region: '[data-tour-id="chat-actions-bar"]',
    preferredSide: 'right',
  },
  'chat-verify': {
    act: 5,
    route: 'chat',
    receipt: '沟通草稿已生成',
    title: '先看文案，再核对引用',
    instruction: '上方已生成首轮沟通草稿，看完内容后点击「核验本稿引用」。',
    target: '[data-tour-id="chat-cite-btn"]',
    region: '[data-tour-id="chat-draft-stage"]',
    scrollTarget: '[data-tour-id="chat-draft-stage"]',
    allowTallRegion: true,
    readingRegion: true,
    preferredSide: 'below-left',
  },
  'chat-complete-ready': {
    act: 5,
    route: 'chat',
    receipt: '已展开引用 · 草稿未发送',
    title: '核对引用并查看总结',
    instruction: '草稿正文、岗位原句与示例经历可同屏核对，确认后点击「查看本轮演练总结」。',
    target: '[data-tour-id="chat-finale-btn"]',
    region: '[data-tour-id="chat-draft-stage"]',
    scrollTarget: '[data-tour-id="chat-draft-stage"]',
    mobileScrollTarget: '[data-tour-id="chat-cited-box"]',
    allowTallRegion: true,
    readingRegion: true,
    preferredSide: 'below-left',
  },
  'portfolio-handoff': {
    act: 5,
    route: 'chat',
    receipt: '业务演练完成',
    title: '了解完整的 JobPilot AI',
    instruction: '通过左侧「项目作品集」，可以随时了解真实生产系统、项目成果与个人贡献。',
    mobileInstruction: '通过底部导航中的「作品集」，可以随时了解真实生产系统、项目成果与个人贡献。',
    ctaLabel: '查看本轮演练总结',
    ctaAction: 'tour:portfolio-to-finale',
    target: '[data-portfolio-entry="rail"]',
    mobileTarget: '[data-portfolio-entry="mobile-nav"]',
    region: '[data-portfolio-entry="rail"]',
    mobileRegion: '[data-portfolio-entry="mobile-nav"]',
    allowNavTarget: true,
    skipAutoScroll: true,
    preferredSide: 'right',
  },
});

export class TourDirector {
  constructor() {
    this.active = false;
    this.paused = false;
    this.showOverview = false;
    this.stepId = null;
    this.showFinale = false;
    this.completedCount = 0;
  }

  /**
   * Opens Act 0 visual flow overview first ("Total -> Detail -> Total").
   */
  openOverview() {
    this.active = true;
    this.paused = false;
    this.showOverview = true;
    this.showFinale = false;
    this.stepId = 'overview';
  }

  /**
   * User clicks "开始体验" inside the Opening Overview -> starts Act 1 cleanly.
   */
  beginFromOverview() {
    this.active = true;
    this.paused = false;
    this.showOverview = false;
    this.showFinale = false;
    this.stepId = 'profile-fill';
  }

  startFresh() {
    this.openOverview();
  }

  setStep(stepId) {
    if (!this.active) return;
    if (stepId === 'finale') {
      const enteringFinale = !this.showFinale || this.stepId !== 'finale';
      this.stepId = 'finale';
      this.showOverview = false;
      this.showFinale = true;
      if (enteringFinale) this.completedCount += 1;
      return;
    }
    if (STEPS[stepId]) {
      this.stepId = stepId;
      this.showOverview = false;
      this.showFinale = false;
    }
  }

  pause() {
    if (!this.active || this.showOverview || this.showFinale) return;
    this.paused = true;
  }

  resume() {
    if (!this.active) return;
    this.paused = false;
  }

  exit() {
    this.active = false;
    this.paused = false;
    this.showOverview = false;
    this.showFinale = false;
    this.stepId = null;
  }

  currentStep() {
    if (!this.active || !this.stepId || this.showOverview || this.showFinale) return null;
    return { id: this.stepId, ...STEPS[this.stepId] };
  }
}
