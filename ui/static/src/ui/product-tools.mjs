import { caseStartingRows, favoritePairs } from '../../experience.mjs';
import { canCommit, importLabels, platformLabels } from '../engine/api-store.mjs';
import { isActiveTask, taskLabels, draftTaskLabels } from '../../api.mjs';
import { isProcessedJob, isWaitingToContact, jobProgress, needsJobAnalysis, needsJobReview, renderTimeTag } from './free-mode.mjs';

export function profileFields(draft, esc) {
  const text = (name, label, placeholder = '') => `<label class="field"><span>${label}</span><input name="${name}" maxlength="200" value="${esc(draft[name])}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ''}></label>`;
  const optionalValues = [
    draft.city,
    draft.salary,
    draft.career,
    draft.qualifications,
    draft.projects,
    draft.stance === 'selective' ? 'selective' : '',
    draft.skills_complete ? '1' : '',
    draft.qualifications_complete ? '1' : '',
  ];
  const filledOptional = optionalValues.filter(Boolean).length;

  return `
    <label class="field"><span>求职方向</span><input name="direction" maxlength="200" value="${esc(draft.direction)}" placeholder="例如：生产计划、AI 应用实施"></label>
    <label class="field full-span"><span>不接受的条件（底线偏好）</span><input name="dealbreakers" maxlength="200" value="${esc(draft.dealbreakers)}" placeholder="例如：高频出差、夜班带班"></label>
    <details class="fm-disclosure fm-profile-more full-span">
      <summary>
        <span>进阶偏好与完整度核对（选填）</span>
        <span class="fm-disclosure-meta">${filledOptional ? `已填 ${filledOptional} 项` : '意向城市、背景、完整度'}</span>
      </summary>
      <div class="fm-disclosure-body">
        <div class="field-grid">
          ${text('city', '意向城市', '例如：上海、杭州、苏州')}
          ${text('salary', '期望薪资范围', '例如：15–22K/月')}
          ${text('career', '职业背景摘要', '简述过往行业与岗位经验')}
          ${text('qualifications', '证书与资质', '例如：PMP、精益绿带')}
          <label class="field"><span>筛选态度</span><select name="stance">
            <option value="open" ${draft.stance !== 'selective' ? 'selected' : ''}>开放了解</option>
            <option value="selective" ${draft.stance === 'selective' ? 'selected' : ''}>严格筛选</option>
          </select></label>
          <label class="field full-span"><span>项目经历</span><textarea name="projects" rows="3" maxlength="2000" placeholder="可选填代表性项目摘要，供个人参考">${esc(draft.projects)}</textarea></label>
        </div>
        <div class="fm-completeness-group">
          <p class="fm-completeness-hint">勾选“已完整核对”后，分析会把未列出的技能或资质视为“未具备”而非“待确认”。</p>
          <div class="fm-check-row">
            <label class="fm-check-item"><input type="checkbox" name="skills_complete" ${draft.skills_complete ? 'checked' : ''}> <span>技能清单已完整核对</span></label>
            <label class="fm-check-item"><input type="checkbox" name="qualifications_complete" ${draft.qualifications_complete ? 'checked' : ''}> <span>资质清单已完整核对</span></label>
          </div>
        </div>
      </div>
    </details>`;
}

