import {isActiveTask, taskLabels, draftTaskLabels} from './api.mjs';

const fields = {duties:'职责', compensation:'薪资', schedule:'工作条件', requirements:'任职条件'};
const facts = {stated:'原文已披露', inferred:'推断', unknown:'未知', ambiguous:'有歧义'};
const rules = {
  responsibility:'明确职责', deliverable:'明确交付物', negotiable:'薪资面议',
  stated_pay:'金额已披露', monthly_pay:'月薪明确', schedule:'工作时间明确',
  travel_required:'要求出差', travel_not_required:'无需出差', mandatory:'必需条件',
  preferred:'优先条件', not_required:'明确不限', conflict:'条件有矛盾', unknown:'有待核实',
};

const unknownDimensionHints = {
  duties: '职责信息待确认。',
  compensation: '薪资信息待确认。',
  schedule: '工作条件待确认。',
  requirements: '任职条件待确认。',
};

/**
 * Build a unified 3-column decision brief for a backend evaluation result
 * using only verified extraction, rules, and projection fields.
 */
export function buildProductBrief(evaluation,{includePlaceholders=true}={}) {
  if (!evaluation) return null;
  const proj = evaluation.projection || {};
  const evidenceById = new Map((evaluation.evidence || []).map(item => [item.id, item]));
  const strengths = [];
  if (proj.matches?.length) strengths.push('已匹配个人条件：' + proj.matches.join('、'));
  for (const field of evaluation.fields || []) {
    if (field.state !== 'stated') continue;
    const anchor = evidenceById.get(field.evidence_id);
    const label = fields[field.field] || field.field;
    const meaning = rules[field.meaning] || '';
    if (anchor?.quote) {
      const snippet = anchor.quote.length > 48 ? anchor.quote.slice(0, 48) + '…' : anchor.quote;
      strengths.push(`${label}（${meaning}）：${snippet}`);
    }
  }
  if (includePlaceholders&&!strengths.length) {
    strengths.push('暂无可展示的匹配依据，可查看岗位原文。');
  }

  const gaps = [];
  if (evaluation.review_flags?.includes('prompt_injection_quarantined')) {
    gaps.push('已隔离文本中的疑似指令注入片段，仅基于其余安全内容保守评估。');
  }
  if (proj.gaps?.length) gaps.push('已知条件差距：' + proj.gaps.join('、'));
  for (const reason of proj.reasons || []) {
    if (!gaps.includes(reason)) gaps.push(reason);
  }
  for (const rule of evaluation.rules || []) {
    if (rule.rule === 'conflict') gaps.push(`${rule.name}存在矛盾表述，需核实口径。`);
  }
  for (const field of evaluation.fields || []) {
    if (field.state === 'ambiguous') {
      const anchor = evidenceById.get(field.evidence_id);
      gaps.push(`${fields[field.field]}表述存在歧义${anchor?.quote ? '：「' + anchor.quote.slice(0, 36) + (anchor.quote.length > 36 ? '…」' : '」') : ''}`);
    }
  }
  if (includePlaceholders&&!gaps.length) {
    gaps.push('暂无可展示的差距或风险信息。');
  }

  const unclear = [];
  if (proj.unknown?.length) {
    unclear.push('待核实个人匹配项：' + proj.unknown.join('、'));
  }
  for (const key of evaluation.unknown || []) {
    if (unknownDimensionHints[key]) unclear.push(unknownDimensionHints[key]);
  }
  if (includePlaceholders&&!unclear.length) {
    unclear.push('本次结果未列出待确认项，可结合原文核对。');
  }

  return {
    strengths: [...new Set(strengths)].slice(0, 5),
    gaps: [...new Set(gaps)].slice(0, 5),
    unclear: [...new Set(unclear)].slice(0, 5),
  };
}

export function evidenceEntries(evaluation,description='') {
  const codePoints=[...description];
  const entries=new Map();
  for(const anchor of evaluation.evidence||[]) {
    const bounded=Number.isInteger(anchor.start)&&Number.isInteger(anchor.end)
      &&anchor.start>=0&&anchor.end>anchor.start&&anchor.end<=codePoints.length;
    const key=Number.isInteger(anchor.start)&&Number.isInteger(anchor.end)
      ?JSON.stringify([anchor.start,anchor.end,anchor.quote]):anchor.id;
    let entry=entries.get(key);
    if(!entry) {
      entry={anchor,ids:[],locatable:!evaluation.historical&&bounded
        &&codePoints.slice(anchor.start,anchor.end).join('')===anchor.quote};
      entries.set(key,entry);
    }
    entry.ids.push(anchor.id);
  }
  return [...entries.values()].map(entry=>({...entry,
    fields:(evaluation.fields||[]).filter(field=>entry.ids.includes(field.evidence_id)),
    rules:(evaluation.rules||[]).filter(rule=>rule.evidence_ids?.some(id=>entry.ids.includes(id))),
  }));
}

