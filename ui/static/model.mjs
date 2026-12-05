export const cats={all:'全部岗位',go:'值得沟通',check:'先问清楚',hold:'暂缓',skip:'不考虑',pending:'待分析',archive:'历史结果'};
export const states={new:'未处理',reviewed:'已看',contact:'待沟通',contacted:'已沟通',skipped:'已略过',deferred:'我先放着'};
export const sources={boss:'BOSS 直聘',zl:'智联招聘',manual:'手动添加',file:'文件导入'};
export const cities=['广州','深圳','佛山','东莞','苏州','杭州','上海','成都'];
const roles=['供应链计划专员','工业工程师（IE）','生产计划工程师','制造数字化顾问','精益改善工程师','交付计划主管','产能分析工程师','智能制造项目专员','物料计划工程师','运营分析专员','流程改善专员','仓配计划工程师'];
const company=['栖云精工','原屿电子','见山制造','和栈科技','松野工业','杉桥电气','山禾自动化','谷行机械','青屿科技','澄木光电','云渡仪器','川隅智造','汀湾设备','青序科技','北汀智造','云栈精密','远汀电子','砚溪工业','山迟精工'];
const teams=['计划与交付','运营改善','制造系统','工程支持','质量协同'];
const texts=[['负责滚动生产计划与交付分析，跟进排产变更、物料齐套和产能预警。','团队使用表格跟踪周计划与达成率，并与生产、采购定期复盘。','岗位说明没有披露薪资构成和忙季加班安排。'],['跟踪现场作业节拍，参与工序观察和产能测算，推动改善事项闭环。','需要能清楚记录工序数据，和生产、质量团队一起验证改善效果。','尚不清楚是否长期驻场、是否需要承担人员管理。'],['参与需求梳理、数据整理和流程优化；协助业务团队推进变更。','要求能从业务数据中发现问题，定期输出可执行建议。','岗位说明未标注出差比例和项目奖金条件。']];
const pattern=['go','check','go','hold','skip','pending','go','check','archive','pending','go','check'];
export function seed(){return Array.from({length:1200},(_,i)=>{let city=cities[(i*5+Math.floor(i/12))%8],title=roles[i%12],co=company[(i*7+Math.floor(i/23))%19]+'·'+teams[Math.floor(i/19)%5],min=12+(i*11)%14,max=min+4+i%6,cat=pattern[(i+Math.floor(i/13))%12],s=85-(i*7%23), day=String(28-i%21).padStart(2,'0');return {id:'demo-'+(i+1),title,company:co,city,salary:`${min}–${max}K/月`,min,max,source:i%4===1?'zl':'boss',date:`2026-11-${day}`,batch:`2026-11-${day}`,cat,short:cat==='go'?['先交流排产与交付职责','先确认改善范围与汇报对象','先问项目职责和团队'][i%3]:cat==='check'?['问清薪资构成与加班','问清驻场与管理职责','问清出差频率与奖金'][i%3]:cat==='hold'?'等岗位条件更明确':cat==='skip'?'不符合演示求职条件':cat==='archive'?'旧结果没有行动建议':'等待分析',state:i%19===1?'reviewed':'new',star:i%23===1,recovered:i%29===13,excluded:false,fit:cat==='go'?(i%3===0?'A':'B'):cat==='check'?'U':cat==='hold'?'C':cat==='skip'?'D':'',score:cat==='pending'?null:s,lo:s-7-i%5,hi:Math.min(100,s+3+i%9),jd:texts[i%3].join('\n'),key:cat==='go'?'工作内容与你的方向接近，可先确认团队和工作方式。':cat==='check'?'岗位有潜力，但关键条件没写清楚。':cat==='hold'?'先把时间留给条件更明确的岗位。':cat==='skip'?'目前不符合演示求职条件。':cat==='archive'?'有旧评分，但没有可以直接采用的行动建议。':'还没有分析过这个岗位。', demo:true};});}