export function editableFacts(ws, esc) {
  const form = fact => `<form class="profile-form fm-fact-form" data-form="fact" data-fact="${fact?.id || ''}">
    <label class="field"><span>经历内容</span><textarea name="text" required maxlength="600" rows="2" placeholder="用客观事实描述做过的事与交付结果">${esc(fact?.text)}</textarea></label>
    <div class="fm-check-row">
      <label class="fm-check-item"><input type="checkbox" name="confirmed" ${fact?.confirmed ? 'checked' : ''}> <span>已核对此事实</span></label>
      <label class="fm-check-item"><input type="checkbox" name="allow_draft" ${fact?.allow_draft ? 'checked' : ''}> <span>允许沟通草稿引用</span></label>
    </div>
    <div class="form-footer-row">
      <button type="submit" class="btn primary btn-sm">${fact?.withdrawn ? '保存新版本并恢复' : '保存经历'}</button>
      ${fact && !fact.withdrawn ? '<button type="submit" class="btn secondary btn-sm" value="withdraw">撤回经历</button>' : ''}
    </div>
  </form>`;

  return `${ws.facts.length ? `<ul class="fact-list fm-fact-list">
    ${ws.facts.map(fact => {
      const statusText = fact.withdrawn ? '已撤回' : fact.confirmed ? (fact.allow_draft ? '已核对 · 可引用' : '已核对') : '待核对';
      const statusClass = fact.withdrawn ? 'is-withdrawn' : fact.confirmed ? 'is-confirmed' : 'is-pending';
      return `<li class="fact-row fm-fact-card"><details class="fm-fact-details">
        <summary class="fm-fact-summary">
          <span class="fm-fact-text">${esc(fact.text)}</span>
          <span class="fm-fact-badges">
            <span class="fm-fact-pill ${statusClass}">${statusText}</span>
            ${fact.synthetic ? '<span class="fm-fact-synthetic">合成示例</span>' : ''}
          </span>
        </summary>
        ${form(fact)}
      </details></li>`;
    }).join('')}
  </ul>` : `<p class="fm-empty-inline">暂无已保存的可引用经历。添加并核对真实经历后，可在沟通助手中勾选引用。</p>`}
  <details class="fm-disclosure fm-add-fact"><summary>+ 添加一条可引用经历</summary><div class="fm-disclosure-body">${form()}</div></details>`;
}

export function personalDemoTools(ws) {
  if (ws.view !== 'personal') return '';
  return `<details class="fm-disclosure fm-demo-box">
    <summary>体验示例</summary>
    <div class="fm-disclosure-body">
      <div class="inline-actions">
        <button type="button" class="btn secondary btn-sm" data-act="profile:fill-sample">填入示例画像参考</button>
        <button type="button" class="btn secondary btn-sm" data-act="facts:synthetic">添加示例经历</button>
      </div>
    </div>
  </details>`;
}

export function importSideTools(ws, activeCase, esc, internal = ws.view === 'complex') {
  const missing = activeCase && caseStartingRows(ws.view).some(row =>
    !ws.postings.some(job => job.title === row.title && job.company === row.company));
  const samplePairs = favoritePairs(ws.view);
  const match = ws.favoriteMatch;
  const pairs = ws.view === 'complex' ? samplePairs.map(({company, title}) => [company, title]) : match?.pairs;
  const matched = ws.postings.filter(job => !job.excluded && pairs?.some(([company, title]) =>
    job.company === company && job.title === title));
  return `<section class="dossier-card fm-import-side">
    <div class="card-head-row fm-compact-head">
      <div>
        <h2>本地文件导入</h2>
      </div>
    </div>
    <div class="fm-file-upload-box">
      <label class="btn secondary fm-file-trigger">
        <input type="file" class="fm-sr-file" data-import-file accept=".txt,.md,.csv,.json">
        <span>选择本地文件导入</span>
      </label>
      <p class="fm-upload-hint">支持 TXT / MD / CSV / JSON，单文件 ≤ 512 KB</p>
    </div>

    <div class="fm-side-divider"></div>

    <div class="fm-accordion-stack">
      <details class="fm-disclosure fm-side-disclosure">
        <summary>
          <span>导入批次记录</span>
          <span class="fm-disclosure-meta">${ws.imports.length} 批</span>
        </summary>
        <div class="fm-disclosure-body">
          ${ws.imports.length ? `<ul class="fm-batch-list">${ws.imports.map((receipt, idx) => `<li>
            <strong>第 ${ws.imports.length - idx} 批</strong>
            <span>入库 ${receipt.added} · 重复 ${receipt.duplicates}${receipt.cross ? ` · 疑似同岗 ${receipt.cross}` : ''}</span>
            <code class="fm-batch-code">${esc(receipt.id.slice(0, 8))}</code>
          </li>`).join('')}</ul>` : '<p class="fm-empty-inline">当前工作区尚无导入批次。</p>'}
        </div>
      </details>

      ${internal && activeCase && ['manufacture', 'ai'].includes(ws.view) ? `<details class="fm-disclosure fm-side-disclosure">
        <summary>查重与字段补全演练</summary>
        <div class="fm-disclosure-body">
          <button type="button" class="btn secondary btn-sm" data-act="import:fill-practice">填入演练原文</button>
        </div>
      </details>` : ''}
      ${missing ? `<details class="fm-disclosure fm-side-disclosure">
        <summary>补回案例原始岗位</summary>
        <div class="fm-disclosure-body">
          <p class="card-sub">补回缺少的示例岗位，已有记录自动去重。</p>
          <button type="button" class="btn secondary btn-sm" data-act="import:restore-case">补回案例原始岗位</button>
        </div>
      </details>` : ''}

      ${internal ? `<details class="fm-disclosure fm-side-disclosure" ${match ? 'open' : ''}>
        <summary>
          <span>${ws.view === 'complex' ? '收藏同步演练' : '收藏名单与原文演练'}</span>
        </summary>
        <div class="fm-disclosure-body">
          <p class="card-sub">离线演示，不连接真实招聘平台。</p>
          ${ws.view !== 'complex' ? `
            <button type="button" class="btn secondary btn-sm" data-act="import:favorites">预览完整收藏原文</button>
            <form data-form="favorite-match" class="profile-form fm-fav-form">
              <label class="field"><span>公司与岗位名单</span>
                <textarea name="pairs" rows="3" maxlength="12000" required placeholder="每行一条：公司,岗位">${esc(match?.text ?? samplePairs.map(pair => pair.company + ',' + pair.title).join('\n'))}</textarea>
              </label>
              <button type="submit" class="btn secondary btn-sm">预览匹配岗位</button>
            </form>` : ''}
          ${pairs ? `<form data-form="favorite-exclude" class="profile-form fm-fav-form" tabindex="-1">
            <h4 class="fm-mini-title">${ws.view === 'complex' ? '轻量收藏名单' : `匹配到 ${matched.length} 条在列岗位`}</h4>
            <p class="card-sub">按公司与岗位名称精确匹配。排除仅作用于本工作区已入库记录，可在工作台恢复。</p>
            ${matched.map(job => `<label class="fm-check-item"><input type="checkbox" name="posting" value="${job.id}"> <span>${esc(job.company)} · ${esc(job.title)}</span></label>`).join('')}
            ${!matched.length ? '<p class="fm-empty-inline">没有可排除的匹配记录。</p>' : ''}
            <div class="inline-actions">
              <button type="submit" class="btn secondary btn-sm" ${matched.length ? '' : 'disabled'}>排除所选已入库岗位</button>
              ${match ? '<button type="button" class="btn subtle btn-sm" data-act="favorites:cancel">取消</button>' : ''}
              <button type="button" class="btn subtle btn-sm" data-act="board:open-excluded">查看已排除岗位</button>
            </div>
          </form>` : ''}
        </div>
      </details>` : ''}
    </div>
  </section>`;
}