export function evidenceList(entries,e,visible=entries) {
  const repeated=new Map();
  for(const {anchor} of entries) {
    const occurrences=repeated.get(anchor.quote)||[];
    occurrences.push(anchor);
    repeated.set(anchor.quote,occurrences);
  }
  for(const occurrences of repeated.values()) occurrences.sort((a,b)=>(a.start??0)-(b.start??0));
  return `<div class="insight-evidence">${visible.map(({anchor,fields:refs,rules:linked,locatable}) => {
          const labels=[...new Set(refs.map(f=>fields[f.field]||f.field))];
          const conditions=[...new Set(refs.map(f=>[facts[f.state],rules[f.meaning]].filter(Boolean).join(' · ')))];
          const occurrences=repeated.get(anchor.quote);
          return `<article class="evidence-card">
            <div class="evidence-card-head">
              <div><strong>${e(anchor.label||labels.join(' / ')||'原文引用')}</strong>
              ${conditions.length?`<span>${e(conditions.join(' / '))}</span>`:''}
              ${occurrences.length>1?`<span>原文第 ${occurrences.indexOf(anchor)+1} 处</span>`:''}
              ${linked.length?`<small>规则 · ${e(linked.map(rule=>rule.name).join('、'))}</small>`:''}</div>
              ${locatable?`<button type="button" class="btn subtle evidence-locate" aria-pressed="false" data-evidence-start="${anchor.start}" data-act="locate-evidence:${anchor.start}:${anchor.end}">定位原文</button>`:''}
            </div>
            <blockquote>${e(anchor.quote)}</blockquote>
          </article>`;
        }).join('')}</div>`;
}

export function insight(evaluation, escape, description='', featuredCount=0) {
  if (!evaluation) return '';
  const e = escape, r = evaluation;
  const offsets = (r.evidence || []).map(item => `${e(item.id)}: ${item.start}–${item.end}`).join(' · ');
  const entries=evidenceEntries(r,description);
  const featured=entries.slice(0,featuredCount);
  const remaining=entries.slice(featuredCount);
  const unknownFields=(r.fields||[]).filter(f=>f.state==='unknown');
  return `${featured.length?`<section class="featured-evidence"><h4>原文证据</h4>${evidenceList(entries,e,featured)}</section>`:''}<details class="product-insight">
    <summary>${r.historical?'历史结果与依据':remaining.length?(featured.length?'全部证据与规则':'原文证据与规则')+' · '+entries.length+' 条':'规则与运行记录'}</summary>
    <div class="insight-body">
      ${remaining.length?evidenceList(entries,e,remaining):!entries.length?'<p class="hint">当前文本未命中可验证的结构化条款。</p>':''}
        ${unknownFields.length ? `<p class="hint">待确认维度：${unknownFields.map(f => e(fields[f.field])).join('、')}。</p>` : ''}
      <details class="advanced insight-tech">
        <summary>规则与运行记录</summary>
        <dl class="tech-dl">
          <div><dt>测试策略区间</dt><dd>${r.lower}–${r.upper} 分 · 中点 ${r.s_ref} · 证据覆盖率 ${Math.round(r.coverage*100)}%</dd></div>
          ${r.rules.map(rule=>`<div><dt>${e(rule.name)}</dt><dd>${e(rules[rule.rule]||rule.rule)} · ${rule.lower}–${rule.upper} / ${rule.weight}</dd></div>`).join('')}
          <div><dt>策略与引擎</dt><dd>${e(r.policy)} · Prompt ${e(r.prompt)} · 引擎 ${e(r.engine)}</dd></div>
          <div><dt>运行记录</dt><dd>${e(new Date(r.task_created).toLocaleString('zh-CN'))} · 耗时 ${new Date(r.task_updated) - new Date(r.task_created)} ms</dd></div>
          ${r.model_receipt?`<div><dt>模型用量</dt><dd>${e(r.model_receipt.metadata.actual_model||'') || '待核对'} ·
            ${r.model_receipt.metadata.usage?.input_tokens??'待核对'} 输入 / ${r.model_receipt.metadata.usage?.output_tokens??'待核对'} 输出 Token ·
            估计 ¥${r.model_receipt.estimated_yuan??'待核账'}</dd></div>`:`<div><dt>模拟用量</dt><dd>模拟 ${r.cost.mock_units} 单元 · 无真实供应商计费</dd></div>`}
          ${offsets ? `<div><dt>原文字符位置</dt><dd>${offsets}</dd></div>` : ''}
        </dl>
      </details>
    </div>
  </details>`;
}