export const MAX_JD = 200_000;
export const PERSONAL_FIELDS = Object.freeze(['state', 'star', 'excluded']);

const aliases = {
  title: ['title', 'position', '岗位名称', '职位名称', '岗位', '职位'],
  company: ['company', '公司', '企业', '雇主'],
  city: ['city', '城市', '地点', '工作地点', '所在城市'],
  salary: ['salary', '薪资', '薪酬', '工资', '薪资范围'],
  jd: ['jd', 'jd_text', '岗位说明', '职位描述', '职责', '岗位职责', '工作内容', '职位详情'],
  url: ['url', '来源网址', '网址'],
  platform: ['platform', 'source', '来源', '招聘平台', '平台'],
};

const sourceCode = value => {
  const text = String(value ?? '').trim().toLowerCase();
  if (/^(boss|boss\s*直聘)$/.test(text)) return 'boss';
  if (/^(zl|zhaopin|智联|智联招聘)$/.test(text)) return 'zl';
  if (/^(liepin|猎聘)$/.test(text)) return 'liepin';
  if (/^(manual|手动|手动添加)$/.test(text)) return 'manual';
  return '';
};

function mapRow(input) {
  const keys = new Map(Object.entries(input ?? {}).map(([key, value]) => [key.replace(/^﻿/, '').trim().toLowerCase(), value]));
  return Object.fromEntries(Object.entries(aliases).map(([field, options]) => {
    const value = options.map(option => keys.get(option)).find(v => v != null) ?? '';
    return [field, field === 'platform' ? sourceCode(value) : String(value)];
  }));
}

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (char === ',' || char === '\n')) {
      row.push(field);
      field = '';
      if (char === '\n') { rows.push(row); row = []; }
    } else if (char !== '\r' || quoted) field += char;
  }
  if (quoted) throw Error('CSV 中有未闭合的引号。');
  if (row.length || field) { row.push(field); rows.push(row); }
  const headers = rows.shift()?.map(key => key.replace(/^﻿/, '').trim().toLowerCase()) ?? [];
  if (new Set(headers).size !== headers.length) throw Error('CSV 表头不能重复。');
  if (!Object.values(aliases).slice(0, 5).flat().some(key => headers.includes(key))) {
    throw Error('未识别到岗位列。可使用岗位名称、公司、岗位说明等表头。');
  }
  if (rows.some(row => row.length > headers.length)) throw Error('CSV 的资料列超过了表头。');
  return rows.filter(values => values.some(Boolean)).map(values =>
    mapRow(Object.fromEntries(headers.map((key, index) => [key, values[index] || '']))));
}

function parseBlock(block) {
  const row = { title: '', company: '', city: '', salary: '', jd: '', platform: '', url: '' };
  const description = [];
  for (const piece of block.matchAll(/([^\r\n]*)(\r\n|\n|\r|$)/g)) {
    const line=piece[1];
    const match = line.match(/^\s*([^:：]+)[：:]\s*(.*)$/);
    const key = match && Object.keys(aliases).find(k => aliases[k].includes(match[1].trim().toLowerCase()));
    if (key === 'jd') {
      const remainder = block.slice(piece.index + piece[0].length);
      row.jd = match[2] ? match[2] + piece[2] + remainder : remainder;
      return row;
    }
    if (key) row[key] = key === 'platform' ? sourceCode(match[2]) : match[2];
    else description.push(piece[0]);
  }
  row.jd = description.join('');
  return row;
}

export function parseRows(text, format = 'paste') {
  if (format === 'json') {
    const content = JSON.parse(text.replace(/^﻿/, ''));
    const rows = Array.isArray(content) ? content : Array.isArray(content?.jobs) ? content.jobs : [content];
    if (!Array.isArray(rows)) throw Error('请选择包含岗位列表的 JSON 文件。');
    return rows.map(mapRow);
  }
  if (format === 'csv') return parseCSV(text);
  return text.split(/^[ \t]*---[ \t]*(?:\r?\n|$)/m).filter(block => block.trim()).map(parseBlock);
}