export function importOfflineArchive(ws, esc, internal = ws.view === 'complex') {
  if (!internal) return '';
  return `<section class="fm-offline-archive">
    <details class="fm-disclosure fm-archive-disclosure" ${ws.platformOpen ? 'open' : ''}>
      <summary>
        <span class="fm-archive-title">岗探演练</span>
        <span class="fm-disclosure-meta">未连接招聘平台</span>
      </summary>
      <div class="fm-disclosure-body">
        <div class="fm-platform-grid">
          ${['boss', 'zl'].map(platform => {
            const prefs = ws.preferences.platforms?.[platform] || {};
            const stage = prefs.stage || 0;
            return `<details class="fm-platform-card" ${ws.platformOpen === platform ? 'open' : ''}>
              <summary>${platformLabels[platform]} <span class="fm-disclosure-meta">${['未开始', '1/2 已核对', '2/2 已完成'][stage]}</span></summary>
              <form data-form="platform" data-platform="${platform}" class="profile-form">
                <div class="field-grid">
                  <label class="field"><span>目标城市</span><input name="city" value="${esc(prefs.city)}" maxlength="100"></label>
                  <label class="field"><span>岗位关键词</span><input name="keywords" value="${esc(prefs.keywords)}" maxlength="100"></label>
                </div>
                <div class="form-footer-row">
                  <button type="submit" class="btn secondary btn-sm" value="save">保存演练范围</button>
                  ${stage < 2 ? `<button type="submit" class="btn secondary btn-sm" value="advance">${stage ? '完成演练' : '开始流程演练'}</button>` : ''}
                  <span class="save-hint">${['尚未开始演练', '1/2 · 已核对范围', '2/2 · 演练完成'][stage]}</span>
                </div>
              </form>
            </details>`;
          }).join('')}
        </div>
      </div>
    </details>
  </section>`;
}

export function importTools(ws, activeCase, esc) {
  return `${importSideTools(ws, activeCase, esc)}${importOfflineArchive(ws, esc)}`;
}