const TASK_ERROR_MESSAGES = {
  provider_timeout: '模型请求超时，状态待确认，系统已保留额度记录且不会自动重试。',
  provider_network: '模型网络连接中断，状态待确认，系统已保留额度记录且不会自动重试。',
  provider_connect_failed: '未能连接到模型服务，本次未发送且未扣费，请稍后重试。',
  provider_tls_error: '模型服务 TLS 安全校验未通过，本次未发送且未扣费。',
  provider_endpoint_rejected: '模型接口地址未通过安全白名单校验，请求已拦截。',
  provider_redirect_blocked: '模型接口发生非预期重定向，请求已拦截。',
  provider_rate_limit: '模型服务触发限流，已进入短暂冷却，请稍后再试。',
  provider_auth: '模型凭证校验未通过，实时模式已暂停，请由管理员检查配置。',
  provider_model_mismatch: '模型返回标识不在核准列表内，实时模式已暂停。',
  provider_secret_echo: '检测到模型返回存在异常敏感回显，实时模式已暂停。',
  provider_http_5xx: '模型服务暂时不可用，请稍后重试。',
  quote_or_model_mismatch: '模型用量或返回标识超出核准范围，实时模式已暂停并等待核账。',
  model_cooldown: '实时模型短暂冷却中，请稍后再试。',
  model_circuit_open: '实时模型已暂停，等待核对费用账本。',
  prompt_injection_unisolable: '岗位文本存在无法可靠隔离的疑似指令注入，已安全拒绝分析，未发起外部调用。',
  control_instruction: '岗位文本触发指令注入防护，已安全拦截，未纳入评估结果。',
  draft_malicious_fact: '所选经历包含疑似控制指令，已安全拦截，未生成沟通文案。',
  draft_unisolable_injection: '岗位文本存在无法可靠隔离的指令注入，已安全拒绝生成沟通文案。',
};

export function productTask(task, escape, button, postingTitle = '', history = false) {
  const e = escape;
  const entries = task.ledger.entries;
  const amount = entries.settle ?? entries.unknown ?? (entries.release ? 0 : entries.reserve ?? 0);
  const labels = task.kind === 'draft' ? draftTaskLabels : taskLabels;
  const statusLabel = labels[task.status] || task.status;
  const badgeKind = task.status === 'done' ? 'go' : task.status === 'failed' || task.status === 'unknown' ? 'skip' : task.status === 'cancelled' ? 'hold' : 'check';
  const title = task.kind === 'draft' ? '沟通文案生成' : '单岗分析';
  const errorMessage = task.error ? (TASK_ERROR_MESSAGES[task.error] || (task.status === 'unknown' ? '任务状态待确认，系统已保留额度记录。' : '本次生成未完成，请检查输入后重试。')) : '';
  return `<article class="task product-task" data-task="${e(task.id)}" data-status="${e(task.status)}">
    <div class="section-head">
      <h3>${title}${postingTitle ? ' · ' + e(postingTitle) : ''}</h3>
      <span class="badge ${badgeKind}">${e(statusLabel)}</span>
    </div>
    <p class="hint">${task.provider==='live'?'实时 AI':task.provider==='simulated_transport'?'确定性模拟传输':'本地模拟 · ¥0'}</p>
    ${errorMessage ? `<p class="warning">${e(errorMessage)}</p>` : ''}
    <div class="actions">${isActiveTask(task) ? button('取消任务', 'mock-cancel:' + task.id, 'secondary') :
      task.status === 'done' && task.kind === 'evaluation'
        ? button('查看结果','mock-result:'+task.posting,history?'secondary':'primary',`data-result-id="${e(task.result||'')}"`) : ''}</div>
    <details class="advanced task-tech">
      <summary>运行详情</summary>
      <p class="hint">状态流转：${task.events.map(item => e(labels[item.status] || item.status)).join(' → ')}</p>
      <p class="hint">耗时 ${task.duration_ms} ms · ${task.ledger.unit==='cny_micro'
        ?(task.ledger.estimated_yuan==null?'账本占用 ¥'+amount/1e6:'估计 ¥'+task.ledger.estimated_yuan+' · 待供应商账单核对')
        :'模拟 '+amount+' 单元 · 无真实供应商计费'}</p>
    </details>
  </article>`;
}
