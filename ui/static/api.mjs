/** Same-origin transport and the versioned local Mock workspace. */
const activeStates = new Set(['queued', 'running', 'saved']);
export const isActiveTask = task => activeStates.has(task.status);
export const taskLabels = {
  queued: '等待分析',
  running: '分析中',
  saved: '校验结果中',
  done: '已完成',
  failed: '分析失败',
  cancelled: '已取消',
  unknown: '状态待确认',
};
export const draftTaskLabels = {
  queued: '等待生成',
  running: '生成中',
  saved: '校验中',
  done: '已生成',
  failed: '生成失败',
  cancelled: '已取消',
  unknown: '状态待确认',
};

export class ProductAPI {
  constructor(view) {
    this.view = view || 'personal';
    this.requests = new Map();
    this.controller = new AbortController();
    this.workspace = '';
  }

  close() {
    this.controller.abort();
  }

  async request(path, method = 'GET', body) {
    const reset = path === '/tutorial/reset';
    if (reset && this.view !== 'tutorial') throw new Error('只能从教程开启新一轮。');
    const response = await fetch('/api/v1' + path + (reset ? '' : '?view=' + encodeURIComponent(this.view)), {
      method, credentials:'same-origin', cache:'no-store',
      signal:this.controller.signal,
      headers:{'X-JobPilot-Client':'stage05a',
        ...(this.workspace ? {'X-JobPilot-Workspace':this.workspace} : {}),
        ...(body===undefined ? {} : {'Content-Type':'application/json'})},
      body:body===undefined ? undefined : JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error?.message || '本地服务未能完成请求。');
      error.code = result.error?.code;
      error.status = response.status;
      throw error;
    }
    this.controller.signal.throwIfAborted();
    if (path === '/bootstrap') {
      if (result.view !== this.view) throw new Error('工作区响应不匹配。');
      if (this.view === 'tutorial' && this.workspace && result.workspace_id !== this.workspace) {
        const error = new Error('教程已开启新一轮，请刷新后继续。');
        error.code = 'stale_tutorial';
        error.status = 409;
        throw error;
      }
      this.workspace = result.workspace_id;
    }
    return result;
  }

  async submit(path, payload, run) {
    const signature = (run ? run + ':' : '') + path + JSON.stringify(payload);
    const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature));
    const key = 'jobpilot.05a.inflight.'+this.view+'.'+this.workspace+'.'+Array.from(new Uint8Array(hash), byte=>byte.toString(16).padStart(2,'0')).join('');
    let persisted;
    try {persisted=sessionStorage.getItem(key);} catch {}
    let id = this.requests.get(key) || persisted;
    if (!id) {
      id = crypto.randomUUID();
      this.requests.set(key,id);
      try {sessionStorage.setItem(key,id);} catch {}
    }
    const forget=()=>{
      this.requests.delete(key);
      try {sessionStorage.removeItem(key);} catch {}
    };
    try {
      const result = await this.request(path,'POST',{...payload,idempotency_key:id});
      forget();
      return result;
    } catch (error) {
      if (error.status && error.status < 500) forget();
      throw error;
    }
  }
}

export function boardRow(row,batch='') {
  const result = row.evaluation;
  const active = result && !result.historical;
  const action = active ? result.projection.action : '';
  const fit = {match:'A', partial:'B', gap:'D', U:'U'};
  const category = {advance:'go', explore:'check', hold:'hold', skip:'skip'};
  const titles = {advance:'建议开始沟通', explore:'建议先问清条件', hold:'信息待确认', skip:'有已知门槛'};
  return {
    ...row, result, kind:'product', source:row.platform, date:row.created.slice(0,10), batch, importBatch:batch,
    cat:active ? category[action] : result ? 'archive' : 'pending',
    fit:active ? fit[result.projection.fit] : '', score:active ? result.s_ref : null,
    lo:active ? result.lower : null, hi:active ? result.upper : null,
    min:row.pay.monthly_lower_yuan==null ? null : row.pay.monthly_lower_yuan/1000,
    max:row.pay.monthly_upper_yuan==null ? null : row.pay.monthly_upper_yuan/1000,
    payInference:active ? result.pay_interpretation?.monthly_inference : row.pay.monthly_inference,
    payNote:active && result.pay_interpretation?.note ? result.pay_interpretation.note : row.pay.note,
    salaryMonths:active ? result.pay_interpretation?.salary_months ?? row.pay.salary_months : row.pay.salary_months,
    evaluation:active ? '测试策略结果' : result ? '历史测试结果' : '',
    short:active ? titles[action] : result ? '资料已更新，建议重新分析' : '等待分析',
    key:active ? result.projection.reasons.join('；')
      : result ? '该结果已归档，可查看历史评价并重新分析。' : '尚未运行分析，可先阅读原文或发起单岗分析。',
  };
}