export function repairImport(repair, esc) {
  if (!repair) return '';
  return `<section class="dossier-card fm-panel-reveal">
    <h2>补全导入信息</h2>
    <p class="card-sub">以下条目缺少岗位名称、招聘企业或原文内容，补全后将重新执行结构解析与查重。</p>
    <form class="profile-form" data-form="import-repair">
      ${repair.rows.map((row, index) => {
        if (row.title?.trim() && row.company?.trim() && row.jd?.trim()) return '';
        return `<fieldset class="field-grid fm-repair-set"><legend>第 ${index + 1} 条</legend>
          <label class="field"><span>岗位名称</span><input required maxlength="200" name="title-${index}" value="${esc(row.title)}"></label>
          <label class="field"><span>招聘企业</span><input required maxlength="200" name="company-${index}" value="${esc(row.company)}"></label>
          <label class="field full-span"><span>岗位原文</span><textarea required rows="4" name="jd-${index}">${esc(row.jd)}</textarea></label>
        </fieldset>`;
      }).join('')}
      <div class="form-footer-row">
        <button type="submit" class="btn primary">补全后重新查重</button>
        <button type="button" class="btn subtle" data-act="import:back">取消补全</button>
      </div>
    </form>
  </section>`;
}

export function importSelection(preview) {
  const automatic = preview.rows.filter(item => item.status !== 'cross' && canCommit({ rows: [item], keep: preview.keep }));
  const rows = preview.rows.filter(item => item.status === 'cross'
    ? preview.keep.has(item.index)
    : automatic.includes(item) && !preview.unselected?.has(item.index));
  const selected = new Set(rows.map(item => item.index));
  const requiresPreview = Boolean(preview.needsRefresh || automatic.some(item => !selected.has(item.index))
    || rows.some(item => item.match_id?.startsWith('row:') && !selected.has(Number(item.match_id.slice(4)))));
  return { automatic, rows, selected, requiresPreview };
}

function importConfirmationText(requiresPreview) {
  return requiresPreview ? '重新查重并核对所选岗位' : '确认入库，进入智能分析';
}

export function syncImportSelection(root, preview) {
  const review = root.querySelector('[data-import-review]');
  const { rows, selected, requiresPreview } = importSelection(preview);
  review.querySelector('[data-import-count]').textContent = `拟提交 ${rows.length} 条`;
  const confirm = review.querySelector('[data-act="import:commit"]');
  confirm.textContent = importConfirmationText(requiresPreview);
  confirm.disabled = rows.length === 0;
  for (const input of review.querySelectorAll('[data-import-include],[data-keep]')) {
    input.checked = selected.has(Number(input.dataset.importInclude ?? input.dataset.keep));
  }
}