export function normalizeText(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

// Layout-independent JD fingerprint: whitespace, bullets and punctuation removed.
export function jdFingerprint(value) {
  return normalizeText(value).replace(/[\s　•·\-–—~～|/\\，。；：、,.;:!?！？"'“”‘’()（）【】\[\]]+/g, '');
}

function bigrams(value) {
  const text = jdFingerprint(value);
  if (text.length < 2) return new Set(text ? [text] : []);
  const set = new Set();
  for (let i = 0; i < text.length - 1; i++) set.add(text.slice(i, i + 2));
  return set;
}

// Dice coefficient over character bigrams: 1 means the same wording, 0 means no overlap.
export function jdSimilarity(a, b) {
  const left = bigrams(a), right = bigrams(b);
  if (!left.size || !right.size) return left.size === right.size ? 1 : 0;
  let hit = 0;
  for (const token of left) if (right.has(token)) hit++;
  return (2 * hit) / (left.size + right.size);
}

export const identity = row => [row.title, row.company, row.city]
  .map(text => normalizeText(text).replace(/\s+/g, ''))
  .join('|');

function cleanRow(raw, warnings) {
  const row = Object.fromEntries(Object.entries({
    ...raw,
    platform: sourceCode(raw.platform),
    jd: String(raw.jd ?? '').replace(/\r\n?/g, '\n'),
  }).map(([key, value]) => [key, String(value ?? '').trim().slice(0, key === 'jd' ? MAX_JD : 200)]));
  if (String(raw.jd ?? '').length > MAX_JD) warnings.push('岗位说明超过 ' + MAX_JD + ' 字，超出部分留在原文件，未进入本次预览。');
  if (row.jd) row.fingerprint = jdFingerprint(row.jd);
  return row;
}

/**
 * Compare imported rows with existing jobs without merging different postings.
 * - dup: same platform, same title/company/city and effectively the same JD.
 * - cross: same title/company/city, similar JD, but different platform.
 * - variant: same title/company/city but a different JD or wording; imported as a separate version.
 */
export function validate(rows, existing) {
  const priorRows = existing.map(row => ({
    ...row,
    fingerprint: row.fingerprint || jdFingerprint(row.jd),
    platform: row.platform || row.source || '',
  }));
  const byKey = new Map();
  for (const row of priorRows) {
    const key = identity(row);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(row);
  }
  return rows.map(raw => {
    const warnings = [];
    const row = cleanRow(raw, warnings);
    const missing = ['title', 'company', 'jd'].filter(key => !row[key]);
    if (missing.length) return { row, status: 'missing', missing, warnings };
    const key = identity(row);
    const candidates = byKey.get(key) || [];
    if (!candidates.length) {
      byKey.set(key, [row]);
      return { row, status: 'ok', missing, warnings };
    }
    let best = null, bestSimilarity = -1;
    for (const prior of candidates) {
      const similarity = jdSimilarity(row.jd, prior.jd);
      if (similarity > bestSimilarity) { best = prior; bestSimilarity = similarity; }
    }
    const bothPlatforms = Boolean(row.platform && best.platform);
    const differentPlatform = bothPlatforms && row.platform !== best.platform;
    if (bestSimilarity >= 0.92) {
      // An exact JD is a duplicate even when one side has no platform; different platforms make it a cross-posting.
      return { row, status: differentPlatform ? 'cross' : 'dup', missing, warnings, similarity: Number(bestSimilarity.toFixed(3)) };
    }
    if (bestSimilarity >= 0.55 && differentPlatform) {
      return { row, status: 'cross', missing, warnings, similarity: Number(bestSimilarity.toFixed(3)) };
    }
    // Same role name but a different version or wording: keep it as a separate posting.
    candidates.push(row);
    byKey.set(key, candidates);
    return { row, status: 'variant', missing, warnings, similarity: Number(bestSimilarity.toFixed(3)) };
  });
}

export {parseSalary} from './salary.mjs';