export function importReceipt(preview, esc) {
  if (preview.rows.length > 1 || preview.selectionParent || preview.needsRefresh) {
    const { automatic, rows, selected, requiresPreview } = importSelection(preview);
    const defaultIds = new Set(automatic.map(item => item.index));
    return `<section class="dossier-card preview-card fm-panel-reveal" data-import-review>
      <header class="card-head-row">
        <h2>${preview.needsRefresh ? '请重新查重' : preview.selectionParent ? '核对所选岗位' : '导入确认预览'}</h2>
        <span class="dedupe-pill is-new">共 ${preview.rows.length} 条</span>
      </header>
      ${preview.needsRefresh ? '<p class="card-sub">工作区岗位已变化，请重新查重后确认。</p>' : preview.selectionParent ? '<p class="card-sub">已对所选岗位重新查重，请核对结果后确认。</p>' : ''}
      <div class="fm-import-selection-actions">
        ${automatic.length > 1 ? `<button type="button" class="btn subtle btn-sm" data-act="import:select-all">全选</button>
          <button type="button" class="btn subtle btn-sm" data-act="import:clear-selection">取消全选</button>` : ''}
        <span class="muted-meta" data-import-count role="status">拟提交 ${rows.length} 条</span>
      </div>
      <ul class="fact-list">
        ${preview.rows.map(item => {
          const status = esc(importLabels[item.status]);
          const { index, row } = item;
          const salary = row.salary || '薪资未披露';
          const cross = item.status === 'cross';
          const selection = cross
            ? `<label class="fm-check-item fm-cross-keep"><input type="checkbox" data-keep="${index}" ${selected.has(index) ? 'checked' : ''}>
                <span class="sr">${esc(row.title)}，作为独立岗位保留</span></label>`
            : `<input type="checkbox" data-import-include="${index}" aria-label="${esc(row.title)} · ${esc(row.company)}：${status}"
                ${selected.has(index) ? 'checked' : ''} ${defaultIds.has(index) ? '' : 'disabled'}>`;
          return `<li class="fact-row fm-preview-row fm-import-multi-row">
            <div class="fm-import-row-choice">${selection}</div>
            <details class="fm-import-multi-entry">
              <summary class="fm-fact-summary">
                <span class="fm-import-row-title"><strong>${esc(row.title)}</strong><span>${esc(row.company)}</span></span>
                <span class="fm-import-row-salary">${esc(salary)}</span>
                <span class="fm-fact-pill ${item.status === 'new' ? 'is-confirmed' : 'is-pending'}">${status}</span>
                <span class="fm-import-chevron" aria-hidden="true"></span>
              </summary>
              <section class="fm-import-check">
                <h3>信息核对</h3>
                <dl>
                  <div class="fm-import-pay"><dt>招聘薪资</dt><dd${/\d/.test(salary) ? ' class="has-numeric-pay"' : ''}>${esc(salary)}</dd></div>
                  <div><dt>工作城市</dt><dd>${esc(row.city || '未注明')}</dd></div>
                  <div><dt>招聘来源</dt><dd>${esc(item.display.platformLabel)}</dd></div>
                  <div><dt>查重状态</dt><dd>${status}</dd></div>
                </dl>
                ${cross ? '<p class="muted-meta">请核对后勾选行首，作为独立岗位保留。</p>' : ''}
              </section>
              <section class="fm-import-original">
                <h3>招聘原文</h3>
                <pre class="raw-jd-pre"><span>${esc(row.jd_text).replaceAll('\r', '&#13;')}</span></pre>
              </section>
            </details>
          </li>`;
        }).join('')}
      </ul>
      <div class="form-footer-row">
        <button type="button" class="btn primary" data-act="import:commit" ${rows.length ? '' : 'disabled'}>${importConfirmationText(requiresPreview)}</button>
        <button type="button" class="btn subtle" data-act="import:back">${preview.selectionParent ? '返回上一次核对' : '返回修改'}</button>
      </div>
    </section>`;
  }
  return `<section class="dossier-card preview-card fm-panel-reveal">
    <header class="card-head-row">
      <div>
        <h2>导入确认预览</h2>
      </div>
      <span class="dedupe-pill is-new">共 ${preview.rows.length} 条</span>
    </header>
    <ul class="fact-list">
      ${preview.rows.map(item => {
        const status = esc(importLabels[item.status]);
        const salary = item.row.salary || '薪资未披露';
        const cross = item.status === 'cross';
        return `<li class="fact-row fm-preview-row fm-import-review">
          <details class="fm-import-entry">
            <summary class="fm-fact-summary">
              <span class="fm-fact-text"><strong>${esc(item.row.title)}</strong> · ${esc(item.row.company)}</span>
              <span class="fm-fact-pill ${item.status === 'new' ? 'is-confirmed' : 'is-pending'}">${status}</span>
              <span class="fm-import-chevron" aria-hidden="true"></span>
            </summary>
            <section class="fm-import-original">
              <h3>招聘原文</h3>
              <pre class="raw-jd-pre"><span>${esc(item.row.jd_text).replaceAll('\r', '&#13;')}</span></pre>
            </section>
          </details>
          <section class="fm-import-check">
            <div class="fm-import-fields">
              <h3>信息核对</h3>
              <dl>
                <div class="fm-import-pay"><dt>招聘薪资</dt><dd${/\d/.test(salary) ? ' class="has-numeric-pay"' : ''}>${esc(salary)}</dd></div>
                <div><dt>工作城市</dt><dd>${esc(item.row.city || '未注明')}</dd></div>
                <div><dt>招聘来源</dt><dd>${esc(item.display.platformLabel)}</dd></div>
                <div><dt>查重状态</dt><dd>${status}</dd></div>
              </dl>
            </div>
            ${cross ? `<label class="fm-check-item fm-cross-keep fm-import-keep"><input type="checkbox" data-keep="${item.index}" ${preview.keep.has(item.index) ? 'checked' : ''}> <span>作为独立岗位保留</span></label>` : ''}
          </section>
        </li>`;
      }).join('')}
    </ul>
    <div class="form-footer-row">
      <button type="button" class="btn primary" data-act="import:commit" ${canCommit(preview) ? '' : 'disabled'}>确认入库，进入智能分析</button>
      <button type="button" class="btn subtle" data-act="import:back">返回修改</button>
    </div>
  </section>`;
}

export function taskHistory(ws, esc) {
  if (!ws.tasks.length) {
    return `<p class="fm-quiet-foot">暂无分析或草稿任务记录。</p>`;
  }
  const activeOrFailed = ws.tasks.some(task => isActiveTask(task) || task.status === 'failed');
  return `<details class="fm-disclosure fm-task-history" ${activeOrFailed ? 'open' : ''}>
    <summary>
      <span>任务记录（${ws.tasks.length}）</span>
      <span class="fm-disclosure-meta">${activeOrFailed ? '含进行中或失败任务' : '按最近更新排序'}</span>
    </summary>
    <div class="fm-disclosure-body">
      <ul class="fact-list fm-task-list">${ws.tasks.map(task => {
        const job = ws.postings.find(item => item.id === task.posting);
        const kind = task.kind === 'draft' ? '草稿' : '分析';
        const statusText = (task.kind === 'draft' ? draftTaskLabels : taskLabels)[task.status];
        const statusTone = isActiveTask(task) ? 'is-pending' : task.status === 'failed' ? 'is-withdrawn' : 'is-confirmed';
        return `<li class="fact-row fm-task-row">
          <div class="fm-task-meta">
            <div class="fm-task-head">
              <strong>${esc(job?.title || '已归档岗位')} · ${kind}</strong>
              <span class="fm-fact-pill ${statusTone}">${esc(statusText)}</span>
            </div>
            <p class="fm-task-sub">${renderTimeTag(task.updated, esc)}${task.error ? ` · <span class="fm-task-err">${esc(task.error)}</span>` : ''}</p>
          </div>
          <div class="inline-actions">${isActiveTask(task) ? `
            <button type="button" class="btn secondary btn-sm" data-act="${task.kind === 'draft' ? 'chat' : 'analysis'}:resume:${task.id}">继续查看状态</button>
            <button type="button" class="btn subtle btn-sm" data-act="analysis:cancel:${task.id}">取消任务</button>` : job ? `
            <button type="button" class="btn secondary btn-sm" data-act="job:${task.kind === 'draft' ? 'to-chat' : 'open'}:${job.id}">查看岗位</button>` : ''}
          </div>
        </li>`;
      }).join('')}</ul>
    </div>
  </details>`;
}

const filterOptions = {
  group: [['active', '在列岗位'], ['pending', '待分析或更新'], ['undecided', '未决定（已分析）'],
    ['review', '需核对'], ['contact', '待沟通'], ['processed', '已处理岗位'], ['contacted', '已沟通'], ['skipped', '已略过'],
    ['star', '已收藏'], ['excluded', '已排除'], ['all', '全部含已排除']],
  order: [['recent', '最近入库'], ['oldest', '最早入库'], ['priority', '行动建议'], ['fit', '适合程度'], ['salary', '月薪下限'], ['salaryMax', '月薪上限'], ['company', '公司名称']],
};

export function filteredJobs(ws) {
  const {
    query = '', group = 'active', order = 'recent', city, source, fit, action,
    minPay, maxPay, from, to, batch, archive,
  } = ws.boardFilter || {};
  const batchIds = new Set(ws.imports.find(receipt => receipt.id === batch)?.postings || []);
  const actionRank = { advance: 4, explore: 3, hold: 2, skip: 1 };
  const fitRank = { match: 4, partial: 3, U: 2, gap: 1 };
  const q = query.trim().toLowerCase();
  return ws.postings.filter(job => {
    if (group === 'excluded' ? !job.excluded : group !== 'all' && job.excluded) return false;
    if (group === 'star' && !job.star || group === 'contact' && !isWaitingToContact(job)
        || group === 'pending' && !needsJobAnalysis(job) || group === 'review' && !needsJobReview(job)
        || group === 'processed' && !isProcessedJob(job)
        || group === 'undecided' && (!job.evaluation || jobProgress(job) !== 'new')
        || ['skipped', 'contacted'].includes(group) && jobProgress(job) !== group) return false;
    if (city && job.city !== city || source && job.platform !== source || batch && !batchIds.has(job.id)) return false;
    if (action && job.evaluation?.projection.action !== action || fit && job.evaluation?.projection.fit !== fit) return false;
    if (archive && !job.historicalEvaluation || minPay && !(job.pay.monthly_upper_yuan >= Number(minPay))
        || maxPay && !(job.pay.monthly_lower_yuan != null && job.pay.monthly_lower_yuan <= Number(maxPay))) return false;
    const date = job.created.slice(0, 10);
    if (from && date < from || to && date > to) return false;
    return !q || [job.title, job.company, job.city].some(field => field.toLowerCase().includes(q));
  }).sort((a, b) => {
    if (order === 'company') return a.company.localeCompare(b.company, 'zh-CN');
    if (order === 'salary') return (b.pay.monthly_lower_yuan ?? -1) - (a.pay.monthly_lower_yuan ?? -1);
    if (order === 'salaryMax') return (b.pay.monthly_upper_yuan ?? -1) - (a.pay.monthly_upper_yuan ?? -1);
    if (order === 'priority') return (actionRank[b.evaluation?.projection.action] || 0) - (actionRank[a.evaluation?.projection.action] || 0);
    if (order === 'fit') return (fitRank[b.evaluation?.projection.fit] || 0) - (fitRank[a.evaluation?.projection.fit] || 0);
    return order === 'oldest' ? a.created.localeCompare(b.created) : b.created.localeCompare(a.created);
  });
}

export function nextBoardJob(ws, id) {
  const visible = filteredJobs(ws);
  const current = visible.findIndex(job => job.id === id);
  if (current >= 0) return visible[current + 1];
  const order = ws.detailBoardOrder || [];
  const prior = order.indexOf(id);
  if (prior < 0) return;
  return order.slice(prior + 1).map(id => visible.find(job => job.id === id)).find(Boolean);
}

export function boardTools(ws, esc) {
  const filter = ws.boardFilter || {};
  const select = (name, label, options) => `<label class="field"><span>${label}</span>
    <select name="${name}" data-board-filter>${options.map(([value, text]) =>
      `<option value="${esc(value)}" ${(filter[name] || (name === 'group' ? 'active' : name === 'order' ? 'recent' : '')) === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  const input = (name, label, type, placeholder = '') => `<label class="field"><span>${label}</span>
    <input name="${name}" type="${type}" data-board-filter value="${esc(filter[name])}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ''}></label>`;
  const cityOptions = [...new Set(ws.postings.map(job => job.city).filter(Boolean))].sort().map(city => [city, city]);
  const advancedKeys = ['city', 'source', 'action', 'fit', 'batch', 'archive', 'minPay', 'maxPay', 'from', 'to'];
  const advancedActive = advancedKeys.filter(key => Boolean(filter[key])).length;
  const hasAnyFilter = Boolean(filter.query || (filter.group && filter.group !== 'active') || (filter.order && filter.order !== 'recent') || advancedActive);
  return `<section class="dossier-card fm-board-tools">
    <div class="fm-board-bar">
      <div class="fm-board-search">${input('query', '搜索岗位', 'search', '按岗位、公司或城市筛选…')}</div>
      <div class="fm-board-select">${select('group', '分组', filterOptions.group)}</div>
      <div class="fm-board-select">${select('order', '排序', filterOptions.order)}</div>
      <div class="fm-board-clear">
        <button type="button" class="btn subtle btn-sm" data-act="board:clear" ${hasAnyFilter ? '' : 'disabled'}>清除筛选</button>
      </div>
    </div>
    <details class="raw-jd-disclosure fm-board-advanced" ${ws.boardFiltersOpen ? 'open' : ''}>
      <summary><span>更多筛选与默认视图</span>${advancedActive ? `<span class="fm-disclosure-meta">已选 ${advancedActive} 项</span>` : ''}</summary>
      <div class="fm-disclosure-body">
        <div class="field-grid fm-filter-grid">
          ${select('city', '城市', [['', '全部城市'], ...cityOptions])}
          ${select('source', '来源', [['', '全部来源'], ...Object.entries(platformLabels)])}
          ${select('action', '行动建议', [['', '全部建议'], ['advance', '值得沟通'], ['explore', '先问清条件'], ['hold', '信息待确认'], ['skip', '有已知门槛']])}
          ${select('fit', '适合程度', [['', '全部程度'], ['match', '高度适合'], ['partial', '部分适合'], ['gap', '存在差距'], ['U', '待确认']])}
          ${select('batch', '导入批次', [['', '全部批次'], ...ws.imports.map((receipt, i) => [receipt.id, '第 ' + (i + 1) + ' 批'])])}
          ${select('archive', '评估范围', [['', '全部结果'], ['history', '有历史评估']])}
          ${input('minPay', '最低月薪（元）', 'number')}
          ${input('maxPay', '最高月薪（元）', 'number')}
          ${input('from', '入库起始日期', 'date')}
          ${input('to', '入库截止日期', 'date')}
        </div>
        <div class="form-footer-row">
          <button type="button" class="btn secondary btn-sm" data-act="board:save">保存为默认视图</button>
          <button type="button" class="btn subtle btn-sm" data-act="board:load" ${ws.preferences.board ? '' : 'disabled'}>载入默认视图</button>
          ${ws.preferences.board ? '<button type="button" class="btn subtle btn-sm" data-act="board:forget">移除默认视图</button>' : ''}
        </div>
      </div>
    </details>
  </section>`;
}

export function postingScopeAction(job) {
  const label = job.excluded
    ? (isWaitingToContact({ ...job, excluded: false }) ? '恢复并回到待沟通' : '恢复至在列岗位')
    : '排除此岗位';
  return `<button type="button" class="btn subtle btn-sm" data-act="job:${job.excluded ? 'restore' : 'exclude'}:${job.id}">${label}</button>`;
}

export function evaluationHistory(history, esc) {
  if (!history.length) return '';
  return `<details class="fm-disclosure fm-eval-history">
    <summary>
      <span>评估历史（${history.length}）</span>
      <span class="fm-disclosure-meta">保留各画像版本核对记录</span>
    </summary>
    <div class="fm-disclosure-body fm-history-stack">
      ${history.map(ev => `<details class="fm-history-item">
        <summary>
          <span>${renderTimeTag(ev.created, esc)} · 画像 v${ev.profile}</span>
          <span class="fm-fact-pill ${ev.historical ? 'is-pending' : 'is-confirmed'}">${ev.historical ? '历史评估' : '当前评估'}</span>
        </summary>
        <div class="fm-history-body">
          ${ev.projection.reasons?.length ? `<p class="card-sub">${ev.projection.reasons.map(esc).join('；')}</p>` : ''}
          ${ev.evidence?.length ? `<ul class="fm-quote-list">${ev.evidence.map(anchor => `<li>“${esc(anchor.quote)}”</li>`).join('')}</ul>` : ''}
        </div>
      </details>`).join('')}
    </div>
  </details>`;
}

export function draftVersions(ws, job, esc, readOnly = false) {
  const history = ws.draftHistory[job.id] || [];
  if (!history.length) return '';
  return `<details class="fm-disclosure fm-draft-history"${readOnly ? ' open' : ''}>
    <summary>
      <span>稿件历史（${history.length}）</span>
      <span class="fm-disclosure-meta">查看生成与人工修订版本</span>
    </summary>
    <div class="fm-disclosure-body fm-history-stack">
      ${history.map(item => `<section class="fm-draft-history-item">
        ${readOnly ? `
          <strong>${renderTimeTag(item.created, esc)} · v${item.version}${item.needs_review ? ' · 需复核' : ''}</strong>
          <p>${esc(item.text)}</p>
          ${item.jdAnchor ? `<blockquote class="cited-quote">“${esc(item.jdAnchor.excerpt)}”</blockquote>` : ''}
          ${item.cited?.length ? `<ul class="fm-quote-list">${item.cited.map(f => `<li>v${f.version} · ${esc(f.text)}</li>`).join('')}</ul>` : ''}
        ` : `
          <button type="button" class="btn subtle btn-sm" data-act="chat:previous:${job.id}:${item.id}">
            ${renderTimeTag(item.created, esc)} · v${item.version}${item.needs_review ? ' · 需复核' : ''}
          </button>
        `}
        ${(item.previous_versions || []).map(version => `<details class="fm-history-item">
          <summary>历史快照 v${version.version}${version.needs_review ? ' · 需复核' : ''}</summary>
          <div class="fm-history-body">
            <p>${esc(version.text)}</p>
            ${version.provenance?.anchor?.raw ? `<blockquote class="cited-quote">“${esc(version.provenance.anchor.raw)}”</blockquote>` : ''}
            ${version.cited?.length ? `<ul class="fm-quote-list">${version.cited.map(f => `<li>v${f.version} · ${esc(f.text)}</li>`).join('')}</ul>` : ''}
          </div>
        </details>`).join('')}
      </section>`).join('')}
    </div>
  </details>`;
}
