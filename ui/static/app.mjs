import {paperDialog} from './tutorial-paper.mjs';
import {SpotlightEngine} from './director-spotlight.mjs';
import {resolveWorkspace, workspaceURL, workspaceEpochKey} from './workspace-view.mjs';
import {GUIDE_SAMPLE, GUIDE_PROFILE, makeGuide, sampleFor, guideSample, guideStep, guideAnalysis, verifiedGuideDraft, isGuideJob, hasGuideProfile, isExampleProfile} from './guide-flow.mjs';
import {showGuideSpotlight, clearGuideSpotlight, revealGuideTarget} from './guide-placement.mjs';
import {dossierEvidenceArt} from './dossier-art.mjs';
import {cats,states,parseRows,PERSONAL_FIELDS} from './model.mjs';
import {ProductAPI,boardRow,isActiveTask,draftTaskLabels} from './api.mjs';
import {insight,productTask,buildProductBrief,evidenceEntries,evidenceList} from './product-view.mjs';
import {icon} from './icons.mjs';
import {workspaceNames, privateModes, sourceNames, dataset, isExampleId, originLabel, analysisBrief, exampleProfile, installLocalCatalog, localCatalogReady} from './cases.mjs';
import {localCatalogAvailable} from './catalog-config.mjs';
import {experiences,caseStartingRows,fixture,demoVerdict,evaluationContext,sameEvaluationContext,presetCaseEvidence,composeDraft,repairDemoCompany,favoriteDetails,favoritePairs} from './experience.mjs';
import {addRule,matchedRule,scopeNames} from './exclusion.mjs';

const availableModes={...workspaceNames,...(localCatalogAvailable?privateModes:{})};
const qaDatasetModes=Object.fromEntries(Object.entries(availableModes).filter(([id])=>id!=='personal'));
async function loadReference() {
  if(!localCatalogReady()) {
    const {default:reference}=await import('./private-catalog.mjs');
    installLocalCatalog(reference);
  }
}
const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)];
const esc=(s='')=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const factId=text=>{let h=2166136261;for(const ch of String(text??'')){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return 'f'+(h>>>0).toString(36)};
const factText=id=>store.profile.facts.find(text=>factId(text)===id)||'';

const urlParams=new URLSearchParams(location.search);
let qaEnabled=false;
try {
  if(urlParams.get('qa')==='1') sessionStorage.setItem('jobpilot.05a.qa','1');
  qaEnabled=urlParams.get('qa')==='1'||sessionStorage.getItem('jobpilot.05a.qa')==='1'||location.hash==='#qa';
} catch {
  qaEnabled=urlParams.get('qa')==='1'||location.hash==='#qa';
}

const qaModeKey='jobpilot.05a.qaMode';
function currentWorkspaceEpoch() {
  try { return sessionStorage.getItem(workspaceEpochKey); } catch { return null; }
}
function requestedWorkspace() {
  return resolveWorkspace(new URL(location.href),history.state,currentWorkspaceEpoch(),workspaceViews);
}
const workspaceViews={...experiences,tutorial:{name:'新人教程',person:'合成示例',profile:GUIDE_PROFILE}};
const archivePage=location.pathname==='/qa-archive.html';
const activeExperience=archivePage?'':requestedWorkspace();
const workspaceEpoch=activeExperience?(currentWorkspaceEpoch()||crypto.randomUUID()):null;
if(workspaceEpoch) {
  try { sessionStorage.setItem(workspaceEpochKey,workspaceEpoch); } catch {}
}
if(!activeExperience&&urlParams.has('workspace')) {
  history.replaceState(null,'',workspaceURL(location.href,'','home'));
}
const currentExperience=workspaceViews[activeExperience];

let initialQaMode='';
if(!activeExperience&&qaEnabled) {
  try {
    const savedQa=sessionStorage.getItem(qaModeKey)||'';
    if(Object.hasOwn(qaDatasetModes,savedQa)) initialQaMode=savedQa;
  } catch {}
}

function scopeKey(mode=initialQaMode) {
  if(activeExperience) return 'jobpilot.phase-b.workspace.'+activeExperience;
  if(mode&&Object.hasOwn(qaDatasetModes,mode)) return 'jobpilot.05a.qa.'+mode;
  return 'jobpilot.05a.personal';
}
let storageKey=scopeKey(initialQaMode);
const api=new ProductAPI(activeExperience||'personal');
let boot=null, productRows=[], productTasks=[], productBatches={}, productPreview=null;
let productDraft=null, productHistory=new Map(), sending=false;
let leavingWorkspace=false, favoriteMode='', showExclusions=false;
let paper;
let evidenceSpotlight;

const defaults={direction:'',city:'',salary:'',years:'',skills:'',dealbreakers:'',education:'',career:'',projects:'',facts:[],model:'balanced',budget:20,policy:'general'};
const filterDefaults={cat:'all',minPay:'',maxPay:'',datasetOrigin:'',family:'',q:'',city:'',source:'',fit:'',state:'',period:'',from:'',to:'',batch:'',scope:'',saved:false,recovered:false,excluded:false,order:'priority',size:'25',density:'comfortable'};
function freshStore(mode='personal') {
  return {catalogVersion:2,profile:{...defaults},imports:[],patches:{},tasks:[],drafts:{},chatFacts:{},draftEvidence:{},receipts:[],prefs:{},mode,exclusions:[],views:{},columns:['salary','fit','action','progress'],professional:false,lastRoute:'',lastJob:'',boardPage:1,profileDraft:{},importDraft:'',importSource:'manual',latestImport:'',chatId:''};
}
let store=freshStore(initialQaMode||'personal');
try {
  const saved=JSON.parse(localStorage.getItem(storageKey));
  const raw=saved;
  if(raw) store={...store,...raw,profile:{...defaults,...raw.profile}};
} catch {}
if(!activeExperience&&!initialQaMode) store.mode='personal';
if(initialQaMode) store.mode=initialQaMode;

if(Object.hasOwn(privateModes,store.mode)) {
  try {
    if(!localCatalogAvailable) throw Error('本机参考库当前不可用');
    await loadReference();
  } catch {
    store.mode='showcase';
  }
}

const spaceStates={...store.spaceStates};
const initialSpace=spaceStates[store.mode]||{};
const initialBoard=initialSpace.board||{};
let base=(!activeExperience&&qaEnabled&&Object.hasOwn(qaDatasetModes,store.mode))?dataset(store.mode):[];
let guideBoardRestore;
let route='', detailId='', peek=initialBoard.peek||'', filter={...filterDefaults,...initialBoard.filter};
let pg=initialBoard.page||1,select=new Set(initialBoard.selected||[]),more=Boolean(initialBoard.more),peekExpanded=Boolean(initialBoard.expanded);
let boardY=initialBoard.scroll||0,boardScrollMemory=initialBoard.panel;
let lastRows=[],lastCurrent=[],detailReturn='workbench',analysisSelect=new Set(initialSpace.analysis?.selected||[]),aq=initialSpace.analysis?.query||'';
let detailResultId='',focusedHistory='';
let analysisPg=initialSpace.analysis?.page||1,analysisScope=initialSpace.analysis?.scope||'manual',analysisIssue=false,estimate='';
let importMode=store.routeMemory?.discover?.mode||'paste',importTab=store.routeMemory?.discover?.tab||'manual',importText=store.importDraft||'';
let importReview=[],importError='',fileText='',fileFormat='',fileName='',resumeFile='',resumeLabel='';
let chatId=initialSpace.chatId||'',chatInput=store.drafts[chatId]||'',chatRefs=[],noticeTimer;
let viewStarted=false,undoRecord=null,confirmation=null,confirmObserver=null;
let chatDirect=Boolean(initialSpace.chatDirect), handWriting=false;
let profileEdit=null, profileFeedback='', profileError='', profileSaving=false, profileChecking=false, profileReview=null;
let guideDraftError='';
let guideDraftReadFailure;

matchMedia('(max-width:700px)').addEventListener('change',()=>{
  if($('#content')) syncShell();
});
const activeScopeMode=()=>{
  if(activeExperience) return 'experience';
  if(qaEnabled&&Object.hasOwn(qaDatasetModes,store.mode)) return 'qa';
  return 'personal';
};

const currentContext=()=>evaluationContext(activeExperience,store.profile);
const all=()=>{
  const scope=activeScopeMode();
  if(scope==='qa') {
    return [...base,...store.imports].map(row=>{
      const job={...row,...store.patches[row.id]};
      const rule=matchedRule(job,store.exclusions);
      return rule?{...job,excluded:true,rule}:job;
    });
  }
  return [...productRows];
};

const sourceText=j=>sourceNames[j.source]||sourceNames.archive;
const boardScope=jobs=>sorted(filterJobs(jobs).filter(j=>filter.cat==='all'||filter.cat===j.cat));
const filterSelectKeys=['q','city','source','fit','state','period','from','to','batch','scope','saved','recovered','excluded','minPay','maxPay','datasetOrigin','family'];
const columnNames={salary:'薪资与地点',action:'行动建议',progress:'我的进度',score:'策略参考区间',fit:'适合程度',tags:'重要标签'};

function rememberBoard() {
  if(guideBoardRestore) {save();return;}
  const scope=spaceStates[store.mode]||{};
  const livePanel=$('.peek-inner');
  spaceStates[store.mode]={...scope,board:{
    filter:{...filter},page:pg,selected:[...select],peek,more,expanded:peekExpanded,scroll:route==='workbench'&&!peek?scrollY:boardY,
    panel:livePanel?.dataset.peek===peek?{id:peek,offset:livePanel.scrollTop}:boardScrollMemory,
    columns:[...store.columns],professional:store.professional,proVisited:store.proVisited,
  }};
  store.spaceStates=spaceStates;
  save();
}
function rememberAnalysis() {
  const scope=spaceStates[store.mode]||{};
  spaceStates[store.mode]={...scope,analysis:{selected:[...analysisSelect],scope:analysisScope,query:aq,page:analysisPg}};
  store.spaceStates=spaceStates;
  save();
}
function captureModuleState() {
  if(route==='workbench') rememberBoard();
  if(route==='analysis') rememberAnalysis();
  moduleMemory();
  save();
}
async function updateJob(id, changes) {
  const before=find(id);
  if (!before) return false;
  const keys=Object.keys(changes);
  if (keys.some(key=>!PERSONAL_FIELDS.includes(key))) return false;
  undoRecord={items:[{id,changes:Object.fromEntries(keys.map(key=>[key,before[key]]))}],page:pg,job:id};
  if(before.kind==='product') return changeProductState(before,changes);
  patch(id,changes);
  save();
  return true;
}
function restoreFocus(selector) {
  $(selector)?.focus({preventScroll:true});
}
function renderAtPosition(selector) {
  const y=scrollY;
  render();
  scrollTo(0,y);
  if (selector) restoreFocus(selector);
}
const find=id=>all().find(j=>j.id===id);
const patch=(id,p)=>store.patches[id]={...store.patches[id],...p};
function save(){if(leavingWorkspace)return true;try{localStorage.setItem(storageKey,JSON.stringify(store));return true;}catch{say('浏览器未能保存这次更改，刷新后可能丢失。');return false;}}
function say(text, undo=false, next=null){
  $('#announcement').textContent=text;
  $('.toast')?.remove();
  const el=document.createElement('aside');
  el.className='toast';
  el.textContent=text;
  if(undo) el.insertAdjacentHTML('beforeend', btn('撤销','undo','secondary'));
  if(next) el.insertAdjacentHTML('beforeend',btn(next.label,next.action,'secondary'));
  ($('.detail-notice')||$('.top-notice')).append(el);
  clearTimeout(noticeTimer);
  syncGuide();
  noticeTimer=setTimeout(()=>{el.remove();syncGuide();},undo?8500:4300);
}
const date=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
const navs=[['home','首页','home'],['discover','发现与收藏','search'],['analysis','智能分析','spark'],['workbench','求职工作台','board'],['chat','沟通助手','chat'],['profile','资料与设置','user']];
const desktopNavs=['home','discover','analysis','workbench','chat','profile'];
const mobileNavs=['home','discover','analysis','workbench','chat','profile'];
const opts=(items,val)=>Object.entries(items).map(([k,v])=>`<option value="${esc(k)}" ${k===val?'selected':''}>${esc(v)}</option>`).join('');
const btn=(label,act,kind='',extra='')=>`<button type="button" class="btn ${kind}" data-act="${act}" ${extra}>${label}</button>`;
const link=(label,to,kind='')=>`<a class="btn ${kind}" href="#${to}">${label}</a>`;
const ico=(name,label,act,extra='')=>btn(icon(name,18),act,'icon',`aria-label="${label}" title="${label}" ${extra}`);
const stateBadge=j=>`<span class="badge ${j.cat}">${cats[j.cat]}</span>`;
const salParts=j=>{
  const raw=String(j.salary||'');
  const note=raw.match(/（([^）]+)）\s*$/);
  return {main:raw.replace(/（[^）]+）\s*$/,'').trim()||'薪资未注明',note:note?note[1]:''};
};
const sal=j=>esc(salParts(j).main);
const head=(title,text='',action='')=>`<header class="page-head"><div><h1>${title}</h1>${text?`<p>${text}</p>`:''}</div>${action}</header>`;
const routeMemory={...store.routeMemory};
function moduleMemory() {
  store.routeMemory=routeMemory;
  if(route==='workbench') routeMemory.workbench={scroll:scrollY};
  if(route==='analysis') routeMemory.analysis={scroll:scrollY};
  if(route==='discover') routeMemory.discover={scroll:scrollY,tab:importTab,mode:importMode};
  if(route==='chat') routeMemory.chat={scroll:scrollY};
  if(route==='profile') routeMemory.profile={scroll:scrollY};
}
function currentRoute() {
  return route==='detail'?'workbench':route==='qa'?'home':route;
}
function navItems(ids,short=false) {
  const texts={home:'首页',discover:'发现',analysis:'分析',workbench:'工作台',chat:'沟通',profile:'资料'};
  return ids.map(id=>{
    const [,label,image]=navs.find(item=>item[0]===id);
    return `<a href="#${id}" data-nav="${id}" data-label="${label}" title="${label}" aria-label="${label}">${icon(image,short?18:19)}<span>${short?texts[id]:label}</span>${['analysis','workbench','chat'].includes(id)?'<span class="task-badge nav-count" aria-hidden="true" hidden></span>':''}</a>`;
  }).join('');
}
function modeLabelText() {
  const scope=activeScopeMode();
  if(scope==='experience') return matchMedia('(max-width:700px)').matches?'案例':'体验 · '+currentExperience.name;
  if(scope==='qa') return 'QA · '+(qaDatasetModes[store.mode]||store.mode);
  return boot?.model_consent?.mode==='simulated_transport'?'模拟传输':boot?.model_consent?'实时 AI 可选':'本地模拟';
}
function scopeNote(){
  const scope=activeScopeMode();
  const title=activeExperience==='tutorial'?'新人教程':scope==='experience'?'体验案例':scope==='qa'?'QA 归档集':'我的工作区';
  const sub=scope==='experience'
    ?`<span>${activeExperience==='tutorial'?'合成演练 · ¥0':esc(currentExperience.name)}</span>${btn('返回我的工作区','exit-experience','link-btn')}`
    :scope==='qa'
      ?`${esc(qaDatasetModes[store.mode]||store.mode)} · ${btn('退出 QA','qa-exit','link-btn')}`
      :boot?.model_consent?.mode==='simulated_transport'?'模拟传输 · 无真实费用':boot?.model_consent?'实时 AI 按次确认':'本地模拟 · ¥0';
  return {scope,title,sub,dot:scope==='experience'?'exp':scope==='qa'?'qa':''};
}
function shell() {
  const scope=activeScopeMode();
  const note=scopeNote();
  const noteTitle=note.title, noteSub=note.sub, dotCls=note.dot;
  return `<div class="layout ${store.railCollapsed?'rail-compact':''}">
    <aside class="rail" id="rail" aria-label="产品导航">
      <div class="rail-head">
        <a class="brand" href="#home" aria-label="JobPilot 首页"><span class="mark">${icon('spark',21)}</span><span class="brand-text">JobPilot <span class="brand-ai">AI</span></span></a>
        <button type="button" class="rail-toggle" data-act="toggle-rail" aria-label="${store.railCollapsed?'展开侧边栏':'收起侧边栏'}" aria-expanded="${!store.railCollapsed}" title="${store.railCollapsed?'展开侧边栏':'收起侧边栏'}">${icon(store.railCollapsed?'right':'back',18)}</button>
      </div>
      <div class="rail-tools">
        <button type="button" class="btn primary rail-add" data-act="quick-add" aria-label="快速添加岗位" title="快速添加岗位">${icon('plus',18)}<span>添加岗位</span></button>
      </div>
      <nav aria-label="核心功能">${navItems(desktopNavs)}</nav>
      ${activeExperience==='tutorial'?'<ol class="rail-tour" aria-label="教程五阶段" hidden></ol>':''}
      <div class="rail-foot">
        <div class="rail-note" title="${esc(currentExperience?.name||noteTitle)}"><span class="demo-dot ${dotCls}"></span><div class="rail-note-body">${noteTitle}<small>${noteSub}</small></div></div>
      </div>
    </aside>
    <div class="workspace">
      <header class="top">
        <a href="#home" class="mobile-brand"><span class="mark">${icon('spark',17)}</span>JobPilot</a>
        <span class="crumb"></span>
        <div class="top-right">
          <span class="top-identity"><span class="demo">${esc(modeLabelText())}</span><button type="button" class="demo case-identity" popovertarget="case-identity-name">案例</button><span id="case-identity-name" class="case-identity-name" popover><span data-case-name></span></span></span>
          ${scope==='experience'?btn('返回我的工作区','exit-experience','secondary'):scope==='qa'?btn('退出 QA','qa-exit','secondary'):''}
          ${btn(icon('plus',16)+' 添加','quick-add','subtle top-add','aria-label="添加岗位"')}
        </div>
      </header>
      <div class="top-notice"></div>
      <main id="content" class="main" tabindex="-1"></main>
    </div>
    <nav class="mobile-nav" aria-label="主功能">${navItems(mobileNavs,true)}</nav>
  </div>`;
}
function syncShell() {
  const current=currentRoute();
  if($('.crumb')) $('.crumb').textContent=navs.find(([id])=>id===current)?.[1]||'首页';
  if($('.top .demo')) {
    $('.top .demo').textContent=modeLabelText();
    $('.top-identity').classList.toggle('has-case',Boolean(activeExperience));
    const identity=$('#case-identity-name');
    const name=$('[data-case-name]',identity);
    if(name.textContent!==(currentExperience?.name||'')) {
      if(identity.matches(':popover-open')) identity.hidePopover();
      name.textContent=currentExperience?.name||'';
    }
  }
  const railNote=$('.rail-note');
  if(railNote) {
    const note=scopeNote(), body=railNote.querySelector('.rail-note-body');
    const html=`${esc(note.title)}<small>${note.sub}</small>`;
    if(body&&body.innerHTML!==html) body.innerHTML=html;
    railNote.title=currentExperience?.name||note.title;
    const dot=railNote.querySelector('.demo-dot');
    if(dot&&dot.className!==('demo-dot '+note.dot)) dot.className='demo-dot '+note.dot;
  }
  if($('.top [data-act=top-board-tools]')) $('.top [data-act=top-board-tools]').hidden=route!=='workbench';
  const jobs=all();
  const totals={workbench:jobs.filter(job=>!job.excluded).length,analysis:eligibleJobs().length,chat:communicationQueue().length};
  for(const anchor of $$('[data-nav]')) {
    const badge=$('.nav-count',anchor);
    if(!badge) continue;
    const key=anchor.dataset.nav, count=totals[key];
    const label=navs.find(([id])=>id===key)[1];
    badge.textContent=count?String(count):'';
    badge.hidden=!count;
    anchor.setAttribute('aria-label',label+(count?'，'+count+' 个'+({analysis:'可分析岗位',workbench:'未排除岗位',chat:'待沟通岗位'}[key]):''));
  }
  const rail=$('.rail');
  $('.layout')?.classList.toggle('rail-compact',Boolean(store.railCollapsed));
  if(rail) {
    rail.classList.toggle('compact',Boolean(store.railCollapsed));
    const toggle=$('.rail-toggle');
    if(toggle){
      toggle.setAttribute('aria-expanded',String(!store.railCollapsed));
      toggle.setAttribute('aria-label',store.railCollapsed?'展开侧边栏':'收起侧边栏');
      toggle.title=store.railCollapsed?'展开侧边栏':'收起侧边栏';
    }
  }
  for(const anchor of $$('[data-nav]')) {
    if(anchor.dataset.nav===current) anchor.setAttribute('aria-current','page');
    else anchor.removeAttribute('aria-current');
  }
}


const caseHighlights={
  manufacture:'批量筛选排产、物料与 IE 岗位',
  ai:'核对转型岗位的要求与经历',
  complex:'跨平台查重、排除与恢复',
};

function experiencePicker() {
  const symbols={manufacture:'board',ai:'spark',complex:'filter'};
  return `<section id="experience-picker" class="experience-picker" tabindex="-1" aria-labelledby="experience-title">
    <header class="section-head">
      <div><h2 id="experience-title">${activeExperience?'切换案例':'自由探索场景案例'}</h2><p class="hint">合成数据 · 独立保存</p></div>
    </header>
    <div class="experience-options">${Object.entries(experiences).map(([id,item])=>{
      const active=id===activeExperience;
      return `<div class="experience-entry"><button type="button" class="experience-option ${active?'is-active':''}" data-case="${id}" data-act="open-experience:${id}"${active?' aria-current="true"':''}>
        <span class="case-icon">${icon(symbols[id],23)}</span>
        <span class="experience-option-body"><strong>${esc(item.name)}</strong><small>${esc(caseHighlights[id])}</small></span>
        <span class="case-open">${active?'继续体验':'进入案例'} ${icon('next',17)}</span>
      </button></div>`;
    }).join('')}</div>
  </section>`;
}

function switchExperience(id,startGuide=false) {
  if(archivePage) {
    location.assign(id&&id!=='tutorial'?'/?view='+encodeURIComponent(id)+'#home':'/#home');
    return;
  }
  try {
    flushSave();
    captureModuleState();
    const target=workspaceURL(location.href,id,startGuide?'home':id?'discover':'home');
    const epoch=crypto.randomUUID();
    sessionStorage.setItem(workspaceEpochKey,epoch);
    if(startGuide) sessionStorage.setItem('jobpilot.guide.entry',JSON.stringify({workspace:id,epoch}));
    else sessionStorage.removeItem('jobpilot.guide.entry');
    // The old document has been flushed. Its pagehide and delayed callbacks
    // must not persist stale state while the next workspace is loading.
    leavingWorkspace=true;
    history.replaceState(id?{jobpilotEpoch:epoch}:null,'',target);
    api.close();
    location.reload();
  } catch {
    leavingWorkspace=false;
    say('无法切换体验工作区，请检查浏览器存储后重试。');
  }
}


function originalCase() {
  const sample=experiences[activeExperience];
  const rows=caseStartingRows(activeExperience);
  return `<details class="panel panel-body"><summary>查看原始案例</summary>
    <h2>${esc(sample.name)}</h2><p>${esc(sample.summary)}</p>
    <p>${esc(sample.person)} · ${esc(sample.profile.direction)}</p>
    <p>${esc(sample.profile.career)}</p>
    <ul>${rows.map(row=>`<li>${esc(row.title)} · ${esc(row.company)}</li>`).join('')}</ul>
    ${btn('检查原始案例岗位','case-original','secondary')}
  </details>`;
}

function home() {
  const records=all();
  const jobs=records.filter(job=>!job.excluded);
  const scope=activeScopeMode();
  if(scope==='personal'&&!records.length) {
    return `<div class="dossier-home first-visit">
      <section class="home-hero is-first" aria-labelledby="home-title">
        <div class="hero-content">
          <h1 id="home-title">找工作，心里有数。</h1>
          <p>AI 从岗位原文抽取条件，规则核对匹配和门槛，再用已核对的经历准备沟通。</p>
        </div>
        ${dossierEvidenceArt}
      </section>
      <section class="tour-start" aria-labelledby="tour-start-title">
        <div class="tour-start-copy"><h2 id="tour-start-title">沿一份岗位走完求职流程</h2>
          <p>约 3 分钟 · 从原文到沟通草稿 <span>虚构案例 · 确定性演示 · 零模型调用</span></p>
        </div>
        ${btn('开始引导体验 '+icon('right',17),'guide-enter','primary home-guide-entry')}
      </section>
      ${experiencePicker()}
    </div>`;
  }
  const pending=jobs.filter(job=>job.cat==='pending');
  const queue=communicationQueue();
  const stats=[
    [records.length,'全部岗位','all'],
    [pending.length,'待分析','pending'],
    [jobs.filter(job=>job.cat==='go'&&job.state==='new').length,'AI 建议沟通','go'],
    [queue.length,'我的待沟通','contact'],
  ];
  const title=scope==='experience'?currentExperience.name:scope==='qa'?'测试工作区':'我的工作区';
  const task=productTasks.find(isActiveTask)||store.tasks.find(item=>item.status==='running');
  const continuation=(queue.length?queue:pending).slice(0,3);
  const caseAction={
    manufacture:link('查看批量筛选 '+icon('right',16),'workbench','banner-action'),
    complex:btn('查看收藏与排除 '+icon('right',16),'home-favorites','banner-action'),
    ai:link('添加案例岗位 '+icon('right',16),'discover','banner-action'),
    tutorial:btn('开启新一轮','guide-restart','banner-action'),
  };
  return `<div class="dossier-home returning-visit">
    <header class="home-hero is-active">
      <div><h1>${esc(title)}</h1><p>${jobs.length} 个岗位 · ${pending.length} 个待分析 · ${queue.length} 个待沟通</p></div>
      <div class="banner-actions">
        ${task?link('查看运行任务','analysis','banner-link'):''}
        ${activeExperience?caseAction[activeExperience]:scope==='personal'
          ?btn('导入岗位 '+icon('right',16),'home-import','banner-action')+btn('新人教程','guide-enter','banner-link'):''}
      </div>
    </header>
    ${experiences[activeExperience]&&!store.dismissedCaseHighlight?
      `<div class="case-highlight"><p>自由探索 · ${caseHighlights[activeExperience]}</p>${ico('close','关闭案例提示','dismiss-case-highlight')}</div>`:''}
    ${records.length?`<section class="home-progress" aria-label="工作区进度">
      ${stats.map(([n,label,key])=>btn(`<span>${label}</span><strong>${n}</strong>${icon('next',17)}`,'home-filter:'+key,'home-progress-item',n===0?'data-empty':'')).join('')}
    </section>`:''}
    ${continuation.length?`<section class="home-continuation" aria-labelledby="home-continue">
      <header class="section-head"><h2 id="home-continue">${queue.length?'待沟通岗位':'待分析岗位'}</h2></header>
      <ul>${continuation.map(job=>`<li><a href="#detail/${esc(job.id)}">
        <strong>${esc(job.title)}</strong><span>${esc([job.company,job.city].filter(Boolean).join(' · '))} · ${sal(job)}${queue.length&&store.drafts[job.id]?' · 有草稿':''}</span>${icon('next',17)}
      </a></li>`).join('')}</ul>
    </section>`:''}
    ${experiences[activeExperience]?originalCase():''}
    ${experiencePicker()}
  </div>`;
}

const platformNames={boss:'BOSS 直聘',zl:'智联招聘'};
function favoritePanel() {
  const full=favoriteDetails(activeExperience);
  const pairs=favoritePairs(activeExperience);
  const platforms=`<div class="favorite-platforms"><span>平台连接演示</span>${Object.entries(platformNames).map(([key,label])=>btn(label,'discovery-tab:'+key,'subtle')).join('')}</div>`;
  const fullAction=full.length?btn('预览完整 JD','favorite-preview:full','secondary'):btn('打开制造业案例','open-experience:manufacture','secondary');
  const lightAction=pairs.length?btn('预览轻量名单','favorite-preview:light','secondary'):btn('打开复杂任务案例','open-experience:complex','secondary');
  return `<section class="panel favorite-panel dossier-favorites">
    <header class="section-head"><div><h2>收藏同步</h2><p class="hint">离线演示 · 未连接招聘平台</p></div></header>
    <div class="panel-body favorite-paths">
      <div><h3>导入完整 JD</h3><p>核对收藏原文后加入工作台。</p>${fullAction}</div>
      <div><h3>按轻量名单排除</h3><p>按同一公司和岗位匹配。可解除。</p>${lightAction}</div>
    </div>
    ${platforms}
  </section>`;
}
function favoriteReview() {
  if(favoriteMode==='full') {
    const items=favoriteDetails(activeExperience);
    return `<section class="panel" id="favorite-review"><div class="panel-title"><h2>收藏 JD 预览</h2></div><div class="panel-body">
      ${items.map(job=>`<details><summary>${esc(job.title)} · ${esc(job.company)}</summary><p class="verbatim">${esc(job.jd)}</p></details>`).join('')}
      <div class="actions">${btn('导入岗位库','favorite-commit','primary')}${btn('关闭预览','favorite-close','secondary')}</div>
    </div></section>`;
  }
  const pairs=favoritePairs(activeExperience);
  return `<section class="panel" id="favorite-review"><div class="panel-title"><h2>轻量收藏预览</h2><p class="hint">仅含公司和岗位名，确认后将按「同一公司与岗位」加入排除名单。</p></div>
    <form class="panel-body stack" data-form="favorite-excludes">
      ${pairs.map((job,i)=>`<label class="check-line"><input type="checkbox" name="pair.${i}" checked><span>${esc(job.company)} · ${esc(job.title)}</span></label>`).join('')}
      <div class="actions"><button class="btn primary" type="submit">应用所选排除项</button>${btn('关闭预览','favorite-close','secondary')}</div>
    </form>
  </section>`;
}
function ruleMetadata(source,reason) {
  return {id:crypto.randomUUID(),source,reason,date:date()};
}
function exclusionsPanel() {
  const scope=activeScopeMode();
  const options=Object.fromEntries(all().map(job=>[job.id,job.title+' · '+job.company]));
  const ordered=scope==='personal'?[]:store.exclusions;
  const productExcluded=scope==='qa'?[]:productRows.filter(job=>job.excluded);
  const totalCount=ordered.length+productExcluded.length;
  return `<section id="exclusion-manager" class="panel" open>
    <div class="panel-title"><h2>排除名单与规则（${totalCount} 条）</h2><p class="hint">排除会移出工作台和待分析列表，评价与草稿保留。</p></div>
    <div class="panel-body exclusion-layout">
      <div class="exclusion-roster">${ordered.length?`<ul class="exclusion-items">${ordered.map(rule=>`<li><div>
        <strong>${esc(rule.company)}${rule.title?' · '+esc(rule.title):''}</strong>
        <small>${scopeNames[rule.scope]} · ${esc(rule.source)} · ${esc(rule.date)}</small>
        <p>${esc(rule.reason)}</p></div>${btn('解除排除','remove-rule:'+rule.id,'secondary')}</li>`).join('')}</ul>`:''}
      ${productExcluded.length?`<ul class="exclusion-items">${productExcluded.map(job=>`<li><div><strong>${esc(job.title)} · ${esc(job.company)}</strong><small>单条岗位排除</small></div>${btn('解除排除','restore:'+job.id,'secondary')}</li>`).join('')}</ul>`:''}
      ${!totalCount?'<p class="hint">暂无排除规则。</p>':''}
      ${totalCount?`<div class="actions">${btn('查看已排除岗位','show-exclusions','secondary')}</div>`:''}
      </div>
      ${Object.keys(options).length?`<form class="stack rule-form" data-form="exclusion-rule">
        <h3>新增排除规则</h3>
        ${sel('rule-job','选择岗位',options,'').replace('<select id="rule-job"','<select name="job" id="rule-job"')}
        ${sel('rule-scope','排除范围',scope==='personal'?{record:scopeNames.record}:{record:scopeNames.record,pair:scopeNames.pair,company:scopeNames.company},'record').replace('<select id="rule-scope"','<select name="scope" id="rule-scope"')}
        <label>排除原因<input name="reason" maxlength="100" required placeholder="例如：已经沟通过"></label>
        <button class="btn secondary" type="submit">添加排除规则</button>
      </form>`:''}
    </div>
  </section>`;
}


function discover() {
  const tabs=[['manual','添加岗位'],['favorites','收藏同步'],['history','导入记录']];
  const recent=activeScopeMode()==='qa'?[]:store.receipts.slice().reverse();
  const manual=importTab==='manual';
  const hasReview=manual&&(importReview.length||productPreview);
  const recentRow=item=>`<div class="line"><strong>${item.mode==='favorite'?'收藏 JD 演示':item.seed?'案例初始岗位':item.mode==='file'?'文件导入':'手动导入'}</strong>
      <span>${item.ok} 新增 · ${item.dup} 重复${item.cross?' · '+item.cross+' 疑似':''}</span><time>${esc(item.date)}</time></div>`;
  const history=recent.length?`<section class="intake-history">
    ${recent.map(recentRow).join('')}
    <div class="actions">${btn('分析最近一次导入','latest-analysis','secondary')}</div>
  </section>`:`<div class="empty"><h2>暂无导入记录</h2>${btn('添加岗位','discovery-tab:manual','primary')}</div>`;
  return head('发现与收藏')+`<nav class="tabline surface-tabs" aria-label="发现与收藏分区">${tabs.map(([key,label])=>
    btn(label,'discovery-tab:'+key,'tab',`aria-pressed="${importTab===key}"`)).join('')}</nav>
    <div class="discovery intake-space dossier-intake">
      ${manual?`<div class="intake-layout ${recent.length?'with-records':''}"><section class="intake-main ${hasReview?'is-review':''}" aria-label="岗位导入">
        <div class="intake-steps" aria-label="导入步骤"><span ${!hasReview?'aria-current="step"':''}>输入岗位</span>${icon('next',15)}<span ${hasReview?'aria-current="step"':''}>核对并确认</span></div>
        ${hasReview?(productPreview?productImportReview():manualReview()):manualImport()}
      </section>
      ${recent.length?`<aside class="intake-recent"><h2>最近导入</h2>${recent.slice(0,3).map(recentRow).join('')}${btn('查看全部记录','discovery-tab:history','subtle')}</aside>`:''}
      </div>`:importTab==='history'?history:importTab==='favorites'?(favoriteMode?favoriteReview():favoritePanel()):
      `<section class="intake-main">${platformPanel(importTab)}${platformProgress(importTab)}</section>`}
    </div>`;
}
function importInput({quick=false}={}) {
  const id=quick?'quick-add-text':'paste';
  const value=quick?'':importText;
  return `<div class="intake-input"><label for="${id}">岗位说明</label>
    <textarea id="${id}" ${quick?'name="text" required':''} rows="8" maxlength="${quick?100000:1000000}"
      placeholder="岗位名称：…&#10;公司：…&#10;城市：…&#10;岗位说明：…">${esc(value)}</textarea>
    <p class="hint">多条岗位用独立一行的 <code>---</code> 分隔。</p></div>`;
}
function manualImport() {
  const guide=visibleGuide(), guided=guide&&guideState(guide)==='import'&&importMode==='paste';
  return `<div class="tabline intake-mode" aria-label="添加方式">${['paste','file'].map(key=>btn(key==='paste'?'粘贴原文':'导入文件','import-mode:'+key,'tab',`aria-pressed="${importMode===key}"`)).join('')}</div>
    <div class="panel-body">
      ${importMode==='paste'?importInput():
      `<div class="intake-input"><label for="file">导入岗位文件</label>
      <div class="file-picker"><input id="file" type="file" accept=".csv,.json,.txt,.md,text/plain" aria-describedby="file-status">
        <span class="file-choice" aria-hidden="true">${icon('plus',16)} 选择文件</span>
        <span class="file-name" title="${esc(fileName)}">${esc(fileName||'尚未选择文件')}</span></div>
      <p class="hint" id="file-status">${fileText?'文件已读取 · ':''}UTF-8 · CSV / JSON / TXT / MD · 上限 512 KiB、200 条</p></div>`}
      ${importError?`<p class="warning" role="alert">${esc(importError)}</p>`:''}
      <div class="actions">${btn('检查岗位','prepare-import','primary')}
        ${importMode==='paste'?btn(guided?'用虚构岗位查重':activeExperience?'填入案例岗位':'填入示例岗位',
          guided?'guide-sample':'sample','secondary'):''}</div>
    </div>`;
}

function manualReview() {
  const label={ok:'可导入',variant:'同岗不同版本 · 会导入',dup:'重复 · 默认跳过',cross:'疑似同岗 · 默认跳过',missing:'待补全 · 暂不导入'};
  const fields={title:'岗位名称',company:'公司',jd:'岗位说明'};
  const count=status=>importReview.filter(r=>r.status===status).length;
  const importable=count('ok')+count('variant');
  return `<div class="panel-title"><h2>导入预览</h2><p class="hint">${count('ok')} 条可导入${count('variant')?' · '+count('variant')+' 条不同版本':''}${count('dup')?' · '+count('dup')+' 条重复':''}${count('cross')?' · '+count('cross')+' 条疑似同岗':''}${count('missing')?' · '+count('missing')+' 条待补全':''}</p></div>
    <div class="review panel-body">
      <ol>${importReview.map(({row,status,missing,warnings,similarity},i)=>`<li><strong>${esc(row.title||'未命名岗位')}</strong><span>${label[status]}${missing.length?'：'+missing.map(k=>fields[k]).join('、'):''}${similarity!=null&&['variant','dup','cross'].includes(status)?' · 正文相似度 '+Math.round(similarity*100)+'%':''}</span>
        ${status==='dup'?'<p class="hint">同平台、同名、同正文，保留已有记录。</p>':''}
        ${status==='cross'?'<p class="hint">与另一平台记录高度相似。若是不同岗位，修改名称或城市后再检查。</p>':''}
        ${status==='variant'?'<p class="hint">同名但正文有变，另存一条。</p>':''}
        ${status==='missing'&&row.jd?.trim()&&missing.every(field=>field!=='jd')
          ?btn('确认使用未注明占位','confirm-import-placeholders:'+i,'secondary'):''}
        ${status==='missing'&&repairDemoCompany(activeExperience,row)?btn('补全示例公司','repair-demo:'+i,'secondary'):''}
        ${(warnings||[]).map(text=>`<p class="warning">${esc(text)}</p>`).join('')}
        ${status!=='ok'?`<details class="repair"><summary>${status==='missing'?'现在补全':'核对并编辑'}</summary><form class="stack" data-form="repair" data-row="${i}">
        ${(status==='missing'?missing:['title','company','city']).map(key=>`<label>${fields[key]||'城市'}${key==='jd'?`<textarea name="jd" rows="4" maxlength="200000" required>${esc(row.jd)}</textarea>`:`<input name="${key}" maxlength="200" value="${esc(row[key])}" ${key==='city'?'':'required'}>`}</label>`).join('')}
        <button class="btn secondary" type="submit">重新检查</button></form></details>`:''}</li>`).join('')}</ol>
      <div class="actions">${btn('导入岗位库（'+importable+' 条）','commit-import','primary',importable?'':'disabled')}${btn('清空预览','clear-import-review','subtle')}</div>
    </div>`;
}
function platformPanel(platform) {
  const config=store.prefs['platform-'+platform]||{};
  const input={...config,...store.platformDrafts?.[platform]};
  return `<div class="panel-title"><h2>${platformNames[platform]} <span class="status-chip">未连接</span></h2><p class="hint">当前未接入平台账号抓取，仅提供流程演练与范围保存。</p></div>
    <div class="panel-body stack">
      <form class="stack" data-form="platform" data-platform="${platform}">
        <div class="fields"><label>目标城市<input name="city" value="${esc(input.city)}" maxlength="100"></label>
          <label>岗位关键词<input name="keywords" value="${esc(input.keywords)}" maxlength="100"></label></div>
        <button class="btn secondary" type="submit">保存演练范围</button>
      </form>
    </div>`;
}
function platformProgress(platform) {
  const stage=store.prefs['platform-'+platform]?.demoStage||0;
  return `<div class="panel-title"><h2>流程演练</h2></div><div class="panel-body">
        <p class="hint">${['尚未开始演练。','演练 1/2：已核对范围，平台未连接。','演练 2/2：流程演练完成（无真实抓取数据）。'][stage]}</p>
        <progress max="2" value="${stage}" aria-label="流程演练进度"></progress>
        <div class="actions">${stage<2?btn(stage?'完成演练':'开始流程演练','platform-demo:'+platform,'secondary'):btn('查看案例岗位','platform-cases:'+platform,'secondary')+btn('转到手动导入','discovery-tab:manual','primary')}</div>
    </div>`;
}

const match=(j,q)=>[j.title,j.company,j.city,j.family,...(j.tags||[])].some(v=>String(v).toLowerCase().includes(q.trim().toLowerCase()));
const sorters={priority:'推荐优先',fit:'适合我优先',score:'策略区间优先',width:'不确定性从高到低',newest:'最近添加优先',salary:'薪资下限从高到低',salaryMax:'薪资上限从高到低'};
const fits={A:'高度适合',B:'可以尝试',C:'有挑战',D:'差距较大',U:'信息不足'};
const periodNames={'':'不限时间',today:'今天',week:'最近 7 天',custom:'自选日期'};
const sel=(id,label,values,value)=>`<label class="small-field" for="${id}">${label}<select id="${id}">${opts(values,value)}</select></label>`;
function filterJobs(jobs){const now=date();const cutoff=v=>{const d=new Date(v+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-6);return d.toISOString().slice(0,10);};const cutoffDemo=cutoff('2026-11-28'),cutoffLocal=cutoff(now);return jobs.filter(j=>{const days=j.demo?'2026-11-28':now;const cut=j.demo?cutoffDemo:cutoffLocal;return j.excluded===filter.excluded&&(!filter.q||match(j,filter.q))&&(!filter.city||j.city===filter.city)&&(!filter.source||j.source===filter.source||j.platforms?.includes(filter.source))&&(!filter.datasetOrigin||(filter.datasetOrigin==='own'?!j.demo:j.demo))&&(!filter.family||j.family===filter.family)&&(!filter.minPay||j.max!=null&&j.max>=Number(filter.minPay))&&(!filter.maxPay||j.min!=null&&j.min<=Number(filter.maxPay))&&(!filter.state||j.state===filter.state)&&(!filter.fit||j.fit===filter.fit)&&(!filter.saved||j.star)&&(!filter.recovered||j.recovered)&&(!filter.batch||j.batch===filter.batch)&&(!filter.scope||(filter.scope==='archive')===(j.cat==='archive'))&&(filter.period!=='today'||j.date===days)&&(filter.period!=='week'||j.date>=cut)&&(filter.period!=='custom'||(!filter.from||j.date>=filter.from)&&(!filter.to||j.date<=filter.to));});}
function sorted(jobs){const f=j=>({A:5,B:4,C:3,U:2,D:1})[j.fit]||0;const c=j=>({go:6,check:5,hold:4,pending:3,archive:2,skip:1})[j.cat]||0;const s=j=>j.lo??j.score??-1;const w=j=>j.lo==null||j.hi==null?-1:j.hi-j.lo;const order={priority:(a,b)=>c(b)-c(a)||f(b)-f(a)||s(b)-s(a),fit:(a,b)=>f(b)-f(a)||s(b)-s(a),score:(a,b)=>s(b)-s(a),width:(a,b)=>w(b)-w(a),newest:(a,b)=>b.date.localeCompare(a.date),salary:(a,b)=>(b.min??-1)-(a.min??-1),salaryMax:(a,b)=>(b.max??-1)-(a.max??-1)};return jobs.sort((a,b)=>(order[filter.order]||order.priority)(a,b)||b.date.localeCompare(a.date)||a.id.localeCompare(b.id,undefined,{numeric:true}));}
const fieldLabels={q:'搜索',city:'城市',source:'来源',fit:'适合程度',state:'进度',period:'时间',from:'起始',to:'截止',batch:'批次',scope:'结果范围',saved:'仅收藏',recovered:'仅已恢复',excluded:'排除清单',minPay:'薪资下限',maxPay:'薪资上限',datasetOrigin:'数据范围',family:'方向'};
function activeFilters() {
  const labels={...sourceNames,...fits,...states,...periodNames,own:'我的岗位',example:'内置案例',current:'当前结果',archive:'历史结果'};
  return filterSelectKeys.filter(key=>filter[key]).map(key=>{
    const value=filter[key];
    const display=key==='source'?sourceNames[value]:['minPay','maxPay'].includes(key)?value+'K':key==='batch'&&/^(import|batch)-/.test(value)?'所选批次':labels[value]||value;
    const label=typeof value==='boolean'?fieldLabels[key]:fieldLabels[key]+' '+display;
    return btn(esc(label)+' '+icon('close',14),'clear-filter:'+key,'chip',`aria-label="移除条件 ${esc(label)}"`);
  }).join('');
}
function boardTools(jobs,scoped,paging) {
  const scope=activeScopeMode();
  const options=values=>Object.fromEntries([...new Set(values.filter(Boolean))].sort().map(v=>[v,v]));
  const cityList=options(jobs.map(j=>j.city)), families=options(jobs.map(j=>j.family));
  const batches=Object.fromEntries([...new Set(jobs.map(j=>j.batch).filter(Boolean))].reverse().map(x=>{
    const task=store.tasks.findIndex(t=>t.id===x), receipt=store.receipts.findIndex(r=>r.id===x);
    return [x,task>=0?'分析 · 第 '+(task+1)+' 批':receipt>=0?'导入 · 第 '+(receipt+1)+' 批':x];
  }));
  const cityField=id=>sel(id,'城市',{'':'全部城市',...cityList},filter.city);
  const sourceField=id=>sel(id,'来源',{'':'全部来源',...sourceNames},filter.source);
  const orderField=id=>sel(id,'排序',sorters,filter.order);
  const densityField=id=>sel(id,'阅读密度',{comfortable:'舒适',compact:'紧凑'},filter.density);
  const chips=activeFilters();
  return `<section class="board-tools" aria-label="岗位筛选">
    <div class="categories">${Object.entries(cats).map(([key,label])=>{
      const count=(key==='all'?jobs.filter(job=>job.excluded===filter.excluded):scoped.filter(job=>job.cat===key)).length;
      return btn(label+` <span>${count}</span>`,'cat:'+key,'category',`aria-pressed="${filter.cat===key}" ${count?'':'data-empty'}`);
    }).join('')}</div>
    <div class="filters">
      <label class="searchbox" for="board-q"><span class="sr">搜索岗位或公司</span>${icon('search',18)}<input id="board-q" type="search" placeholder="搜索岗位" value="${esc(filter.q)}"></label>
      ${cityField('city')}${orderField('order')}${btn(icon('filter',17)+' 筛选与视图','more','secondary',`aria-expanded="${more}" aria-controls="board-options"`)}
      ${paging}
    </div>
    <div class="active-filters" aria-label="已启用的筛选">${chips}${chips?btn('清除条件','reset','subtle'):''}</div>
    ${more?`<div class="more-filters" id="board-options" popover="manual" aria-label="筛选与视图">
      <header class="filter-panel-head"><h2>筛选与视图</h2>${ico('close','关闭筛选与视图','close-board-options')}</header>
      <div class="filter-group">
        <div class="mobile-filters">${cityField('m-city')}${orderField('m-order')}</div>
        <h3>筛选条件</h3>
        ${sourceField('source')}
        ${scope!=='personal'?sel('datasetOrigin','数据范围',{'':'案例与我的岗位',example:'仅内置案例',own:'仅我的岗位'},filter.datasetOrigin):''}
        ${Object.keys(families).length?sel('family','岗位方向',{'':'全部方向',...families},filter.family):''}
        ${sel('state','我的进度',{'':'全部',...states},filter.state)}
        ${['minPay','maxPay'].map((key,i)=>`<label class="small-field">薪资${i?'上':'下'}限（K/月）<input id="${key}" type="number" min="0" max="1000" step="0.1" value="${esc(filter[key])}"></label>`).join('')}
        <p class="hint pay-hint">匹配月薪区间。面议和未知薪资不参与筛选。</p>
        <div class="toggles">${[['saved','只看收藏'],['recovered','只看恢复的旧岗位'],['excluded','查看排除清单']].map(([k,label])=>`<label><input type="checkbox" id="${k}" ${filter[k]?'checked':''}><span>${label}</span></label>`).join('')}</div>
        ${jobs.some(job=>job.rule)?btn(filter.excluded?'返回常规筛选':'查看命中排除岗位',filter.excluded?'reset-all':'show-exclusions','subtle'):''}
      </div>
      <div class="filter-group">
        <h3>列表显示</h3>
        ${densityField('density')}
        <label class="check-line" style="width:auto"><input id="professional" type="checkbox" ${store.professional?'checked':''}><span>在列表显示更多岗位信息</span></label>
        <div class="pro-filters">
         ${sel('fit','适合程度',{'':'全部',...fits},filter.fit)}${sel('period','时间范围',periodNames,filter.period)}
         ${filter.period==='custom'?`<label>从<input id="from" type="date" value="${esc(filter.from)}"></label><label>到<input id="to" type="date" value="${esc(filter.to)}"></label>`:''}
         ${Object.keys(batches).length?sel('batch','批次',{'':'全部批次',...batches},filter.batch):''}${sel('scope','结果范围',{'':'当前及历史',current:'非归档',archive:'仅历史'},filter.scope)}
         <fieldset class="column-prefs"><legend>显示列</legend>${Object.entries(columnNames).map(([key,label])=>`<label><input type="checkbox" data-column="${key}" ${store.columns.includes(key)?'checked':''}><span>${label}</span></label>`).join('')}</fieldset>
        </div>
      </div>
      <form class="saved-views" data-form="save-view">
        <label class="small-field">视图名称<input name="name" maxlength="30" required placeholder="例如：本地计划岗" value="${esc(store.viewNameDraft)}"></label><button class="btn secondary" type="submit">保存常用视图</button>
        ${sel('saved-view','载入视图',{'':'选择常用视图',...options(Object.keys(store.views))},'')}
        ${btn('设为默认视图','set-default-view','subtle')}${store.defaultView?btn('恢复默认视图','load-default-view','secondary')+btn('移除默认视图','remove-default-view','subtle'):''}
      </form>
      <div class="filter-drawer-actions">
        ${btn('重置条件','reset','secondary')}${btn('完成','close-board-options','primary')}
      </div>
    </div>`:''}
  </section>`;
}
function jobTags(job) {
  const tags=(job.tags||[]).slice(0,5);
  const remaining=Math.max(0,(job.tags?.length||0)-tags.length);
  return tags.length?`<div class="job-tags">${tags.map(tag=>`<span>${esc(tag)}</span>`).join('')}${remaining?btn('+'+remaining,'peek:'+job.id,'tag-more',`aria-label="查看其余 ${remaining} 个岗位标签"`):''}</div>`:'';
}
function scoreState(job) {
  if(job.previousEvaluation) return '原评价已归档';
  if(job.cat==='pending') return '未分析';
  return job.evaluation||job.brief||job.fit?'定性评价':'未有评价';
}
function jobCells(job,columns) {
  const cells={
    salary:`<div class="where"><strong>${sal(job)}</strong>${salParts(job).note?`<small class="pay-note">${esc(salParts(job).note)}</small>`:''}<span>${esc(job.city||'地点未注明')}</span></div>`,
    action:`<div class="job-advice">${filter.cat==='all'?stateBadge(job):''}${job.cat!=='pending'?`<small class="job-reason">${esc(job.key||job.short)}</small>`:''}
      ${store.professional&&job.brief?`<small class="pro-reason">${esc(job.brief.strengths[0])}<br>差距 · ${esc(job.brief.gaps[0])}</small>`:''}</div>`,
    progress:`<div class="job-status desktop">${states[job.state]}</div>`,
    score:`<div class="extra-cell score-cell">${job.lo!=null?`<strong>${job.lo}–${job.hi}</strong><small>${job.kind==='product'?'测试策略区间':job.kind==='experience'?'预置区间':'示意区间'}</small>`:job.score!=null?`<strong>${job.score}</strong><small>示意评分</small>`:`<small>${scoreState(job)}</small>`}</div>`,
    fit:`<div class="extra-cell"><span class="fit-mark ${job.fit?'is-assessed':''}" data-fit="${esc(job.fit)}">${fits[job.fit]||'未评定'}</span></div>`,
    tags:`<div class="extra-cell tags tags-cell">${(job.tags||[]).slice(0,3).map(tag=>`<span>${esc(tag)}</span>`).join('')||'—'}</div>`,
  };
  return columns.map(key=>cells[key]).join('');
}
function bulkToolbar() {
  const disabled=select.size?'':'disabled';
  return `<div class="bulk bulk-float" role="region" aria-label="批量操作">
    <strong aria-live="polite">已选 ${select.size} 条</strong>
    ${btn('加入待沟通','bulk:contact','',disabled)}
    ${btn('更多操作','bulk-more','',`${disabled} aria-label="更多批量操作" aria-controls="bulk-menu" aria-expanded="false" popovertarget="bulk-menu"`)}
    ${btn('清空选择','clear-select','subtle',disabled)}
    <div id="bulk-menu" popover aria-label="批量操作选项">
      ${btn('标记已看','bulk:reviewed')}${btn('标记已沟通','bulk:contacted')}
      ${btn('略过','bulk:skipped')}${btn(filter.excluded?'恢复到工作台':'移到排除清单','bulk:'+(filter.excluded?'restore':'exclude'))}
    </div>
  </div>`;
}
function syncSelection() {
  const toolbar=$('.bulk');
  if(!toolbar) return;
  $('strong',toolbar).textContent=`已选 ${select.size} 条`;
  for(const button of $$(':scope > button',toolbar)) button.disabled=!select.size;
  for(const checkbox of $$('[data-pick]')) checkbox.checked=select.has(checkbox.dataset.pick);
  const selected=lastCurrent.filter(job=>select.has(job.id)).length;
  for(const checkbox of $$('#check-page,#mobile-check-page')) {
    checkbox.checked=selected===lastCurrent.length&&selected>0;
    checkbox.indeterminate=selected>0&&selected<lastCurrent.length;
  }
  rememberBoard();
}
function syncBulkBar() {
  let bar=$('.bulk-float');
  if(route!=='workbench'||!select.size) {
    if(bar) bar.remove();
    return;
  }
  if(!bar) {
    const holder=document.createElement('div');
    holder.innerHTML=bulkToolbar();
    bar=holder.firstElementChild;
    document.body.append(bar);
  }
  syncSelection();
}
function boardJobRow(j,columns,showOrigin) {
  return `<article class="job-row job-grid e-grid ${j.id===peek?'active':''}" data-job="${j.id}">
        <label class="tick"><input type="checkbox" data-pick="${j.id}" aria-label="选择 ${esc(j.title)}" ${select.has(j.id)?'checked':''}></label>
        <div class="role"><button class="job-name" data-act="peek:${j.id}" aria-expanded="${j.id===peek}" title="${esc(j.title)}">${esc(j.title)}</button>
        <span class="job-company">${esc(j.company)}</span><small class="job-origin">${activeExperience==='tutorial'&&isGuideJob(j)
          ?'合成练习 · 模拟来源':(showOrigin?esc(originLabel(j))+' · ':'')+esc(sourceText(j))}</small>
        ${store.professional&&(j.education||j.experience)?`<small class="role-conditions">${esc([j.education,j.experience].filter(Boolean).join(' · '))}</small>`:''}
        ${j.rule?`<small>命中排除 · ${scopeNames[j.rule.scope]}</small>`:''}
        ${store.professional?jobTags(j):''}
        ${j.platforms?.length>1?'<small>多来源同岗</small>':''}
        ${columns.includes('score')?`<small class="narrow-metrics">${j.lo!=null?(j.kind==='product'?'测试策略区间':j.kind==='experience'?'预置演示区间':'示意区间')+' '+j.lo+'–'+j.hi:j.score!=null?'示意评分 '+j.score:scoreState(j)}</small>`:''}</div>
        ${jobCells(j,columns)}${columns.some(key=>key==='fit'||key==='progress')?`<div class="mobile-job-state">
          ${columns.includes('fit')?`<span class="mobile-fit fit-mark ${j.fit?'is-assessed':''}" data-fit="${esc(j.fit)}">${esc(fits[j.fit]||'未评定')}</span>`:''}
          ${columns.includes('progress')?`<span class="mobile-progress">${states[j.state]}</span>`:''}
        </div>`:''}${ico('star',j.star?'取消收藏':'收藏','star:'+j.id,`aria-pressed="${j.star}"`)}</article>`;
}

function board() {
  const jobs=all(), scoped=filterJobs(jobs);
  lastRows=sorted(scoped.filter(j=>filter.cat==='all'||filter.cat===j.cat));
  const size=Number(filter.size), pages=Math.max(1,Math.ceil(lastRows.length/size));
  const current=peek?jobs.find(job=>job.id===peek):null;
  const currentIndex=current?lastRows.findIndex(job=>job.id===current.id):-1;
  if(!current) peek='';
  if(currentIndex>=0) pg=Math.floor(currentIndex/size)+1;
  pg=Math.max(1,Math.min(pg,pages));
  lastCurrent=lastRows.slice((pg-1)*size,pg*size);
  const columns=store.columns.filter(key=>Object.hasOwn(columnNames,key));
  const widths={salary:'minmax(78px,.77fr)',action:'minmax(112px,1.25fr)',progress:'minmax(64px,.56fr)',score:'minmax(72px,.55fr)',fit:'minmax(66px,.58fr)',tags:'minmax(75px,.70fr)'};
  const allOnPage=lastCurrent.length&&lastCurrent.every(j=>select.has(j.id));
  const scopeCount=jobs.filter(job=>job.excluded===filter.excluded).length;
  const hasConditions=filter.cat!=='all'||filterSelectKeys.some(key=>key!=='excluded'&&filter[key]);
  const countText=hasConditions?`筛选命中 ${lastRows.length} / 共 ${scopeCount}`:`${scopeCount} 个${filter.excluded?'已排除岗位':'岗位'}`;
  const pendingCount=jobs.filter(job=>!job.excluded&&job.cat==='pending').length;
  const bare=!jobs.length;
  const showOrigin=!activeExperience||jobs.some(job=>job.kind!=='experience'||!job.demo);
  const headActions=pendingCount?btn('分析待处理 '+pendingCount,'analyse-pending','secondary board-pending'):'';
  const paging=`<div class="list-top">
        <div class="list-count"><label class="mobile-select"><input type="checkbox" id="mobile-check-page" aria-label="全选本页" ${allOnPage?'checked':''} ${lastCurrent.length?'':'disabled'}></label>
          <strong id="result-num" tabindex="-1">${countText}</strong><span class="list-page"> · 第 ${pg} / ${pages} 页</span></div>
        ${lastCurrent.length?`<div class="list-commands"><span id="board-update" class="update-notice" hidden>${ico('refresh','更新分析结果','refresh-results')}</span>${ico('back','上一页','top-page:-1',pg===1?'disabled':'')}${ico('next','下一页','top-page:1',pg===pages?'disabled':'')}<label class="page-choice">每页 <select id="size" aria-label="每页条数">${opts({'25':'25','50':'50','100':'100'},filter.size)}</select></label></div>`:''}
      </div>`;
  const overview=head('求职工作台','',headActions)+(bare?'':boardTools(jobs,scoped,paging));
  return overview+`
  <div class="board-space ${current?'has-peek':''}${current&&peekExpanded?' expanded':''}" style="--board-columns:${columns.map(c=>widths[c]).join(' ')};--board-narrow-columns:${columns.filter(c=>c!=='score').map(c=>widths[c]).join(' ')}">
    <section class="joblist ${filter.density}" aria-label="岗位列表">
      ${lastCurrent.length?`<div class="table-head job-grid e-grid">
        <label class="tick"><input type="checkbox" id="check-page" aria-label="全选本页" ${allOnPage?'checked':''}></label><span>岗位 / 公司</span>
        ${columns.map(key=>`<span class="head-${key}">${columnNames[key]}</span>`).join('')}<span></span></div>
        ${lastCurrent.map(j=>boardJobRow(j,columns,showOrigin)).join('')}`:
        `<div class="dossier-empty ${!jobs.length&&activeScopeMode()==='personal'?'personal-board-empty':''}">${icon('board',27)}<div><h2>${jobs.length?'没有符合条件的岗位':'工作台暂无岗位'}</h2>
          <p>${jobs.length?'试试其他搜索词或筛选条件。':'从「添加岗位」粘贴招聘原文，或在首页体验案例。'}</p>
          ${jobs.length?btn('查看全部岗位','reset-all','secondary'):`<div class="actions">${btn('添加第一个岗位','home-import','primary')}${activeScopeMode()==='personal'?btn('体验完整求职流程','guide-enter','subtle'):link('首页体验案例','home','subtle')}</div>`}</div></div>`}
      ${pages>1?`<footer class="pager" aria-label="列表翻页">${btn(icon('back',17)+' 上一页','page:-1','secondary',pg===1?'disabled':'')}<span>${pg} / ${pages}</span>${btn('下一页 '+icon('next',17),'page:1','secondary',pg===pages?'disabled':'')}</footer>`:''}
    </section>
    ${current?detailFrame(current,'workbench',currentIndex):''}
  </div>`;
}

function detailFrame(job,source,index=-1) {
  const onBoard=route==='workbench';
  const labels={workbench:'返回列表',analysis:'返回智能分析',chat:'返回沟通助手'};
  return `<aside class="peek detail-frame" aria-label="岗位详情">
    <div class="peek-head"><div class="peek-back">${btn(icon('back',16)+' '+labels[source],onBoard?'close-peek':'return-detail','subtle')}
      ${onBoard?`<span>${index>=0?(index+1)+' / '+lastRows.length:'当前筛选以外'}</span>`:''}</div>
      <div class="step-buttons">
        ${ico('back','上一个岗位','move:-1',onBoard&&index>0?'':'disabled')}
        ${ico('next','下一个岗位','move:1',onBoard&&index>=0&&index<lastRows.length-1?'':'disabled')}
        ${peekExpanded?ico('collapse','恢复并读','collapse-peek'):ico('expand','专注原文','expand-peek')}
      </div>
    </div>
    ${decisionButtons(job,onBoard)}
    <div class="detail-notice"></div>
    <div class="peek-inner" data-peek="${job.id}">${jobDetail(job,{expanded:peekExpanded})}</div>
  </aside>`;
}

function decisionButtons(job,continuous=true) {
  const redo=canRedoGuideDecision(visibleGuide(),job);
  const redoButton=redo?btn('重做本岗决定','guide-redo-decision','primary'):'';
  return `<div class="decision-bar" aria-label="岗位操作">${
    job.rule?btn('管理排除名单','manage-exclusions','primary'):job.excluded?btn('移回工作台','restore:'+job.id,'primary'):
    redoButton||btn('待沟通','decision:contact:'+job.id,'primary',continuous?'title="标为待沟通并打开下一条"':'title="标为待沟通"')}${
    !job.excluded&&!redo?btn('略过','decision:skipped:'+job.id,'secondary',continuous?'title="略过并下一条"':'title="略过当前岗位"'):''}${
    ico('star',job.star?'取消收藏':'收藏','star:'+job.id,`aria-pressed="${job.star}"`)}${
    btn('撤销','undo','subtle',undoRecord?'':'disabled')}${!job.excluded?btn('准备文案','to-chat:'+job.id,'secondary prepare-draft'):''}</div>`;
}
function historicEvaluation(result) {
  const basis=result.context;
  return `<p>原场景评价 · ${esc(cats[result.cat])}${result.lo==null?' · 定性评价':` · 演示区间 ${result.lo}–${result.hi}`}${result.fit?' · '+esc(fits[result.fit]):''}</p>
    <p>${esc(result.short)} ${esc(result.key)}</p>
    ${basis?`<p>${esc(basis.candidate)} · ${esc(basis.version)} · 通用案例策略<br>${esc([basis.profile.direction,basis.profile.career,basis.profile.salary].filter(Boolean).join(' · '))}</p>`:''}`;
}
function evidenceFields(job) {
  if(job.kind!=='reference') return '';
  const parts=[
    ['学历',job.education],['经验（结构字段）',job.experience],['薪数',job.salaryMonths&&job.salaryMonths+' 薪'],
    ['行业标签',job.industry],['企业规模标签',job.companyScale],['招聘条件',job.otherConditions],
    ['职责段落',job.responsibilities],['任职要求段落',job.requirementsText],['技能标签',job.skillsText],
  ].filter(([,value])=>value);
  return `<dl class="source-facts">${parts.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
    <p class="hint">本机参考 · 招聘材料转录。行业、规模及工作条件以招聘方实际确认为准。</p>`;
}

function buildDetailViewModel(job) {
  if(job.kind==='product') {
    const activeResult=job.result&&!job.result.historical?job.result:null;
    const brief=activeResult?buildProductBrief(activeResult,{includePlaceholders:false}):null;
    const scoreText=activeResult?`测试策略区间 ${activeResult.lower}–${activeResult.upper} 分`:'';
    const fitText=activeResult&&job.fit?' · 适合程度 '+fits[job.fit]:'';
    const nextAction=activeResult?null
      :{label:job.result?.historical?'重新运行单岗分析':'去分析此岗位',act:'analyse-job:'+job.id};
    const conclusionTitle=job.short||'查看岗位要求';
    const conclusionDetail=job.key&&job.key!==conclusionTitle?job.key:'';
    return {brief,scoreText,fitText,nextAction,conclusionTitle,conclusionDetail};
  }
  const brief=job.brief?analysisBrief(job):null;
  const scoreText=job.kind==='experience'&&job.lo!=null
    ?'预置演示区间 '+job.lo+'–'+job.hi
    :job.score==null?'':`岗位价值 ${job.score}/100`+(job.lo!=null?` · 示意区间 ${job.lo}–${job.hi}`:'');
  const fitText=job.fit?' · 适合程度 '+(fits[job.fit]||'信息不足'):'';
  const nextAction=job.cat==='pending'&&!job.excluded?{label:'选中并去分析',act:'analyse-job:'+job.id}:null;
  const conclusionTitle=job.short||'查看岗位要求';
  const conclusionDetail=job.key&&job.key!==conclusionTitle?job.key:'';
  return {brief,scoreText,fitText,nextAction,conclusionTitle,conclusionDetail};
}

function descriptionLines(text) {
  if(!text) return '<p class="hint">岗位说明未提供。</p>';
  let offset=0;
  return text.split('\n').map(line=>{
    const start=offset;
    offset+=[...line].length+1;
    const type=line.length<24&&/[：:]$/.test(line.trim())?' jd-heading':'';
    return `<p class="verbatim${type}" data-jd-start="${start}">${esc(line)}</p>`;
  }).join('');
}

function selectDetailPane(pane) {
  const detail=$('.job-detail');
  if(!detail) return;
  detail.dataset.reading=pane;
  for(const button of $$('[data-act^="detail-jump:"]',detail)) {
    button.setAttribute('aria-pressed',String(button.dataset.act==='detail-jump:'+pane));
  }
}

function clearEvidence() {
  for(const mark of $$('.job-detail mark.is-target')) mark.replaceWith(mark.textContent);
  for(const row of $$('.evidence-card.is-active')) {
    row.classList.remove('is-active');
    row.querySelector('button')?.setAttribute('aria-pressed','false');
  }
}

function locateEvidence(start,end,interactive=true) {
  const selected=$('[data-act="locate-evidence:'+start+':'+end+'"]');
  if(!selected) return;
  clearEvidence();
  selected.closest('.evidence-card').classList.add('is-active');
  selected.setAttribute('aria-pressed','true');
  if(interactive) selectDetailPane('jd');
  const jd=$('.job-detail .jd-body');
  if(!jd) return;
  let target;
  for(const line of $$('[data-jd-start]',jd)) {
    const raw=line.textContent;
    const offset=Number(line.dataset.jdStart);
    const chars=[...raw];
    const from=Math.max(0,start-offset),to=Math.min(chars.length,end-offset);
    if(from>=to) {
      if(line.querySelector('mark')) line.textContent=raw;
      continue;
    }
    const mark=document.createElement('mark');
    mark.className='is-target';
    mark.textContent=chars.slice(from,to).join('');
    line.replaceChildren(chars.slice(0,from).join(''),mark,chars.slice(to).join(''));
    target??=mark;
  }
  if(target&&interactive) {
    const guide=trackingGuide(), job=guide&&find(guide.job);
    const evaluation=job&&guideAnalysis(guide,job,productTasks,boot?.profile.version);
    target.tabIndex=-1;
    target.scrollIntoView({block:'center',behavior:evaluation?'instant':'auto'});
    target.focus({preventScroll:true});
    if(evaluation&&['board','evidence'].includes(guideState(guide))&&$('.job-detail').dataset.detail===job.id) {
      const quote=[...job.jd].slice(start,end).join('');
      const anchor=job.result.evidence.find(item=>item.start===start&&item.end===end&&item.quote===quote);
      const rect=target.getClientRects()[0];
      if(anchor&&rect&&rect.width>0&&rect.top>=0&&rect.bottom<=innerHeight
          &&target.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))) {
        guide.located={evaluation:job.result.id, start, end};
        save();
        if(canRedoGuideDecision(visibleGuide(),job)) {
          $('.detail-frame > .decision-bar').outerHTML=decisionButtons(job,route==='workbench');
        }
      }
    }
    syncGuide();
  }
}

function jobDetail(job,{expanded=false}={}) {
  const vm=buildDetailViewModel(job);
  const guideSampleJob=activeExperience==='ai'&&isGuideJob(job);
  const preset=presetCaseEvidence(activeExperience,job,currentContext());
  const presetEntries=preset?evidenceEntries(preset,job.jd):[];
  const result=job.kind==='product'&&!job.result?.historical?job.result:null;
  const origin=result?(result.provider==='live'?'实时 AI':result.provider==='simulated_transport'?'确定性模拟传输':'本地模拟'):job.evaluationContext&&!job.previousEvaluation?'预置评价':'';
  const hasVerifiedEvidence=presetEntries.length||result?.evidence?.length;
  const pay=result?.pay_interpretation;
  const payLabel=pay?.monthly_lower_yuan!=null&&pay.monthly_upper_yuan!=null
    ?esc((pay.monthly_lower_yuan/1000)+'–'+(pay.monthly_upper_yuan/1000)+'K/月'+(pay.salary_months?' · '+pay.salary_months+' 薪':''))
    :sal(job);
  const matches=result?.projection?.matches||[];
  const list=items=>`<ul>${items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>`;
  const running=productTasks.find(task=>task.kind==='evaluation'&&task.posting===job.id&&isActiveTask(task));
  const evidence=['editorial','adapted'].includes(job.kind)
    ?`来源类型：${esc(job.sourceKind||'历史岗位归档')}${job.revision?'；'+esc(job.revision):''}。`
    :'';
  return `<article class="job-detail${expanded?' is-expanded':''}" data-detail="${job.id}" data-reading="jd">
    <header class="detail-overview">
      <h1 class="role-title">${esc(job.title)}</h1>
      <div class="facts-line"><span class="company">${esc(job.company)}</span><strong>${payLabel}</strong>
        ${job.education||job.experience?`<span>${esc([job.education,job.experience].filter(Boolean).join(' · '))}</span>`:''}
        <span>${icon('pin',16)} ${esc(job.city||'地点未注明')}</span>
        ${job.payInference?`<span class="hint">月薪推断 ¥${job.payInference.lower_yuan}–${job.payInference.upper_yuan}</span>`:''}
        ${job.payNote?`<span class="hint">${esc(job.payNote)}</span>`:''}
        <span class="reader-origin">${guideSampleJob?'合成练习 · 模拟来源':`${originLabel(job)} · ${esc(sourceText(job))}`}</span>
      </div>
      <div class="detail-meta"><button type="button" class="btn subtle detail-progress" popovertarget="detail-progress">进度 · ${esc(states[job.state]||states.new)} ${icon('next',14)}</button><div id="detail-progress" popover class="detail-popover"><div class="actions">${!job.excluded?btn('先放着','defer:'+job.id,'secondary')+btn('移到排除清单','exclude:'+job.id,'secondary'): ''}<label class="detail-state">我的进度<select data-state="${job.id}">${opts(states,job.state)}</select></label></div></div></div>
      <div class="reader-extra">${job.demoFields?.length?`<details class="demo-disclosure"><summary>案例设定</summary><p>${esc(job.demoFields.join('、'))}</p></details>`:''}
      ${job.rule?`<p class="scope-note">命中排除 · ${scopeNames[job.rule.scope]} · ${esc(job.rule.reason)}</p>`:''}</div>
    </header>
    <nav class="detail-jumps" aria-label="岗位阅读">
      ${btn('岗位原文','detail-jump:jd','subtle','aria-pressed="true"')}
      ${btn('分析结果','detail-jump:analysis','subtle','aria-pressed="false"')}
    </nav>
    <div class="detail-body reader-spread"><section class="detail-jd" tabindex="0" aria-label="岗位原文">
      <div class="detail-section-head"><h3>岗位原文</h3></div>
      <div class="jd-body${guideSampleJob?' guide-sample-jd':''}">${descriptionLines(job.jd)}</div>
      ${evidenceFields(job)}
      ${evidence?`<p class="hint">${evidence}</p>`:''}
      ${job.inferredSkills?.length?`<p class="hint">案例补充技能（摘要未披露）：${job.inferredSkills.map(esc).join('、')}。</p>`:''}
      ${job.inferredTags?.length?`<p class="hint">案例标签（摘要未披露）：${job.inferredTags.map(esc).join('、')}。</p>`:''}
    </section>
    <section class="detail-analysis" aria-label="分析结果" tabindex="0">
      <div class="detail-section-head"><h3>分析结果</h3>${origin?`<span class="analysis-origin">${esc(origin)}</span>`:''}
        ${hasVerifiedEvidence?btn('查看原文证据','open-evidence','subtle'):''}</div>
      <div class="decision-reading">
        <div class="detail-advice"><span>行动建议</span>${stateBadge(job)}</div>
      ${vm.fitText||vm.scoreText?`<div class="analysis-metrics">
        ${vm.fitText?`<span class="fit-chip fit-mark is-assessed">${esc(vm.fitText.replace(/^ · /,''))}</span>`:''}
      </div>`:''}
      </div>
      ${vm.brief?`<div class="analysis-grid">
        ${result?(matches.length?`<section><h4>匹配求职资料</h4><p>${esc(matches.join('、'))}</p></section>`:''):
          vm.brief.strengths.length?`<section><h4>判断依据</h4>${list(vm.brief.strengths)}</section>`:''}
        ${vm.brief.gaps.length?`<section><h4>差距与风险</h4>${list(vm.brief.gaps)}</section>`:''}
        ${vm.brief.unclear.length?`<section><h4>待确认</h4>${list(vm.brief.unclear)}</section>`:''}
        ${result?.projection?.hints?.length?`<section><h4>参考提示</h4>${list(result.projection.hints)}</section>`:''}
      </div>`:vm.conclusionDetail&&job.cat!=='pending'?`<p class="analysis-summary">${esc(vm.conclusionDetail)}</p>`:''}
      ${vm.scoreText?`<div class="analysis-metrics detail-disclosure">
        <span class="score-chip">${esc(vm.scoreText)}</span>
        <button type="button" class="btn subtle metrics-help" popovertarget="detail-metrics">指标说明</button>
        <div id="detail-metrics" popover class="detail-popover"><p>${result
          ?'测试策略区间描述岗位书面信息的清晰度。适合程度对照个人条件，行动建议用于筛选。两项指标都不代表录用概率。'
          :job.kind==='experience'?'适合程度对照案例画像。分数区间为预置示意，行动建议用于筛选。两项指标都不代表录用概率。'
          :'岗位价值与适合程度分别描述机会质量和个人条件。行动建议用于筛选。两项指标都不代表录用概率。'}</p></div>
      </div>`:''}
      ${!job.excluded&&(running||vm.nextAction||job.kind==='product')?`<div class="actions analysis-actions">
        ${running?link('查看分析任务','analysis','secondary'):job.kind==='product'
          ?btn(vm.nextAction?(job.result?.historical?'重新分析':'运行单岗分析'):'重新分析','detail-analyse:'+job.id,vm.nextAction?'primary':'subtle')
          :btn(vm.nextAction.label,vm.nextAction.act,'secondary')}
        ${!running&&job.kind==='product'&&modelAvailable()?btn(modelActionLabel('分析'),'live-analyse:'+job.id,'secondary'):''}
        ${!running&&job.kind==='product'&&job.payInference&&job.result?.pay_interpretation?.monthly_basis!=='user_confirmed'
          ?btn('确认月薪口径并重评','confirm-monthly:'+job.id,'subtle'):''}
      </div>`:''}
    <div class="folds">
      ${presetEntries.length?`<section class="featured-evidence"><h4>${esc(preset.source)}</h4>${evidenceList(presetEntries,esc,presetEntries.slice(0,2))}</section>
        <details class="case-evidence"><summary>全部案例证据 · ${presetEntries.length} 条</summary>${evidenceList(presetEntries,esc,presetEntries.slice(2))}
        <p class="hint">虚构岗位原文 · 预置评价 · ${esc(preset.version)}</p></details>`:''}
      ${insight(result,esc,job.jd,2)}
      ${job.kind==='editorial'?`<details class="score-note"><summary>演示候选人画像</summary><p>${esc(exampleProfile)}</p></details>`:''}
      ${job.kind==='product'?`<div class="history-slot" data-history-slot="${esc(job.id)}">${productHistoryView(job)}</div>`:
        job.previousEvaluation||job.history?.length?`<details class="evaluation-history" data-history-id="${esc(job.id)}"><summary>历史评价 · ${job.previousEvaluation?1:job.history.length} 条</summary>
        ${job.previousEvaluation?historicEvaluation(job.previousEvaluation):job.history.map(h=>`<p>${esc(h.time)} · ${cats[h.cat]}${h.score==null?'':' · '+h.score+' 分'} · ${esc(h.evaluation||'本地演示记录')}</p>`).join('')}</details>`:''}
    </div></section></div>
  </article>`;
}
const presetPrice={economy:.02,balanced:.05,deep:.10}; const modelNames={economy:'快速浏览',balanced:'均衡分析',deep:'仔细分析'};const presetCost=(n,model)=>n*presetPrice[model];const cash=n=>'¥'+n.toFixed(2);
const scopeLabels={all:'全部待分析岗位',latest:'最近一次导入',filtered:'工作台当前筛选',manual:'手动选择'};
function eligibleJobs() {
  const locked=new Set(store.tasks.filter(t=>['running','paused','issue'].includes(t.status)).flatMap(t=>t.ids.slice(t.cursor)));
  for(const task of productTasks) if(task.kind==='evaluation'&&isActiveTask(task)) locked.add(task.posting);
  return all().filter(j=>!j.excluded&&(j.cat==='pending'||j.kind==='product'&&j.cat==='archive')&&!j.previousEvaluation&&!locked.has(j.id));
}
function selectedAnalysis(jobs) {
  if(analysisScope==='latest') return jobs.filter(j=>j.importBatch&&j.importBatch===store.latestImport);
  if(analysisScope==='filtered') {
    const included=new Set(boardScope(all()).map(j=>j.id));
    return jobs.filter(j=>included.has(j.id));
  }
  if(analysisScope==='manual') return jobs.filter(j=>analysisSelect.has(j.id));
  return jobs;
}

function usesSingleAnalysis(jobs,scope) {
  if(scope==='personal'||analysisScope==='local'||jobs.length&&jobs.every(job=>job.kind==='product')) return true;
  if(analysisScope!=='latest') return false;
  const latest=selectedAnalysis(jobs);
  return latest.length>0&&latest.every(job=>job.kind==='product');
}

function analysisSelection(jobs,scope) {
  const selected=selectedAnalysis(jobs);
  if(!usesSingleAnalysis(jobs,scope)) return selected;
  const pool=jobs.filter(job=>job.kind==='product');
  const chosen=pool.find(job=>analysisSelect.has(job.id));
  if(chosen) return [chosen];
  if(analysisScope==='latest') return selected.length===1?selected:[];
  return pool.length===1?pool:[];
}

function analysisProfileSource(profile) {
  if(!profile) return '';
  const fields=[
    profile.skills&&'技能 '+profile.skills, profile.years&&profile.years+' 年经验',
    profile.education, profile.min_monthly_yuan&&'月薪下限 '+profile.min_monthly_yuan/1000+'K',
    profile.dealbreakers, profile.stance==='selective'?'先核对条件':null,
  ].filter(Boolean);
  return `<p class="hint analysis-profile-source">当前求职资料 · ${esc(fields.join(' · ')||'尚未填写分析条件')}</p>`;
}

function analysis() {
  const jobs=eligibleJobs();
  const scope=activeScopeMode();
  const runtimeTasks=scope==='qa'?[]:productTasks.filter(task=>task.kind==='evaluation');
  const localTasks=scope==='qa'||scope==='experience'?store.tasks:[];
  const remoteFocus=runtimeTasks.find(task=>task.id===store.focusedTask);
  const focusedTask=remoteFocus||localTasks.find(task=>task.id===store.focusedTask);
  const historyTasks=localTasks.filter(task=>task!==focusedTask);
  const otherProductTasks=runtimeTasks.filter(task=>task!==remoteFocus);
  const emptyActions=link('前往发现与收藏','discover','secondary');
  if(!jobs.length&&!runtimeTasks.length&&!localTasks.length) return head('智能分析','',link('查看工作台','workbench','secondary'))+`
    <section class="panel"><div class="empty dossier-empty">
      <h2>暂无可分析岗位</h2>
      <div class="actions">${emptyActions}</div>
    </div></section>`;
  const productPool=jobs.filter(job=>job.kind==='product');
  const presetPool=jobs.filter(job=>job.kind!=='product');
  const singleMockContext=usesSingleAnalysis(jobs,scope);
  const selected=focusedTask&&singleMockContext?[]:analysisSelection(jobs,scope);
  const count=selected.length;
  const archived=activeExperience?all().filter(job=>!job.excluded&&job.previousEvaluation).length:0;
  const displayPool=singleMockContext?productPool:(productPool.length&&presetPool.length?presetPool:jobs);
  const matches=displayPool.filter(j=>match(j,aq)), pages=Math.max(1,Math.ceil(matches.length/10));
  analysisPg=Math.min(analysisPg,pages);
  const rows=matches.slice((analysisPg-1)*10,analysisPg*10);
  const remoteSelected=selected.filter(job=>job.kind==='product');
  const titleMap=new Map(all().map(j=>[j.id,j.title]));
  const taskRecords=[
    ...otherProductTasks.map(task=>({order:task.created,markup:productTask(task,esc,btn,titleMap.get(task.posting)||'',true)})),
    ...historyTasks.map(task=>({order:task.created||'2026-11-28',markup:taskCard(task)})),
  ].sort((a,b)=>b.order.localeCompare(a.order));

  const mockScopeOpts={latest:'最近一次导入',manual:'手动选择待分析岗位'};
  const modes={...mockScopeOpts,local:'手动导入 · 单岗模拟'};
  const availableScopeOpts=scope==='experience'?modes:singleMockContext?mockScopeOpts:scopeLabels;
  const activeScopeVal=Object.hasOwn(availableScopeOpts,analysisScope)?analysisScope:'manual';

  return head('智能分析',archived?`${archived} 条历史评价可在岗位详情查看。`:'',link('查看工作台','workbench','secondary'))+`
    <div class="split analysis-split analysis-flow ${singleMockContext?'single-job-analysis':''} ${focusedTask?'has-task':''} ${jobs.length?'has-candidates':''}">
      <section class="panel analysis-candidates">
        <header class="panel-title">
          <h2>${singleMockContext?'单岗分析':'选择分析岗位'}</h2>
          <div class="analysis-controls">${jobs.length?sel('analysis-scope','范围',availableScopeOpts,activeScopeVal):''}
          ${jobs.length&&(singleMockContext||analysisScope==='manual')?`<label class="searchbox"><span class="sr">搜索待分析岗位</span>${icon('search',18)}<input id="analysis-q" type="search" placeholder="搜索岗位" value="${esc(aq)}"></label>`:''}
          <p class="hint" id="analysis-match">${jobs.length?((singleMockContext||analysisScope==='manual')?matches.length+' 条可选':count+' 条待分析'):''}</p>
          </div>
        </header>
        <div class="panel-body">
          ${!jobs.length?`<div class="analysis-empty"><h3>暂无待分析岗位</h3><div class="actions">${emptyActions}</div></div>`
          :(singleMockContext||analysisScope==='manual')&&!matches.length?`<div class="analysis-empty"><h3>没有匹配岗位</h3>${btn('清除搜索','clear-analysis-search','secondary')}</div>`
          :singleMockContext?`
            <div class="analysis-list" role="radiogroup" aria-label="选择单条待分析岗位">${rows.map(j=>{
              const checked=selected.some(s=>s.id===j.id);
              return `<label class="analysis-row ${checked?'is-selected':''}"><input type="radio" name="analysis-single" data-analysis-single="${j.id}" ${checked?'checked':''}><span><strong>${esc(j.title)}</strong><small>${esc(j.company)} · ${esc(j.city||'地点未注明')}${j.cat==='archive'?' · 旧评价已归档':''}</small></span><span>${sal(j)}</span></label>`;
            }).join('')}</div>
            ${pages>1?`<footer class="pager">${btn('上一页','apage:-1','secondary',analysisPg===1?'disabled':'')}<span>${analysisPg} / ${pages}</span>${btn('下一页','apage:1','secondary',analysisPg===pages?'disabled':'')}</footer>`:''}`
          :analysisScope==='manual'?`
            <label class="check-line"><input type="checkbox" id="analysis-all" ${rows.length&&rows.every(j=>analysisSelect.has(j.id))?'checked':''} ${rows.length?'':'disabled'}><span>选择本页</span></label>
            <div class="analysis-list">${rows.map(j=>`<label class="analysis-row"><input type="checkbox" data-analysis="${j.id}" ${analysisSelect.has(j.id)?'checked':''}><span><strong>${esc(j.title)}</strong><small>${esc(j.company)} · ${esc(j.city||'地点未注明')}</small></span><span>${sal(j)}</span></label>`).join('')||'<p>没有可以选择的待分析岗位。</p>'}</div>
            ${pages>1?`<footer class="pager">${btn('上一页','apage:-1','secondary',analysisPg===1?'disabled':'')}<span>${analysisPg} / ${pages}</span>${btn('下一页','apage:1','secondary',analysisPg===pages?'disabled':'')}</footer>`:''}`
          :`<p class="hint">${count?'此范围有 '+count+' 条预置案例待分析岗位。':'此范围暂无待分析岗位。'}</p>`}
          ${!singleMockContext&&productPool.length&&presetPool.length?`<p class="hint">另有 ${productPool.length} 条手动导入岗位。切换至「手动导入 · 单岗模拟」。</p>`:''}
        </div>
      </section>
      ${jobs.length||focusedTask?`<aside class="panel quote analysis-confirm ${count||focusedTask?'is-ready':''}" id="confirm-selection" tabindex="-1">
        <div class="panel-title"><h2>${focusedTask?'本次分析':'确认分析'}</h2></div>
        <div class="panel-body">
          ${focusedTask?`${remoteFocus?productTask(focusedTask,esc,btn,titleMap.get(focusedTask.posting)||''):taskCard(focusedTask)}<div class="actions">${btn(remoteFocus?'选择其他岗位':'开始新分析','new-analysis','secondary')}</div>`:`
          ${singleMockContext?`<p class="analysis-picked">${count?esc(selected[0].title):'请选择一条岗位'}</p>${count?`<p class="analysis-posting">${esc(selected[0].company)} · ${sal(selected[0])}</p>`:''}`:`<p class="analysis-picked">${count?count+' 条岗位 · '+esc(scopeLabels[analysisScope]):'选择岗位后可运行案例演示'}</p>`}
          ${remoteSelected.length?analysisProfileSource(boot?.profile):''}
          ${count?`<p class="hint">${singleMockContext||remoteSelected.length?'本地模拟 · ¥0':'离线预置演示 · ¥0'}</p>`:''}
          ${estimate?`<p class="warning" role="alert">${esc(estimate)}</p>`:''}
          <div class="actions">
            ${btn(remoteSelected.length?'开始单岗分析':'开始案例演示','start-task','primary',count?'':'disabled')}
            ${remoteSelected.length===1&&modelAvailable()?btn(modelActionLabel('分析'),'start-live','secondary'):''}
            ${!singleMockContext&&analysisScope==='manual'&&count?btn('清除选择','clear-analysis','subtle'):''}
          </div>
          ${singleMockContext||remoteSelected.length?'':`<details class="advanced"><summary>演示中断选项</summary>
            <p>${modelNames[store.profile.model]} · 演示预算上限 ${cash(store.profile.budget)}（离线运行，费用 ¥0）。</p>
            <label class="check-line"><input type="checkbox" id="simulate-issue" ${analysisIssue?'checked':''}><span>演练中途停止</span></label>
          </details>`}`}
        </div>
      </aside>`:''}
    </div>
    ${count||focusedTask?`<a href="#confirm-selection" class="btn primary mobile-confirm" data-act="jump-quote">${focusedTask?'查看本次分析':'确认 '+count+' 条 · '+(remoteSelected.length?'单岗分析':'案例演示')}</a>`:''}
    ${taskRecords.length?`<section class="panel after analysis-history"><div class="panel-title"><h2>任务历史</h2></div>
      <div class="panel-body">${taskRecords.map(record=>record.markup).join('')}</div>
    </section>`:''}`;
}
function taskProgress(task) {
  const results=task.seed?task.cursor:task.loaded||0;
  const blocked=task.blocked||0;
  const changed=task.contextSkipped||0;
  const pending=task.cursor-results-blocked-changed;
  return task.cursor+' / '+task.ids.length+' 条已完成 · '+results+' 条预置评价'+(pending>0?' · '+pending+' 条待正式分析':'')+(blocked?' · '+blocked+' 条排除':'')+(changed?' · '+changed+' 条与预置评价条件不符':'');
}
function taskCard(task) {
  const status={running:'演示进行中',paused:'已暂停',done:'已完成',issue:'演练中断',cancelled:'已取消'};
  const result=task.cursor?btn('查看本批结果','task-results:'+task.id,'secondary'):'';
  const action={
    running:btn('暂停','pause:'+task.id,'secondary'),
    paused:btn('继续未完成岗位','resume:'+task.id,'primary'),
    issue:btn('恢复并继续','recover:'+task.id,'primary')+btn('仅重试未完成','retry:'+task.id,'secondary'),
    done:result,cancelled:result,
  }[task.status];
  const canCancel=['running','paused','issue'].includes(task.status);
  return `<article class="task" data-task="${task.id}" data-status="${task.status}">
    <div class="section-head"><h3>案例批量演示 · ${task.ids.length} 条</h3><span class="badge ${task.status==='done'?'go':task.status==='issue'?'check':'pending'}">${status[task.status]}</span></div>
    <p class="hint"><span class="task-count">${taskProgress(task)}</span> · ${scopeLabels[task.scope]||scopeLabels.manual}</p>
    ${canCancel?`<progress max="${task.ids.length}" value="${task.cursor}" aria-label="已分析岗位"></progress>`:''}
    ${task.status==='issue'?'<p class="warning">演示中断（演练）。已完成结果已保留，可继续处理剩余岗位。</p>':''}
    <div class="actions">${action}${canCancel?btn('取消剩余分析','cancel-task:'+task.id,'subtle'):''}</div>
  </article>`;
}

const profileFields=[
  ['direction','求职方向','例如：供应链计划、工业工程'],['city','工作城市','例如：广州、佛山'],
  ['salary','期望月薪','例如：16–22K/月'],['years','相关工作年限','例如：3'],
  ['education','最高学历','例如：本科'],['career','工作经历摘要','例如：生产计划工程师'],
  ['projects','项目经历摘要','例如：排程协同、工时改善'],['skills','常用技能','例如：Excel、SQL、排产'],
  ['dealbreakers','不可接受的条件','例如：不出差'],
];

function unifiedProfileSection() {
  const scope=activeScopeMode();
  const p=profileEdit?.values||boot?.profile||{...defaults,version:0,min_monthly_yuan:null,stance:'open',skills_complete:false};
  const facts=productFacts();
  const shownExp=experiences[activeExperience]?.profile;
  const education={'':'未填写','高中':'高中','大专':'大专','本科':'本科','硕士':'硕士','博士':'博士'};
  const travel={'':'无硬性限制','不出差':'不出差'};
  if(!Object.hasOwn(education,p.education)) education[p.education]=p.education;
  if(!Object.hasOwn(travel,p.dealbreakers)) travel[p.dealbreakers]=p.dealbreakers;
  return `<section class="panel product-profile career-profile">
    <div class="panel-title">
      <h2>求职偏好与背景</h2>
      ${scope==='experience'?'<p class="hint">用于本案例新导入岗位的模拟分析。沟通文案使用下方已核对的经历。</p>':''}
    </div>
    <form class="panel-body" data-form="mock-profile">
      <div class="guide-form-helper"></div>
      ${shownExp?btn('填入案例资料','case-profile','secondary'): ''}
      <div class="fields">
        <div class="full-span field-stack">
          <label>已确认技能（用顿号或逗号分隔）<input name="skills" maxlength="200" placeholder="例如：SQL、Excel、Python、生产计划" value="${esc(p.skills)}"></label>
          <label class="check-line"><input type="checkbox" name="skills_complete" ${p.skills_complete?'checked':''}><span>我的技能清单已完整</span></label>
          <p class="hint">未勾选时，JD 中出现未列出的技能会标为「待确认」，不会直接判为缺口。</p>
        </div>
        <label>经验年限（年）<input name="years" type="number" min="0" max="99" placeholder="例如：3" value="${esc(p.years)}"></label>
        ${scope==='personal'?`<div class="full-span field-stack">
          <label>职业资质<input name="qualifications" maxlength="200" value="${esc(p.qualifications||'')}"></label>
          <label class="check-line"><input type="checkbox" name="qualifications_complete" ${p.qualifications_complete?'checked':''}><span>我的资质清单已完整</span></label>
        </div>`:''}
        <label>最高学历<select name="education">${opts(education,p.education)}</select></label>
        <label>月薪下限（元）<input type="number" name="min_monthly_yuan" min="0" max="1000000" placeholder="例如：12000" value="${esc(p.min_monthly_yuan??'')}"></label>
        <label>出差偏好<select name="dealbreakers">${opts(travel,p.dealbreakers)}</select></label>
        <label>沟通偏好<select name="stance">${opts({open:'条件合适即可主动沟通',selective:'优先核对细节再沟通'},p.stance)}</select></label>
      </div>
      <details class="advanced">
        <summary>补充背景记录</summary>
        <p class="hint">意向城市仅用于提示，其他背景信息保留作记录。</p>
        <div class="fields" style="margin-top:10px">
          <label>求职方向<input name="direction" maxlength="200" placeholder="${esc(shownExp?.direction||'例如：生产计划、AI 应用')}" value="${esc(p.direction)}"></label>
          <label>意向城市<input name="city" maxlength="200" placeholder="${esc(shownExp?.city||'例如：苏州、杭州')}" value="${esc(p.city)}"></label>
          <label class="full-span">工作经历摘要<textarea name="career" rows="2" maxlength="200" placeholder="${esc(shownExp?.career||'简述核心工作背景')}">${esc(p.career)}</textarea></label>
          <label class="full-span">项目经历摘要<textarea name="projects" rows="2" maxlength="2000" placeholder="${esc(shownExp?.projects||'简述代表项目')}">${esc(p.projects)}</textarea></label>
        </div>
      </details>
      <div class="actions profile-save">
        <button type="submit" class="btn primary" ${boot?'':'disabled'}>保存资料</button>
        <span class="profile-save-status" role="status"></span>
      </div>
      <p class="profile-save-error" role="alert" hidden></p>
      <p class="profile-review-fields hint" hidden></p>
      ${btn('核对版本并继续编辑','profile-review','secondary','hidden')}
    </form>
  </section>
  <section class="panel experience-facts">
    <div class="panel-title">
      <h2>可用于沟通的经历</h2>
        <p class="hint">沟通文案只引用你勾选的已核对经历。${scope==='experience'?'示例经历为合成资料。':''}</p>
    </div>
    <div class="panel-body">
      ${facts.length?`<div class="fact-list">${facts.map(fact=>`<div class="fact-card">
        <div class="fact-card-text">${esc(fact.text)}${fact.synthetic?' <span class="badge pending">示例</span>':''}</div>
        <details class="fact-edit">
          <summary>编辑经历</summary>
          <form class="stack" data-form="mock-edit-fact" data-fact-id="${esc(fact.id)}" data-fact-version="${fact.version}">
            <label>核对后的经历<textarea name="text" rows="3" maxlength="600" required>${esc(fact.text)}</textarea></label>
            <label class="check-line"><input name="confirm" type="checkbox" required><span>已核对变更并允许引用</span></label>
            <button type="submit" class="btn primary">保存修改</button>
          </form>
        </details>
        ${btn('撤回','withdraw-fact:'+fact.id,'secondary')}
      </div>`).join('')}</div>`:'<p class="hint">还没有已确认的经历。</p>'}
      <form class="stack" data-form="mock-add-fact">
        <label>新增已核对经历<textarea name="text" rows="3" maxlength="600" required placeholder="例如：负责滚动排程与缺料跟踪，使用 SQL 核对库存日报。"></textarea></label>
        <label class="check-line"><input name="confirm" type="checkbox" required><span>我已核对经历内容，允许在沟通文案中引用</span></label>
        <div class="actions"><button type="submit" class="btn primary">保存经历</button>${btn('添加示例经历','mock-fact','secondary')}</div>
      </form>
      <details class="advanced" ${resumeLabel?'open':''}><summary>从本地 TXT 简历参考摘录</summary>
        <p class="hint">浏览器本地预览，不上传。</p>
        <label>选择 TXT 文件<input id="resume-file" type="file" accept=".txt,text/plain"></label>
        ${resumeLabel?`<p class="hint">${esc(resumeLabel)}</p>`:''}
        ${resumeFile?`<label>内容预览<textarea readonly rows="5">${esc(resumeFile)}</textarea></label>`:''}
      </details>
    </div>
  </section>`;
}

function qaProfileSection(isExperience=false) {
  const saved=store.profile;
  const shown={...saved,facts:saved.facts.join('\n'),...store.profileDraft};
  const longFields=new Set(['career','projects','skills']);
  return `<form data-form="profile" class="panel career-profile">
    ${isExperience?'<p class="hint">用于预置案例档案和沟通演示。既有预置评价使用原设定。</p>':'<div class="panel-title"><h2>QA 离线档案（仅归档测试）</h2></div>'}
    <div class="panel-body"><div class="fields">${profileFields.map(([key,label,placeholder])=>longFields.has(key)
      ?`<label class="full-span">${label}<textarea name="${key}" rows="3" maxlength="1600" placeholder="${placeholder}">${esc(shown[key])}</textarea></label>`
      :`<label>${label}<input name="${key}" value="${esc(shown[key])}" placeholder="${placeholder}" maxlength="160"></label>`).join('')}</div>
      <label class="full-span">可用于沟通的经历（每行一条）<textarea id="facts" name="facts" rows="4">${esc(shown.facts)}</textarea></label>
      <label class="check-line"><input type="checkbox" name="confirm"><span>我已核对上述经历，允许用于沟通演示</span></label>
      <div class="actions"><button class="btn ${isExperience?'secondary':'primary'}" type="submit">${isExperience?'保存预置档案':'保存求职资料'}</button></div>
    </div>
  </form>`;
}

function profile() {
  const scope=activeScopeMode();
  const saved=store.profile;
  const settings={...saved,...store.analysisSettingsDraft};
  const tabs=[['profile','职业档案'],['exclusions','排除规则'],['settings','模型与额度']];
  const tabbar=`<nav class="tabline profile-tabs" aria-label="资料分区">${tabs.map(([id,label])=>btn(label,'profile-tab:'+id,'tab',`aria-pressed="${profileTab===id}"`)).join('')}</nav>`;
  let body='';
  if(profileTab==='profile') {
    body=scope==='qa'?qaProfileSection():unifiedProfileSection();
  } else if(profileTab==='exclusions') {
    body=exclusionsPanel();
  } else {
    const b=boot?.budget?.workspace;
    const pct=b?Math.min(100,Math.round((b.spent+b.reserved)/b.limit*100)):0;
    body=`<div class="panel">
      <div class="panel-title"><h2>运行模式与额度</h2></div>
      <div class="panel-body">
        <dl class="mode-overview">
          <div><dt>运行模式</dt><dd>${boot?.model_consent?.mode==='simulated_transport'?'确定性模拟传输':boot?.model_consent?'实时 AI 可选 · 每次需同意':'本地模拟'}</dd></div>
          ${boot?.model_consent?`<div><dt>模型额度</dt><dd>${boot.model_consent.breaker?'已暂停，待核账':boot.model_consent.cooldown_until?'短暂冷却中，请稍后再试':'已占用 ¥'+(boot.model_consent.committed_micro/1e6).toFixed(4)+' / ¥'+boot.model_consent.total_micro/1e6}</dd></div>`:''}
          <div><dt>模拟额度占用</dt><dd>${b?pct+'%':'暂不可用'}</dd></div>
          <div><dt>实际费用</dt><dd>${boot?.model_consent?.mode==='live'?'以供应商账单为准':'¥0'}</dd></div>
        </dl>
        ${b?`<details class="advanced"><summary>高级诊断与模拟账本</summary>
          <div class="usage-meter">
            <div class="section-head"><strong>本地测试额度</strong><span>${pct}% 已占用</span></div>
            <progress max="${b.limit}" value="${b.spent+b.reserved}"></progress>
            <p class="hint">额度仅用于本地测试流控。</p>
          </div>
          <dl class="tech-dl">
            <div><dt>已结算单元</dt><dd>${b.spent} / ${b.limit} 模拟单元</dd></div>
            <div><dt>预留 / 待确认</dt><dd>预留 ${b.reserved} · 待确认 ${b.unknown}</dd></div>
            <div><dt>策略指纹</dt><dd>${esc(boot?.policy?.hash||'-')}</dd></div>
          </dl>
        </details>`:'<p class="hint">本地测试服务当前不可用。</p>'}
      </div>
    </div>
    ${scope==='qa'?`<div class="panel"><div class="panel-title"><h2>案例批量演示设置</h2></div>
      <form class="panel-body" data-form="analysis-settings">
        <div class="fields"><label>演示节奏<select name="model">${opts(modelNames,settings.model)}</select></label>
          <label>评分策略<select name="policy">${opts({general:'通用案例策略',cautious:'保守处理缺失信息'},settings.policy)}</select></label></div>
        <div class="actions"><button class="btn secondary" type="submit">保存演示设置</button></div>
      </form>
    </div>`:''}`;
  }
  return head('资料与设置',currentExperience?'体验档案 · '+currentExperience.person:'')+tabbar+`<div class="profile-pane dossier-profile" data-profile-pane="${profileTab}">${body}</div>`;
}

const communicationQueue=()=>all().filter(job=>!job.excluded&&job.state==='contact');
function draftNeedsReview(id=chatId) {
  if(find(id)?.kind==='product') return Boolean(productDraft?.posting===id&&productDraft.needs_review);
  return Boolean(store.drafts[id]&&store.draftEvidence[id]?.some(fact=>!store.profile.facts.includes(fact)));
}
function draftStatus() {
  if(find(chatId)?.kind==='product') return productDraftStatus();
  if(draftNeedsReview()) return '已确认经历有变更，请核对原草稿。';
  if(!chatInput.trim()) return '未生成';
  const source=store.draftOrigins?.[chatId];
  return source==='preset'?'案例演示草稿 · 已保存':source==='manual'?'人工编辑 · 已保存':'草稿已保存在本机';
}

function nextCommunicationJob() {
  const queue=communicationQueue();
  const index=queue.findIndex(job=>job.id===chatId);
  return index>=0?queue[index+1]:undefined;
}

function guideDraftAtEditor() {
  const guide=visibleGuide();
  return guide?.job===chatId&&route==='chat'&&guideState(guide)==='draft'?guide:null;
}

function guideDraftSelectionReceipt() {
  const guide=currentGuide();
  if(route!=='chat'||guide?.job!==chatId||guide.draft?.id!==productDraft?.id||
      !guide.draft||guide.draft.version!==productDraft.version) return null;
  const step=guideState(guide);
  if(!['draft-review','complete'].includes(step)) return null;
  return {reviewing:step==='draft-review'&&guide.mode==='open',selected:guide.draftFacts||[]};
}

function syncGuidedChat() {
  if(route!=='chat') return;
  const guide=guideDraftAtEditor();
  const receipt=guideDraftSelectionReceipt();
  const review=receipt?.reviewing;
  const facts=productFacts();
  const selection=guide?guideSelectedFacts(guide).map(fact=>fact.id):review?receipt.selected.filter(ref=>
    facts.some(fact=>fact.id===ref.id&&fact.version===ref.version)).map(ref=>ref.id):chatRefs;
  for(const input of $$('.chat-facts [data-fact]')) {
    input.checked=selection.includes(input.dataset.fact);
    input.disabled=Boolean(review);
  }
  const count=$('.chat-facts-count');
  if(count) count.textContent=review?'生成时选了 '+receipt.selected.length+' 条':
    (receipt?'下一稿已选 ':'已选 ')+selection.length+' 条';
  const needsFact=guide&&!guideHasSelectedFact(guide);
  const generate=$('.chat-actions [data-act=generate]');
  if(needsFact) generate?.setAttribute('aria-disabled','true');
  else generate?.removeAttribute('aria-disabled');
  const hint=$('.chat-fact-guidance');
  if(hint) {
    const text=receipt?(review?'这里回显生成时所选的有效经历，实际使用见「本稿引用」。':
      '本轮生成时选了 '+receipt.selected.length+' 条。本稿引用已保存，下一稿请按需要选择。'):
      needsFact?'先勾选一条合成经历，随后可以核对本稿引用。':
      '文案只引用勾选的已核对经历。'+(!guide&&!chatRefs.length?'未勾选时可生成通用问询。':'');
    if(hint.textContent!==text) hint.textContent=text;
  }
  const add=$('.guide-add-fact');
  if(add) add.hidden=!needsFact||productFacts().some(fact=>fact.synthetic);
}

function chatActionsMarkup() {
  const job=find(chatId), isProduct=job?.kind==='product', busy=isProduct&&Boolean(activeDraft(chatId));
  const next=nextCommunicationJob();
  const hasDraft=Boolean(chatInput.trim()), needsReview=draftNeedsReview();
  return (!hasDraft ? btn(busy?'生成中…':'生成沟通文案','generate','primary',busy?'disabled':'')
      +(!handWriting?btn('手写文案','hand-write','subtle',busy?'disabled':''):'')
    : `${btn(icon('copy',18)+' 复制文案','copy','primary',needsReview?'disabled':'')}
       ${next?btn('复制并下一条','copy-next','secondary',needsReview?'disabled':''):''}
       ${btn('重新生成','generate','subtle',busy?'disabled':'')}
       ${isProduct?btn('保存编辑','mock-save-draft','secondary',needsReview||busy?'disabled':''):''}
       <div class="chat-extra"><button class="btn subtle" id="chat-more" type="button" popovertarget="chat-extra-menu" aria-expanded="false">更多</button>
       <div class="chat-extra-menu" id="chat-extra-menu" popover>
         ${link('打开岗位详情','detail/'+job.id+'/chat','subtle')}
         ${next?btn('下一条','next-chat','subtle'):''}
       </div></div>`)
    +(isProduct&&modelAvailable()?btn(modelActionLabel('文案'),'live-draft','secondary',busy?'disabled':''):'')
    +(needsReview?btn(isProduct?'使用空草稿':'确认已核对草稿',isProduct?'fresh-draft':'review-draft','secondary'):'');
}

function chat(){
  const queue=communicationQueue();
  let job=find(chatId);
  if(job?.excluded) {
    return head('沟通助手')+`<section class="chat-empty"><div class="empty">
      <h2>当前岗位在排除名单中</h2>
      <div class="actions">${queue.length?btn('打开待沟通队列','chat-pick:'+queue[0].id,'primary'):''}${btn('管理排除名单','manage-exclusions','secondary')}${link('返回工作台','workbench','subtle')}</div>
    </div></section>`;
  }
  if((!job||(!chatDirect&&job.state!=='contact'))&&queue.length) {
    setChat(queue[0].id,false);
    job=find(chatId);
  }
  if(!job) {
    return head('沟通助手')+`<section class="dossier-empty chat-empty">${icon('chat',27)}<div>
      <h2>暂无待沟通岗位</h2><p>在工作台把岗位标为「待沟通」。</p>
      ${link('打开工作台 '+icon('next',17),'workbench','secondary')}</div></section>`;
  }

  const isProduct=job.kind==='product';
  const busy=isProduct&&Boolean(activeDraft(job.id));
  const facts=isProduct?productFacts():store.profile.facts.filter(Boolean).map(text=>({id:factId(text),text,version:1}));
  const needsReview=draftNeedsReview();
  const hasDraft=Boolean(chatInput.trim());
  const citedList=isProduct
    ?(productDraft?.posting===job.id?productDraft.cited:[])
    :(store.draftEvidence[job.id]||[]).map(text=>({text,version:''}));
  const direct=chatDirect&&job.state!=='contact';
  const reference=buildDetailViewModel(job);
  const actions=`<div class="chat-actions-row chat-actions">${chatActionsMarkup()}</div>`;

  return head('沟通助手')+`
    <div class="chat-layout writing-desk ${queue.length?'has-queue':''}">
      ${queue.length?`<section class="chat-queue-panel" id="chat-queue-panel" aria-labelledby="chat-queue-title">
        <h2 class="chat-queue-heading" id="chat-queue-title">待沟通 <span>${queue.length} 个岗位</span></h2>
        <div class="chat-queue" aria-label="待沟通岗位">${direct?`<div class="chat-direct-row"><strong>${esc(job.title)}</strong><small>临时编辑</small></div>`:''}${queue.map(item=>`<button type="button" class="chat-queue-item" data-act="chat-pick:${item.id}" aria-pressed="${item.id===chatId}">
          <strong>${esc(item.title)}</strong><small>${esc(item.company)}${item.city?' · '+esc(item.city):''}</small>
          ${store.drafts[item.id]||(item.kind==='product'&&productDraft?.posting===item.id&&productDraft.text)?'<span class="draft-tag">有草稿</span>':''}</button>`).join('')}</div>
      </section>`:''}
      <section class="chat-editor" data-posting="${esc(job.id)}">
        <header class="chat-job">
          <div><h2>${esc(job.title)}</h2><p>${esc([job.company,job.city].filter(Boolean).join(' · '))}</p></div>
          ${direct?`<div class="chat-direct-actions"><span class="status-chip">临时编辑 · 尚未加入队列</span>${btn('加入待沟通','chat-join:'+job.id,'secondary')}</div>`:''}
        </header>
        <div class="compose">
          <section class="chat-draft-stage" aria-label="草稿及引用核验">
          <div class="compose-editor" ${hasDraft||handWriting?'':'hidden'}><div class="compose-label"><label for="chat-text">沟通文案</label>
            <span class="badge ${needsReview?'check':hasDraft?'go':'pending'}" id="draft-status" role="status">${esc(draftStatus())}</span></div>
          <textarea rows="3" id="chat-text" maxlength="2500" ${busy?'readonly':''} placeholder="写下准备发给招聘方的文案。">${esc(chatInput)}</textarea><small class="draft-count">${[...chatInput].length} 字符</small></div>
          ${hasDraft?actions:''}
          ${hasDraft&&(citedList.length||productDraft?.provenance?.anchor)?`<details class="chat-cited"><summary>${productDraft?.edited?'原稿引用快照':'本稿引用'} · ${citedList.length} 条经历</summary>
            ${productDraft?.provenance?.anchor?.submitted_excerpt?`<blockquote>${esc(productDraft.provenance.anchor.submitted_excerpt)}</blockquote>`:''}
            ${citedList.map(item=>`<p>${esc(item.text)}${item.version?' · v'+item.version:''}</p>`).join('')}</details>`:hasDraft?'<p class="hint chat-cited-empty">本稿未引用经历</p>':''}
          </section>
          ${hasDraft&&isProduct&&productDraft?.posting===job.id&&productDraft?.provenance?.expression?.caution_notice
            ?`<p class="warning chat-caution-notice">${esc(productDraft.provenance.expression.caution_notice)}</p>`:''}
          ${hasDraft&&isProduct&&productDraft?.posting===job.id&&productDraft?.provenance?.expression?.uncited_reason
            ?`<p class="hint chat-uncited-reason">${esc(productDraft.provenance.expression.uncited_reason)}</p>`:''}
          ${hasDraft&&isProduct&&productDraft?.posting===job.id&&productDraft.previous_versions?.length
            ?`<details class="chat-cited"><summary>稿件历史 · 当前 v${productDraft.version}</summary>
              ${productDraft.previous_versions.map(item=>`<p><strong>v${item.version} · ${item.needs_review?'待复核':item.edited?'人工编辑':item.mode==='live'?'实时 AI 草稿':item.mode==='simulated_transport'?'确定性模拟传输':item.mode==='local-mock'?'本地确定性演示 · 零模型调用':'模拟草稿'}</strong><br>${esc(item.text)}
                ${item.cited.map(fact=>`<br>${esc(fact.text)} · v${fact.version}`).join('')}</p>`).join('')}</details>` : ''}
          <section class="chat-facts-box" aria-labelledby="chat-facts-title">
            <h3 id="chat-facts-title">可引用经历 <span class="hint chat-facts-count">已选 ${chatRefs.length} 条</span></h3>
            <p class="hint chat-fact-guidance"></p>
            <div class="chat-facts">
              ${facts.length?facts.map(fact=>`<label class="check-line"><input type="checkbox" data-fact="${fact.id}" ${fact.synthetic?'data-example-fact':''} ${chatRefs.includes(fact.id)?'checked':''}>
                <span>${esc(fact.text)}${fact.synthetic?' <span class="badge pending">合成示例</span>':''}</span></label>`).join('')
                :`<p class="hint">暂无已确认经历，将生成通用问询。</p>${isProduct?btn('添加示例经历','mock-fact','secondary'):link('填写经历','profile','secondary')}`}
              ${isProduct&&facts.length?btn('添加示例经历','mock-fact','secondary guide-add-fact','hidden'):''}
            </div>
          </section>
          ${hasDraft?'':actions}
        </div>
        <p class="chat-disclosure">复制不自动发送，也不改变岗位进度。</p>
      </section>
      <details class="chat-reference" data-section="岗位参考" ${matchMedia('(min-width: 1250px)').matches?'open':''}>
        <summary>岗位参考</summary>
        <div class="chat-reference-scroll">
          <dl class="reference-data"><div><dt>薪资</dt><dd>${sal(job)}</dd></div><div><dt>地点</dt><dd>${esc(job.city||'未注明')}</dd></div></dl>
          ${reference.brief?`${reference.brief.unclear.length?`<section><h3>建议确认</h3><ul>${reference.brief.unclear.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></section>`:''}
            ${reference.brief.gaps.length?`<section><h3>主要差距</h3><ul>${reference.brief.gaps.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></section>`:''}
            <details><summary>分析依据</summary><ul>${reference.brief.strengths.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>
            <small class="hint">${esc(reference.scoreText)}</small></details>`:'<p class="hint">暂无当前评价</p>'}
          <details class="reference-jd"><summary>岗位原文</summary><div class="jd-body">${descriptionLines(job.jd)}</div></details>
          ${link('打开岗位详情 '+icon('right',15),'detail/'+job.id+'/chat','subtle')}
        </div>
      </details>
    </div>`;
}

function setChat(id,direct=false) {
  handWriting=false;
  chatDirect=direct;
  chatId=id;
  chatInput=store.drafts[id]??'';
  if(find(id)?.kind==='product') {
    const cached=store.productDraftEdits?.[id];
    if(productDraft?.posting===id) chatInput=productDraftText(id);
    else {productDraft=null;chatInput=cached?.text??'';void loadProductDraft(id);}
  }
  chatRefs=[...(store.chatFacts?.[id]||[])].filter(ref=>find(id)?.kind==='product'?productFacts().some(fact=>fact.id===ref):store.profile.facts.some(fact=>factId(fact)===ref));
  spaceStates[store.mode]={...spaceStates[store.mode],chatId:id,chatDirect:direct};
  store.spaceStates=spaceStates;
  save();
}
function saveDraft() {
  if(!chatId) return;
  if(find(chatId)?.kind==='product') {
    const edits=store.productDraftEdits??={};
    const prior=edits[chatId];
    edits[chatId]={text:chatInput,baseId:prior?.baseId??productDraft?.id??null,baseVersion:prior?.baseVersion??productDraft?.version??0};
    save();updateProductDraftStatus();return;
  }
  if(chatInput.trim()) {
    store.drafts[chatId]=chatInput;
    store.draftEvidence[chatId]??=[];
    (store.draftOrigins??={})[chatId]??='manual';
  } else {
    delete store.drafts[chatId];
    delete store.draftEvidence[chatId];
    delete store.draftOrigins?.[chatId];
  }
  if(chatRefs.length) store.chatFacts[chatId]=[...chatRefs];
  else delete store.chatFacts[chatId];
  const hasDraft=Boolean(chatInput.trim());
  const actionsWrap=$('.chat-editor .chat-actions');
  if(actionsWrap&&(Boolean($('[data-act=copy]',actionsWrap))!==hasDraft)) {
    actionsWrap.innerHTML=chatActionsMarkup();
  }
  for(const button of $$('.chat-editor [data-act=copy],.chat-editor [data-act=copy-next]')) button.disabled=!hasDraft||draftNeedsReview();
  if(save()&&$('#draft-status')) $('#draft-status').textContent=draftStatus();
}

function qaPanel() {
  const current=activeScopeMode()==='qa'?store.mode:'personal';
  return head('QA 隔离数据集入口','仅用于回归与压力测试，不出现在普通导航与设置中。',btn('返回个人工作区','qa-exit','secondary'))+`
    <section class="panel"><div class="panel-title"><h2>选择测试数据集</h2><p class="hint">切换到 QA 数据集后，工作台仅加载该数据集（严格隔离个人后端数据）。</p></div>
    <div class="panel-body"><div class="actions">
      ${Object.entries(qaDatasetModes).map(([id,label])=>btn(label,'qa-switch:'+id,id===current?'primary':'secondary')).join('')}
    </div></div></section>`;
}

function navigate(to){location.hash=to;}
const openSections={...store.openSections};
let renderedRoute='';

function currentGuide() {
  return activeExperience==='tutorial'&&route!=='qa'&&activeScopeMode()==='experience'&&boot?.workspace_id&&
    store.guide?.workspace===boot.workspace_id&&sampleFor(store.guide.sampleVersion) ? store.guide:null;
}
function trackingGuide() {
  const guide=currentGuide();
  return guide?.mode!=='closed'?guide:null;
}
function visibleGuide() {
  const guide=currentGuide();
  return guide?.mode==='open'?guide:null;
}
function guideState(guide) {
  const job=find(guide.job);
  if(guide.decision&&(job?.state!=='contact'||job.excluded)) {
    delete guide.decision;
    delete guide.draft;
    delete guide.draftTask;
    save();
  }
  const step=guideStep(guide,job,productTasks,productFacts(),boot?.profile.version);
  if(step==='complete'&&(guide.draftReviewed?.id!==guide.draft.id||
    guide.draftReviewed.version!==guide.draft.version)) return 'draft-review';
  return step;
}
function existingGuideJob(guide) {
  return productRows.find(job=>isGuideJob(job,guide.sampleVersion));
}
function guideCanReplay(guide) {
  return guide.completed||guide.ended||guideState(guide)==='complete';
}
function canRedoGuideDecision(guide,job) {
  if(!guide||guide.job!==job?.id||job.kind!=='product'||job.excluded||
     !['contact','skipped','deferred'].includes(job.state)) return false;
  const evaluation=guideAnalysis(guide,job,productTasks,boot?.profile.version);
  return Boolean(evaluation&&guide.board?.evaluation===evaluation.id&&
    guide.located?.evaluation===evaluation.id&&guide.decision!==evaluation.id);
}
async function redoGuideDecision(guide, previous) {
  const job=find(previous.id);
  if(sending||visibleGuide()!==guide||!canRedoGuideDecision(guide,job)||
     job.revision!==previous.revision||job.state!==previous.state||
     $('.job-detail')?.dataset.detail!==job.id) return;
  sending=true;
  try {
    const updated=await changeProductState(job,{state:'new'});
    if(visibleGuide()!==guide) return;
    renderAtPosition();
    const {start,end}=guide.located;
    locateEvidence(start,end);
    syncGuide();
    if(updated) say('仅本练习岗位已恢复为未处理。请重新作决定。');
  } finally {sending=false;}
}
function guideProfileSummary(profile) {
  return [profile.skills?'技能 '+profile.skills:'技能未填',profile.years?profile.years+' 年经验':'年限未填',
    profile.education||'学历未填',profile.min_monthly_yuan?'月薪下限 '+(profile.min_monthly_yuan/1000)+'K':'薪资下限未填',
    profile.dealbreakers||'无出差硬性限制',profile.stance==='selective'?'倾向先核对条件':'条件合适即可沟通',
    profile.skills_complete?'技能清单已标记完整':'技能清单未标记完整'].join('，');
}
function guideProfileChoice() {
  const profile=boot.profile;
  const existing=hasGuideProfile(profile);
  return `<div class="guide-choice">
    ${existing?btn('沿用现有资料','guide-profile:keep','secondary'):''}
    ${!existing||!isExampleProfile(profile)?`<details class="guide-profile-alternative" ${!existing&&!profileEdit?'open':''}>
      <summary>${existing?'改用示例资料':'使用示例资料'}</summary>
      ${existing?`<p>当前资料 · ${esc(guideProfileSummary(profile))}。</p>`:''}
      <p data-guide-sample-preview>示例资料 · ${esc(guideProfileSummary(GUIDE_PROFILE))}。</p>
      ${existing?'<p class="hint">保存变更后，旧评价可能归档。已核对经历会保留。</p>':''}
      ${btn('载入示例资料','guide-profile:fill','primary')}
    </details>`:''}
  </div>`;
}
async function confirmGuideProfile(guide) {
  if(sending||profileChecking||profileEdit||route!=='profile'||profileTab!=='profile'||
      !visibleGuide()||guideState(guide)!=='profile'||!hasGuideProfile(boot.profile)) return;
  const version=boot.profile.version;
  profileChecking=true;
  profileError='';
  syncGuide();
  try {
    const latest=await api.request('/bootstrap');
    if(latest.profile.version!==version) {
      boot.profile=latest.profile;
      profileError='资料版本已更新。请核对最新内容，再选择沿用或修改。';
      if(!profileEdit&&route==='profile') renderAtPosition();
      return;
    }
    if(trackingGuide()!==guide||profileEdit) return;
    profileFeedback='已确认沿用';
    acknowledgeGuideProfile(guide);
    continueGuideImport(guide);
  } catch(error) {
    profileError=error.status?error.message:'暂时无法确认当前版本，请重试。';
  } finally {
    profileChecking=false;
    syncGuide();
  }
}
function acknowledgeGuideProfile(guide) {
  guide.profileVersion=boot.profile.version;
  for(const key of ['evaluationTask','board','located','decision','draftTask','draft','checkedFacts','checkedFactVersions','draftFacts']) delete guide[key];
  save();
}
async function fillGuideProfile(replace=false) {
  const guide=visibleGuide(), form=$('.product-profile [data-form=mock-profile]');
  if(!guide||!form||profileSaving||profileChecking||guideState(guide)!=='profile') return;
  if(profileEdit&&!replace&&Object.entries(GUIDE_PROFILE).some(([key,value])=>
    profileEdit.values[key]!==profileEdit.base[key]&&profileEdit.values[key]!==value)) {
    confirmAction('替换这些未保存的字段？','示例会填入上面列出的字段。其他编辑会保留，核对后可保存。',()=>fillGuideProfile(true));
    return;
  }
  for(const [key,value] of Object.entries(GUIDE_PROFILE)) {
    const input=form.elements.namedItem(key);
    if(input.type==='checkbox') input.checked=value;
    else input.value=value;
  }
  recordProfileEdit(form);
  const alternatives=$('.guide-profile-alternative',form);
  if(alternatives) alternatives.open=false;
  await saveProductProfile(form);
}

function continueGuideImport(guide) {
  if(visibleGuide()!==guide||route!=='profile') return;
  importTab='manual';importMode='paste';
  navigate('discover');
}

async function recordGuideDraft(task) {
  const guide=trackingGuide();
  if(!guide||!task||task.id!==guide.draftTask||task.status!=='done'||guideState(guide)!=='draft') return;
  const {drafts}=await api.request('/postings/'+guide.job+'/drafts');
  if(trackingGuide()!==guide||task.id!==guide.draftTask||guideState(guide)!=='draft') return;
  const draft=drafts.find(item=>item.id===task.result);
  const cited=verifiedGuideDraft(guide,task,draft,productFacts());
  if(!cited?.length) {
    guide.draftIssue=true;
  } else {
    delete guide.draftIssue;
    guide.draft={task:task.id,id:draft.id,version:draft.version,evaluation:guide.decision,cited};
  }
  save();
  syncGuide();
}
async function reconcileGuideDraft() {
  const guide=trackingGuide();
  if(!guide?.draftTask||guide.draft||guideState(guide)!=='draft') return;
  const task=productTasks.find(task=>task.id===guide.draftTask)||await api.request('/evaluation-tasks/'+guide.draftTask);
  if(trackingGuide()===guide) await recordGuideDraft(task);
}

function guideImportDuplicate(guide) {
  if(productPreview?.quick) return false;
  const existing=existingGuideJob(guide);
  return existing&&!existing.excluded&&productPreview?.rows.some(item=>item.match_id===existing.id&&
    ['same_record','same_jd'].includes(item.status)&&isGuidePreviewRow(item,guide));
}

function guideView(guide) {
  const step=guideState(guide), id=guide.job, job=find(id);
  const manual=route==='discover'&&importTab==='manual';
  const reader=Boolean(id&&$('.job-detail')?.dataset.detail===id);
  const chatReady=route==='chat'&&chatId===id;
  const target=selector=>$$(selector).find(el=>el.getClientRects().length&&!el.disabled&&
    el.getAttribute('aria-disabled')!=='true'&&!el.closest('[inert]')&&getComputedStyle(el).visibility==='visible');
  const stage=(position,instruction,label,control,command='focus',extra={})=>
    ({position,instruction,label,control,command,...extra});
  const navigation=name=>target(`.rail [data-nav="${name}"], .mobile-nav [data-nav="${name}"]`);
  const existing=existingGuideJob(guide);
  const excluded=job?.excluded?job:!id&&existing?.excluded?existing:null;

  if(step==='profile') {
    if(route!=='profile'||profileTab!=='profile') {
      const tab=route==='profile'?target('[data-act="profile-tab:profile"]'):navigation('profile');
      return stage(0,'职业档案将用于核对岗位条件。','打开职业档案',tab,'profile');
    }
    if(profileSaving||profileChecking) return stage(0,profileSaving?'正在保存分析资料。':'正在核对当前档案版本。',null,
      null,'wait');
    if(profileReview) return stage(0,'合并当前编辑与最新版本后，可以再次保存。','核对版本并继续编辑',target('[data-act=profile-review]'));
    if(profileEdit) return stage(0,profileError||'核对已填字段，分析将使用实际保存的这份资料。','核对并保存资料',target('.product-profile button[type=submit]'));
    const sample=target('.guide-profile-alternative[open] [data-act="guide-profile:fill"]');
    if(sample) return stage(0,'载入下方虚构档案，系统就能核对岗位门槛。仅保存到体验工作区。','载入示例资料',sample);
    if(hasGuideProfile(boot.profile)) {
      return stage(0,'这份档案会用来核对新岗位。也可以修改后保存。','沿用现有资料',target('[data-act="guide-profile:keep"]'));
    }
    return stage(0,'展开示例，先看分析会使用哪些求职条件。','查看示例资料',target('.guide-profile-alternative summary'));
  }
  if(step==='recover'||(step==='import'&&excluded)) {
    const restore=excluded&&target('[data-act="restore:'+excluded.id+'"]');
    if(restore) return stage(step==='import'?1:2,'练习岗位已排除，解除后可继续。','查看恢复操作',restore);
    if(excluded) return stage(step==='import'?1:2,'练习岗位已排除，解除后可继续。','查看排除名单',null,'exclusions');
    return stage(2,'当前练习岗位已不可用。','重开练习',null,'guide-abandon');
  }
  if(step==='import') {
    const receipt=profileFeedback==='已保存'?'资料已保存':'分析资料已确认';
    if(!manual||(importMode!=='paste'&&!productPreview)) {
      const control=route!=='discover'?navigation('discover'):
        target(manual?'[data-act="import-mode:paste"]':'[data-act="discovery-tab:manual"]');
      return stage(1,'从发现页导入原文，入库后可在工作台继续处理。','去导入岗位',control,'import',{receipt});
    }
    if(productPreview||importReview.length) {
      const reuse=target('[data-act=guide-reuse]');
      if(guideImportDuplicate(guide)&&reuse) {
        return stage(1,'查到同一份练习，可复用原岗位版本。','复用练习岗位',reuse,'guide-reuse');
      }
      const commit=target('[data-product-analyse]');
      if(commit) return stage(1,'先核对信息和查重结果，再把这一版本送去分析。','导入并去分析',commit);
      const edit=target('[data-act=clear-import-review]');
      return stage(1,'请检查查重结论，必要时返回修改原文。','查看核对结果',
        target('.discovery-review button:not([disabled])')||edit);
    }
    if(sending) return stage(1,'正在核对岗位原文与重复记录。',null,null,'wait');
    if(importText.trim()===guideSample(guide)) {
      return stage(1,importError||'先检查岗位原文与重复记录，再确认入库。','检查岗位',target('[data-act=prepare-import]'),'prepare-import');
    }
    return stage(1,'先拿一份虚构招聘原文查重，再决定是否入库。','用虚构岗位查重',target('[data-act=guide-sample]'),'guide-sample');
  }
  if(step==='wait') {
    return stage(2,'正在抽取岗位条件，并按已保存的档案核对匹配和门槛。',route==='analysis'?null:'查看分析任务',
      route==='analysis'?null:target('.job-detail .analysis-actions a[href="#analysis"]'),route==='analysis'?'wait':'task');
  }
  if(step==='analysis') {
    const prior=productTasks.find(item=>item.id===guide.evaluationTask);
    const retry=prior&&!isActiveTask(prior)&&prior.status!=='done';
    const instruction=retry?(prior.status==='cancelled'?'分析已取消。选中练习岗位后可以重试。':'这次分析未完成，可以重试。'):
      estimate||'用刚保存的资料核对岗位条件。本轮使用本地确定性分析。';
    const candidate=route==='analysis'&&target('[data-analysis-single="'+id+'"]');
    const start=route==='analysis'&&target('.analysis-confirm [data-act=start-task]');
    const rerun=reader&&target('[data-act="detail-analyse:'+id+'"]');
    const receipt=retry?'':'岗位已入库';
    if(candidate||rerun) {
      const action=candidate?.checked&&start||rerun;
      return stage(2,instruction,action?'开始这条岗位的单岗分析':'选择刚导入的岗位',action||candidate,'focus',{receipt});
    }
    const tab=reader&&target('[data-act="detail-jump:analysis"]');
    if(tab) return stage(2,instruction,'打开分析结果，再运行本轮分析',tab,'focus',{receipt});
    return stage(2,instruction,'去分析该岗位',null,'analysis',{receipt});
  }
  if(step==='board') {
    if(route!=='workbench') {
      const boardLink=(route==='analysis'&&target('main a[href="#workbench"]'))||navigation('workbench');
      return stage(3,'在工作台对照适合度、AI 建议和自己的进度。','去工作台看结果',boardLink,'board',{receipt:'分析已保存'});
    }
    const row=!$('.detail-frame')&&target('.job-row[data-job="'+id+'"] .job-name');
    const back=target('.peek-head [data-act=close-peek]');
    if(row) return stage(3,'这就是刚分析的记录。打开它，看看判断依据。','打开这条练习岗位',row);
    if(back) return stage(3,'先回到列表，再打开同一条岗位。','返回岗位列表',back,'close-peek');
    return stage(3,'当前筛选没有显示该岗位，可临时按名称查找。','查找练习岗位',null,'guide-board-find');
  }
  if(step==='evidence') {
    const control=reader&&target('.featured-evidence [data-evidence-start], .detail-analysis [data-evidence-start]');
    const tab=reader&&target('[data-act="detail-jump:analysis"]');
    const open=reader&&target('[data-act=open-evidence]');
    if(control) return stage(3,'先看行动建议与个人匹配，再用「定位原文」查判断依据。','定位原文',control);
    if(tab||open) return stage(3,'找到分析使用的原文证据。','打开分析结果',tab||open);
    return stage(3,'在练习岗位核对支持判断的原文。','回到练习岗位',null,'detail');
  }
  if(step==='decision') {
    const cautious=['hold','skip','pending'].includes(job.cat);
    const redo=canRedoGuideDecision(guide,job);
    if(redo) {
      const reset=reader&&target('[data-act=guide-redo-decision]');
      return stage(3,'可重做这一条合成岗位的决定。保留原决定会结束本轮。',reset?'重做本岗决定':'回到练习岗位',
        reset,reset?'focus':'detail',{receipt:'已定位原文',secondary:btn('保留原决定','guide-end-practice','subtle')});
    }
    const control=reader&&target('[data-act="decision:contact:'+id+'"]');
    const instruction=cautious?'建议仍有保留。核对后可选择待沟通、略过或稍后决定。':
      '愿意进一步了解？标为待沟通，就可以用核对过的经历准备草稿。';
    return stage(3,instruction,control?'决定是否继续沟通':'回到练习岗位',control,
      control?'focus':'detail',{receipt:'已定位原文',secondary:btn('稍后决定','guide-end-practice','subtle')});
  }
  if(step==='draft') {
    const checked=guideHasSelectedFact(guide);
    const generating=chatReady&&activeDraft(id);
    const prior=productTasks.find(task=>task.id===guide.draftTask);
    if(!chatReady) {
      const prepare=reader&&target('.detail-frame > .decision-bar [data-act="to-chat:'+id+'"]');
      const pick=route==='chat'&&target('.chat-queue [data-act="chat-pick:'+id+'"]');
      return stage(4,prepare?'点击该岗位的「准备文案」，在沟通助手选择可用经历。':'打开已入队的练习岗位，再选择可用经历。',
        prepare?'准备文案':pick?'打开刚入队的岗位':'去沟通助手',
        prepare||pick,'chat',{receipt:'已加入待沟通队列'});
    }
    if(generating) return stage(4,'正在使用你勾选的经历生成模拟文案。',null,null,'wait');
    const fact=target('.chat-facts [data-example-fact]:not(:checked)')||target('.chat-facts [data-example-fact]');
    if(!checked) {
      const instruction=guideDraftError||'先勾选一条已核对的合成经历，生成后可查本稿引用。';
      return stage(4,instruction,fact?'勾选你愿意引用的一条经历':'添加可用的示例经历',fact||target('.chat-facts [data-act=mock-fact]'));
    }
    const instruction=guideDraftError||(prior&&['failed','cancelled','interrupted'].includes(prior.status)
      ?'生成未完成，保留所选经历后可重试。'
      :guide.draftIssue?'本稿没有可核对的引用，请重新生成。':'将所选经历带入文案，随后核对实际用了哪条。');
    return stage(4,instruction,chatInput.trim()?'重新生成并保留引用':'生成沟通文案',target('.chat-actions [data-act=generate]'));
  }
  if(step==='draft-review') {
    const citation=chatReady&&guide.draft.id===productDraft?.id&&guide.draft.version===productDraft.version&&
      target('.chat-cited > summary');
    const pick=!chatReady&&route==='chat'&&target('.chat-queue [data-act="chat-pick:'+id+'"]');
    if(chatReady&&!citation&&guideDraftReadFailure===guide) {
      return stage(4,'文案已生成。读取没有完成，可以重试。','重试读取本稿',null,'guide-read-draft');
    }
    const instruction=chatReady&&!citation?'正在读取本轮文案与实际引用。':'打开「本稿引用」，核对模拟文案实际用了哪条经历。';
    return stage(4,instruction,citation?'核对本稿引用':chatReady?null:'回到这份文案',
      citation||pick,citation?'focus':chatReady?'wait':'chat',{receipt:'文案已生成'});
  }
  return stage(5,'本轮资料、分析、原文核对与草稿已经保存。','查看本轮成果',null,'tutorial-finale');
}

function guideSelectedFacts(guide) {
  return productFacts().filter(fact=>guide.checkedFacts?.includes(fact.id)&&
    guide.checkedFactVersions?.[fact.id]===fact.version);
}

function guideHasSelectedFact(guide) {
  return guideSelectedFacts(guide).some(fact=>fact.synthetic);
}

function acknowledgeGuideCitation() {
  const guide=visibleGuide();
  if(!guide||guideState(guide)!=='draft-review'||route!=='chat'||chatId!==guide.job||
    productDraft?.id!==guide.draft.id||productDraft.version!==guide.draft.version) return;
  guide.draftReviewed={id:productDraft.id,version:productDraft.version};
  guide.completed=true;
  save();
  syncGuide();
}


async function followGuide(guide, value) {
  const {command,control}=guideView(guide);
  if($('dialog[open]')) return;
  const next=value==='detail'?'detail':command;
  const id=guide.job;
  switch(next) {
    case 'focus':
      if(!revealGuideTarget(control)) syncGuide();
      break;
    case 'profile':
      profileTab='profile';
      if(route==='profile') renderAtPosition();else navigate('profile');
      break;
    case 'import':
      importTab='manual';importMode='paste';
      if(route==='discover') renderAtPosition();else navigate('discover');
      break;
    case 'analysis': {
      const job=find(id);
      if(job?.result&&!job.result.historical) {
        navigate('detail/'+id+'/analysis');
      } else if(job) {
        store.focusedTask='';analysisScope='local';analysisSelect=new Set();aq=job.title;analysisPg=1;estimate='';
        if(route==='analysis') renderAtPosition();else navigate('analysis');
      }
      break;
    }
    case 'task':
      store.focusedTask=guide.evaluationTask;
      if(route==='analysis') {
        renderAtPosition();
        revealGuideTarget($('#confirm-selection'));
      } else navigate('analysis');
      break;
    case 'board':
      peek='';navigate('workbench');
      break;
    case 'detail':
      navigate('detail/'+id+'/workbench');
      break;
    case 'exclusions': await act('manage-exclusions');break;
    case 'chat': await act('to-chat:'+id);break;
    default: if(next) await act(next);
  }
}

const guideLabels=['求职资料','导入岗位','智能分析','筛选与证据','准备沟通'];
const guideDescriptions=['保存求职偏好与背景','粘贴、查重并确认岗位原文','核对条件、规则与判断','定位原句并记录你的决定','勾选经历、起草并核验引用'];

function showTutorialOpening() {
  if($('dialog[open]')||!boot||activeExperience!=='tutorial') return;
  const existing=currentGuide();
  const steps=guideLabels.map((name,i)=>`<li><span>0${i+1}</span><strong>${name}</strong><small>${guideDescriptions[i]}</small></li>`).join('');
  const modal=paper=paperDialog('从一份岗位，走完求职五步',
    `<p>用合成资料判断一份制造 AI 岗位，再准备首轮沟通。</p>
    <ol class="tutorial-opening-steps">${steps}</ol><p class="hint">本地确定性演示 · 零外部模型调用 · ¥0</p>`,
    `${btn('开始第 1 步','tutorial-begin','primary')}${existing?btn('继续本轮','tutorial-resume','secondary'):''}
    <button class="btn subtle" type="button" data-paper-close>关闭</button>`);
  modal.dialog.querySelector('[data-act=tutorial-begin]').addEventListener('click',async()=>{
    if(sending) return;
    sending=true;
    modal.setBusy(true);
    const button=modal.dialog.querySelector('[data-act=tutorial-begin]');
    button.textContent='正在准备…';
    try {
      // Check tab/session storage before changing the server-side generation.
      sessionStorage.setItem('jobpilot.tutorial.next','');
      const next=await api.request('/tutorial/reset','POST',{workspace_id:boot.workspace_id});
      if(!modal.dialog.isConnected||leavingWorkspace) return;
      localStorage.removeItem(storageKey);
      sessionStorage.setItem('jobpilot.tutorial.next',next.workspace_id);
      modal.setBusy(false);
      await modal.dismiss(()=>{
        leavingWorkspace=true;
        api.close();
        history.replaceState(history.state,'',workspaceURL(location.href,'tutorial','profile'));
        location.reload();
      });
    } catch(error) {
      modal.setBusy(false);
      button.textContent='开始第 1 步';
      modal.showError(error.status?error.message:'开启未确认。可重试，或刷新后重新进入。');
    } finally {sending=false;}
  });
  modal.dialog.querySelector('[data-act=tutorial-resume]')?.addEventListener('click',()=>{
    void modal.dismiss(()=>{
      existing.mode='open';
      save();
      navigate(store.lastRoute||'profile');
      syncGuide();
    });
  });
}

function showTutorialFinale(guide) {
  if(!guide||guideState(guide)!=='complete'||$('dialog[open]')) return;
  const job=find(guide.job);
  const draft=productDraft;
  if(!job||draft?.id!==guide.draft.id||draft.version!==guide.draft.version||draft.needs_review) {
    say('请回到本轮草稿重新核对。');
    return;
  }
  const ev=job.result;
  const modal=paper=paperDialog('本轮求职档案已整理',
    `<p>${esc(job.title)} · ${esc(job.company)}</p>
    <dl class="tutorial-results">
      <div><dt>策略参考区间</dt><dd>${esc(ev.lower)}–${esc(ev.upper)}</dd><small>岗位信息清晰度与可评估性</small></div>
      <div><dt>你的决定</dt><dd>${esc(states[job.state]||'待沟通')}</dd></div>
      <div><dt>本轮草稿</dt><dd>${[...draft.text].length} 字 · ${draft.cited.length} 条经历</dd></div>
    </dl><blockquote class="tutorial-quote">${esc(draft.text)}</blockquote><p class="hint">本地确定性演示 · 草稿已保存，尚未发送</p>`,
    `${btn('返回我的工作区','tutorial-leave','primary')}${btn('重新体验','tutorial-replay','secondary')}
     <button class="btn subtle" type="button" data-paper-close>返回草稿</button>`);
  modal.dialog.querySelector('[data-act=tutorial-leave]').addEventListener('click',()=>{
    void modal.dismiss(()=>switchExperience(''));
  });
  modal.dialog.querySelector('[data-act=tutorial-replay]').addEventListener('click',()=>{
    void modal.dismiss(()=>showTutorialOpening());
  });
}

function syncEvidenceSpotlight(model) {
  if(!model) {
    if(evidenceSpotlight?.model) evidenceSpotlight.hide();
    return;
  }
  if(!evidenceSpotlight) evidenceSpotlight=new SpotlightEngine(document.body,document.body);
  evidenceSpotlight.update(model);
}

function restoreGuideBoard() {
  if(!guideBoardRestore) return false;
  ({filter,pg,peek,boardY,select,peekExpanded,boardScrollMemory}=guideBoardRestore);
  guideBoardRestore=null;
  return true;
}
function startGuide(sample) {
  restoreGuideBoard();
  guideOverview=false;
  guideDraftError='';
  store.guide=makeGuide(boot.workspace_id,undefined,sample);
  profileTab='profile';
  save();
  if(route==='profile') renderAtPosition();else navigate('profile');
}
function guideHost() {
  let host=$('#guide-host');
  if(!host) {
    host=document.createElement('div');
    host.id='guide-host';
    host.innerHTML='<div class="guide-coach-root"></div>';
    document.body.append(host);
  }
  return host;
}

function guideRegion(control) {
  if(!control) return null;
  if(control.dataset.act==='guide-profile:fill') return control.closest('details')?.querySelector('[data-guide-sample-preview]');
  if(control.closest('.guide-profile-alternative')) return null;
  return control.closest('.product-profile, .intake-main, .analysis-confirm, .analysis-row, .job-row, .evidence-card, .detail-jumps, .decision-bar, .chat-facts-box, .chat-draft-stage');
}

let guideOverview=false;
let visibleCompletionRun;
function syncGuide() {
  const guide=currentGuide(), host=$('#guide-host');
  const helper=$('.guide-form-helper');
  if(helper) {
    const html=guide?.mode==='open'&&guideState(guide)==='profile'?guideProfileChoice():'';
    if(helper.dataset.content!==html) {
      helper.innerHTML=html;
      helper.dataset.content=html;
    }
  }
  syncProfileSave();
  syncGuidedChat();
  const previous=$('[data-guide-target]');
  const view=guide?.mode==='open'?guideView(guide):null;
  const control=view?.control||null;
  if(previous&&previous!==control) {
    previous.removeAttribute('data-guide-target');
    const ids=(previous.getAttribute('aria-describedby')||'').split(' ').filter(id=>id&&id!=='guide-instruction');
    if(ids.length) previous.setAttribute('aria-describedby',ids.join(' '));
    else previous.removeAttribute('aria-describedby');
  }
  const railTour=$('.rail-tour');
  if(railTour) {
    railTour.hidden=!view;
    if(view&&railTour.dataset.stage!==String(view.position)) {
      railTour.dataset.stage=view.position;
      railTour.innerHTML=guideLabels.map((label,i)=>`<li ${i===view.position?'aria-current="step"':''} data-done="${i<view.position}">
        <span>0${i+1}</span>${label}</li>`).join('');
    }
  }
  if(!guide) {
    syncEvidenceSpotlight(null);
    clearGuideSpotlight();
    host?.remove();
    return;
  }
  const slot=guideHost();
  const root=$('.guide-coach-root',slot);
  const step=guideState(guide);
  let markup;
  if(!view) {
    const label='继续本次引导';
    markup=`<section class="guide guide-minimized" aria-label="引导体验" data-guide-step="${step}">
      ${btn(icon('spark',15)+' '+label,'guide-mode:open','secondary')}
    </section>`;
  } else {
    const {position,instruction,label,receipt,secondary,command}=view;
    const title=guideLabels[position]||'体验完成';
    const steps=guideLabels.map((name,i)=>`<li ${i===position?'aria-current="step"':''} data-status="${i<position?'done':i===position?'current':'next'}">
      <span class="sr">${i<position?'已完成：':''}${name}</span></li>`).join('');
    const overview=guideLabels.map((name,i)=>`<li ${i===position?'aria-current="step"':''}>
      ${i<position?icon('check',14):'<span aria-hidden="true">'+(i+1)+'</span>'}${name}</li>`).join('');
    const old=guide.sampleVersion!==GUIDE_SAMPLE.version;
    const restart=step==='recover'||route==='home'&&!guideCanReplay(guide);
    markup=`<section class="guide" aria-label="引导体验" data-guide-step="${step}">
      <div class="guide-bar">
        <button type="button" class="guide-title" data-act="guide-overview" aria-expanded="${guideOverview}" aria-controls="guide-overview">
          <span class="guide-stage">${position<5?(position+1)+'/5 ':''}${title}</span>${icon('down',14)}
        </button>
        <div class="guide-controls">
          ${ico('collapse','暂时收起引导','guide-mode:collapsed')}${ico('close','关闭引导体验','guide-mode:closed')}
        </div>
      </div>
      <ol class="guide-progress" aria-label="体验进度">${steps}</ol>
      <div class="guide-copy" aria-live="polite">
        ${receipt?`<p class="guide-receipt">${icon('check',14)} ${receipt}</p>`:''}
        ${control&&label?`<p class="guide-subaction">${esc(label)}</p>`:''}
        <p id="guide-instruction">${esc(instruction)}</p>
        ${step==='complete'?'<p class="guide-final-note">本地确定性演示 · 零模型调用 · 草稿待人工核对</p>':''}
      </div>
      <div class="guide-actions">
        ${!control&&label&&command!=='focus'?btn(label+' '+icon('right',15),'guide-action','primary'):''}
        ${control?btn('定位当前操作','guide-refocus','subtle guide-refocus'):''}
        ${!control&&command==='focus'?'<p class="guide-waiting">操作暂不可用。可先自由查看，或关闭后继续。</p>':''}
        ${secondary||''}
      </div>
      <div id="guide-overview" class="guide-overview" ${guideOverview?'':'hidden'}>
        <ol aria-label="五阶段全景">${overview}</ol>
        <div class="guide-options">
          ${old?btn('开始新版练习','guide-upgrade','subtle'):''}
          ${restart?btn('重新开始','guide-abandon','subtle'):''}
        </div>
      </div>
    </section>`;
  }
  if(root.dataset.renderKey!==markup||!root.firstChild) {
    const focused=root.contains(document.activeElement)?document.activeElement.dataset.act:'';
    root.innerHTML=markup;
    root.dataset.renderKey=markup;
    if(focused) {
      const button=$$('[data-act]',slot).find(el=>el.dataset.act===focused&&el.getClientRects().length);
      (button||$('.guide-title,.guide-minimized button',slot))?.focus({preventScroll:true});
    }
  }
  slot.dataset.mode=guide.mode;
  slot.dataset.guideCommand=view?.command||'';
  slot.dataset.overview=String(guideOverview);
  const complete=Boolean(view&&step==='complete');
  slot.toggleAttribute('data-guide-completion',complete);
  const detailDock=view?.position===3&&$('.job-detail')?.dataset.detail===guide.job?$('.detail-notice'):null;
  slot.toggleAttribute('data-guide-docked',Boolean(detailDock));
  if(complete) {
    const citation=route==='chat'&&chatId===guide.job?$('.chat-cited'):null;
    if(citation&&citation.nextElementSibling!==slot) citation.after(slot);
    else if(!citation&&slot.parentElement!==$('#content')) $('#content')?.append(slot);
    if(visibleCompletionRun!==guide.run) {
      visibleCompletionRun=guide.run;
      requestAnimationFrame(()=>{
        if(slot.isConnected&&slot.hasAttribute('data-guide-completion')&&visibleGuide()===guide) {
          slot.scrollIntoView({block:'nearest',behavior:'instant'});
        }
      });
    }
  } else {
    visibleCompletionRun=undefined;
    const parent=detailDock||document.body;
    if(slot.parentElement!==parent) parent.append(slot);
  }
  if(control&&control!==previous) {
    control.setAttribute('data-guide-target','');
    const labels=[control.getAttribute('aria-describedby'),'guide-instruction'].filter(Boolean);
    control.setAttribute('aria-describedby',labels.join(' '));
  }
  if(view&&!complete) {
    const region=guideRegion(control);
    const mark=$('.job-detail mark.is-target');
    const evidence=control?.closest('.decision-bar')?mark:null;
    const activeCard=$('.job-detail .evidence-card.is-active');
    const reading=view.position===3&&mark&&activeCard;
    const drafting=step==='draft-review'&&control?.closest('.chat-draft-stage');
    slot.toggleAttribute('data-director-mask',Boolean(reading||drafting));
    if((reading||drafting)&&!$('dialog[open], :popover-open')) {
      syncEvidenceSpotlight({
        id:reading?'detail-evidence':'chat-draft-review',
        key:reading?activeCard.querySelector('[data-act]').dataset.act:step,
        route:route+':'+(detailId||peek||chatId),
        target:reading?'.job-detail .evidence-card.is-active':'.chat-draft-stage',
        secondaryTarget:reading?'.job-detail mark.is-target':null,
        sightlineSource:'.job-detail .evidence-card.is-active',
        sightlineTarget:'.job-detail mark.is-target',
        drawSightline:Boolean(reading),skipAutoScroll:true,readingRegion:Boolean(drafting),
      });
    } else syncEvidenceSpotlight(null);
    showGuideSpotlight(slot,{control,region,evidence,docked:Boolean(detailDock),route:route+(route==='detail'||peek?':'+(peek||detailId):''),
      key:[step,route,profileTab,view.label,view.command,peek||detailId,control?.dataset.act].join('|')});
  } else {
    slot.removeAttribute('data-director-mask');
    const verifiedDraft=complete&&route==='chat'&&chatId===guide.job&&$('.chat-draft-stage .chat-cited[open]');
    syncEvidenceSpotlight(verifiedDraft?{
      id:'chat-draft-review',key:'draft-review',route:'chat:'+chatId,
      target:'.chat-draft-stage',skipAutoScroll:true,readingRegion:true,
    }:null);
    clearGuideSpotlight();
  }
}


function routeBody() {
  if(route==='qa'&&qaEnabled) return qaPanel();
  if(route==='workbench') return board();
  if(route==='discover') return discover();
  if(route==='analysis') return analysis();
  if(route==='profile') return profile();
  if(route==='chat') return chat();
  if(route==='detail') {
    const job=find(detailId);
    return job?detailFrame(job,detailReturn):
      head('找不到这个岗位','也许已切换工作区或清理示例。',link('返回工作台','workbench'));
  }
  return home();
}
function elementKey(details) {
  return details.dataset.section||details.querySelector('summary')?.textContent.trim();
}
function restoreSections(container) {
  const saved=openSections[route]||{};
  for(const details of $$('details',container)) {
    if(details.hasAttribute('data-responsive-open')) continue;
    const guide=details.matches('.chat-cited')&&visibleGuide();
    if(guide&&guideState(guide)==='draft-review') continue;
    const name=elementKey(details);
    if(name&&Object.hasOwn(saved,name)) details.open=saved[name];
  }
}
function render(keep='') {
  if(!$('#content')) $('#app').innerHTML=shell();
  const main=$('#content');
  const panel=$('.peek-inner');
  const previousPeek=panel?.dataset.peek;
  const reading=panel?.querySelector('.job-detail')?.dataset.reading;
  const paneOffsets=panel&&['.detail-jd','.detail-analysis'].map(selector=>$(selector,panel)?.scrollTop||0);
  const panelY=panel?.scrollTop??0;
  const input=keep&&document.getElementById(keep);
  const position=input?.selectionStart;
  const end=input?.selectionEnd;
  main.innerHTML=routeBody();
  main.className='main '+route;
  restoreSections(main);
  syncShell();
  showBoardOptions();
  if(keep) {
    const restored=document.getElementById(keep);
    restored?.focus({preventScroll:true});
    if(position!=null) restored?.setSelectionRange(position,end);
  }
  const nextPanel=$('.peek-inner');
  if(nextPanel&&nextPanel.dataset.peek===previousPeek) {
    if(reading) selectDetailPane(reading);
    nextPanel.scrollTop=panelY;
    for(const [index,selector] of ['.detail-jd','.detail-analysis'].entries()) {
      const pane=$(selector,nextPanel);
      if(pane) pane.scrollTop=paneOffsets[index];
    }
  }
  if(nextPanel&&peek!==previousPeek&&boardScrollMemory?.id===peek) nextPanel.scrollTop=boardScrollMemory.offset;
  const guidedReader=visibleGuide();
  if(guidedReader?.job&&nextPanel?.dataset.peek===guidedReader.job) {
    const step=guideState(guidedReader);
    if(step==='decision') {
      const {start,end}=guidedReader.located;
      locateEvidence(start,end,false);
    } else if(step==='evidence'&&previousPeek!==guidedReader.job) {
      selectDetailPane('analysis');
      if(matchMedia('(max-width:940px)').matches) {
        const result=$('.detail-analysis',nextPanel);
        result?.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
  }
  renderedRoute=route;
  syncBulkBar();
  syncMobileConfirm();
  checkDetailHistory();
  if(route==='chat') {
    autoGrowChat();
    revealChatQueueSelection();
  }
  syncGuide();
}
function revealChatQueueSelection() {
  const queue=$('.chat-queue');
  const selected=queue?.querySelector('.chat-direct-row, [aria-pressed="true"]');
  if(!selected) return;
  const strip=queue.getBoundingClientRect();
  const item=selected.getBoundingClientRect();
  if(item.top<strip.top) queue.scrollTop+=item.top-strip.top;
  else if(item.bottom>strip.bottom) queue.scrollTop+=item.bottom-strip.bottom;
}
function autoGrowChat() {
  const el=$('#chat-text');
  if(!el) return;
  const count=$('.draft-count');
  if(count) count.textContent=[...el.value].length+' 字符';
  el.style.height='auto';
  const naturalHeight=el.scrollHeight+(el.offsetHeight-el.clientHeight);
  el.style.height=Math.min(Math.max(naturalHeight,110),460)+'px';
}
function syncMobileConfirm() {
  const bar=$('.mobile-confirm'), target=$('#confirm-selection');
  if(confirmObserver) {confirmObserver.disconnect();confirmObserver=null;}
  if(!bar||!target||!('IntersectionObserver' in window)) return;
  confirmObserver=new IntersectionObserver(entries=>{
    const covered=$('.mobile-confirm');
    if(covered) covered.classList.toggle('is-covered',entries.some(entry=>entry.isIntersecting));
  },{threshold:.4});
  confirmObserver.observe(target);
}
function updateRegion(markup,selector) {
  const current=$(selector), next=$(selector,markup);
  if(current&&next) {
    current.replaceWith(next);
    restoreSections(next);
  }
}
function refreshBoard(composeToolbars=false,keepRows=false) {
  const current=$('.peek-inner');
  const offset=current?.scrollTop??0;
  const prior=current?.dataset.peek;
  const template=document.createElement('template');
  template.innerHTML=board();
  if(composeToolbars) updateRegion(template.content,'.board-tools');
  else for(const selector of ['.categories','.active-filters','.list-top']) updateRegion(template.content,selector);
  showBoardOptions();
  if(keepRows) {
    const before=$$('.job-row'), after=$$('.job-row',template.content);
    const same=before.length===after.length&&before.every((row,i)=>row.dataset.job===after[i].dataset.job);
    if(same&&before.length) {
      for(const [i,row] of before.entries()) {
        for(const selector of ['.job-advice','.job-status']) {
          const cell=$(selector,row), replacement=$(selector,after[i]);
          if(cell&&replacement&&cell.innerHTML!==replacement.innerHTML) cell.replaceWith(replacement);
        }
      }
      if(current) updateRegion(template.content,'.peek');
      syncSelection();
    } else updateRegion(template.content,'.board-space');
  } else updateRegion(template.content,'.board-space');
  const panel=$('.peek-inner');
  if(panel&&panel.dataset.peek===prior) panel.scrollTop=offset;
  checkDetailHistory();
  syncGuide();
}
function rememberDetails(event) {
  const target=event.target;
  if(target.tagName!=='DETAILS'||!target.isConnected) return;
  if(target.hasAttribute('data-responsive-open')) return;
  if(target.open&&target.closest('.evaluation-history')) clearEvidence();
  const name=elementKey(target);
  if(!name||target.closest('.review')) return;
  const sections=openSections[route]||{};
  if(sections[name]===target.open) return;
  openSections[route]={...sections,[name]:target.open};
  store.openSections=openSections;
  save();
}
function positionBoardOptions(menu) {
  const anchor=$('.board-tools [data-act=more]').getBoundingClientRect();
  const width=Math.min(670,innerWidth-20);
  const top=Math.min(Math.max(10,anchor.bottom+8),Math.max(10,innerHeight-390));
  menu.style.width=width+'px';
  menu.style.left=Math.max(10,Math.min(anchor.right-width,innerWidth-width-10))+'px';
  menu.style.top=top+'px';
  menu.style.maxHeight=(innerHeight-top-10)+'px';
}

function showBoardOptions() {
  const menu=$('#board-options');
  if(route==='workbench'&&more&&!peek&&menu&&!menu.matches(':popover-open')) {
    positionBoardOptions(menu);
    menu.showPopover();
  }
}

function positionBulkMenu(menu) {
  const trigger=$('[data-act=bulk-more]');
  if(!trigger) return;
  const rect=trigger.getBoundingClientRect();
  const width=Math.min(220,innerWidth-16);
  const left=Math.min(Math.max(8,rect.left),innerWidth-width-8);
  const below=rect.bottom+6;
  const roomBelow=innerHeight-below-8;
  const roomAbove=rect.top-14;
  const opensDown=roomBelow>=230||roomBelow>=roomAbove;
  menu.style.left=left+'px';
  menu.style.top=opensDown?below+'px':'auto';
  menu.style.bottom=opensDown?'auto':(innerHeight-rect.top+6)+'px';
  menu.style.maxHeight=Math.max(0,opensDown?roomBelow:roomAbove)+'px';
}
document.addEventListener('beforetoggle',event=>{
  if(event.target.id==='bulk-menu'&&event.newState==='open') positionBulkMenu(event.target);
},true);
document.addEventListener('toggle',event=>{
  if(event.target.matches('.guide-profile-alternative')&&event.target.isConnected) syncGuide();
  if(event.target.id==='chat-extra-menu') {
    const trigger=$('#chat-more');
    if(!trigger) return;
    const open=event.target.matches(':popover-open');
    trigger.setAttribute('aria-expanded',String(open));
    if(open) {
      const rect=trigger.getBoundingClientRect(), menu=event.target;
      const left=Math.max(8,Math.min(rect.left,innerWidth-menu.offsetWidth-18));
      const below=rect.bottom+4;
      menu.style.left=left+'px';
      menu.style.top=(below+menu.offsetHeight+60>innerHeight?rect.top-menu.offsetHeight-4:below)+'px';
    }
  } else if(event.target.id==='bulk-menu') {
    $('[data-act=bulk-more]')?.setAttribute('aria-expanded',String(event.target.matches(':popover-open')));
  } else rememberDetails(event);
},true);
function dismissBoardOptions() {
  const menu=$('#board-options:popover-open');
  if(!menu) return false;
  more=false;
  menu.hidePopover();
  $('.board-tools [data-act=more]')?.setAttribute('aria-expanded','false');
  rememberBoard();
  return true;
}

document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('#board-options, .board-tools [data-act=more]')) dismissBoardOptions();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&dismissBoardOptions()) {
    event.preventDefault();
    restoreFocus('.board-tools [data-act=more]');
  }
});

window.addEventListener('resize',()=>{
  const options=$('#board-options:popover-open');
  if(options) positionBoardOptions(options);
  const menu=$('#bulk-menu:popover-open');
  if(menu) positionBulkMenu(menu);
  if(route==='chat') revealChatQueueSelection();
});
function workspaceNeedsSync() {
  const requested=requestedWorkspace();
  return requested!==activeExperience||(!requested&&new URLSearchParams(location.search).has('workspace'));
}
function sync() {
  if(requestedWorkspace()!==activeExperience) {
    leavingWorkspace=true;
    api.close();
    location.reload();
    return;
  }
  if(!activeExperience&&new URLSearchParams(location.search).has('workspace')) {
    history.replaceState(null,'',workspaceURL(location.href,'','home'));
  }
  flushSave();
  if(activeExperience&&history.state?.jobpilotEpoch!==workspaceEpoch) {
    history.replaceState({...history.state,jobpilotEpoch:workspaceEpoch},'');
  }
  const old=route;
  if(paper?.dialog.isConnected&&location.hash.slice(1).split('/')[0]!==old) paper.remove(false);
  if(old) captureModuleState();
  const [requested,id='',source='',result='']=location.hash.slice(1).split('/');
  if(old==='workbench') { const panel=$('.peek-inner');if(panel) boardScrollMemory={id:peek,offset:panel.scrollTop}; }
  if(requested==='content') return;
  if(requested==='qa'||(location.pathname==='/qa-archive.html'&&requested==='home')) {
    qaEnabled=true;
    try {sessionStorage.setItem('jobpilot.05a.qa','1');} catch {}
    route='qa';
  } else {
    route=[...navs.map(n=>n[0]),'detail'].includes(requested)?requested:'home';
  }
  if(old&&old!==route) {clearTimeout(noticeTimer);$('.toast')?.remove();$('#announcement').textContent='';}
  if(old==='workbench'&&route!=='workbench'&&!restoreGuideBoard()&&!peek) boardY=scrollY;
  if(route==='detail'&&(old!=='detail'||detailId!==id)) peekExpanded=false;
  detailId=id;
  detailReturn=['analysis','chat'].includes(source)?source:'workbench';
  detailResultId=route==='detail'&&detailReturn==='analysis'?result:'';
  focusedHistory='';
  if(route==='chat') {
    const job=find(chatId);
    if(!job||job.excluded||(!chatDirect&&job.state!=='contact')) setChat(communicationQueue()[0]?.id||'');
    else setChat(chatId,chatDirect);
  }
  if(route!=='home'&&route!=='qa') {
    store.lastRoute=route==='detail'?'workbench':route;
    if(route==='detail'&&find(detailId)) store.lastJob=detailId;
    save();
  }
  if(route==='workbench'&&store.defaultView&&!spaceStates[store.mode]?.board&&!viewStarted) {
    const view=store.defaultView;
    filter={...filterDefaults,...view.filter};
    store.columns=view.columns;
    store.professional=view.professional;
    viewStarted=true;
    rememberBoard();
  }
  render();
  if(old!==route) {
    const stale=$('.toast');if(stale&&!stale.querySelector('[data-act=undo]')) stale.remove();
    scrollTo(0,route==='workbench'?boardY:routeMemory[route]?.scroll||0);
    restoreFocus(route==='workbench'&&peek?'.peek-head [data-act=close-peek]':'#content');
  } else if(route==='detail') {
    scrollTo(0,0);
    restoreFocus('#content');
  }
  if(pendingExclusionFocus&&route==='profile') focusExclusionManager();
  focusHistoryResult();
}
function focusExclusionManager() {
  pendingExclusionFocus=false;
  const panel=$('#exclusion-manager');
  if(!panel) return;
  panel.scrollIntoView({block:'start'});
  const items=$$('.exclusion-items li',panel);
  const last=items.at(-1);
  if(last) {last.tabIndex=-1;last.focus({preventScroll:true});}
  else restoreFocus('.rule-form [name=reason]');
}
function renderSearch(which) {
  const tmp=document.createElement('template');
  tmp.innerHTML=which==='board'?board():analysis();
  const selectors=which==='board'?['.categories','.active-filters','.list-top','.board-space']:['#analysis-match','.analysis-candidates .panel-body'];
  for(const selector of selectors) {
    const current=$(selector), replacement=$(selector,tmp.content);
    if(current&&replacement) current.replaceWith(replacement);
  }
  syncGuide();
}
function setFilter(key,value,focus='') {
  if(['minPay','maxPay'].includes(key)&&value!==''&&(!Number.isFinite(Number(value))||Number(value)<0)) return;
  const next={...filter,[key]:value};
  if(next.minPay&&next.maxPay&&Number(next.minPay)>Number(next.maxPay)) {
    say('薪资下限不能高于上限。');
    if(focus) document.getElementById(focus).value=filter[key];
    return;
  }
  filter=next;
  if(!['density','order','size'].includes(key)) {
    pg=1;
    const visible=new Set(boardScope(all()).map(j=>j.id));
    select=new Set([...select].filter(id=>visible.has(id)));
    if(!visible.has(peek)) peek='';
  }
  if(key==='q') renderSearch('board');
  else if(key==='cat') {
    const y=scrollY;
    refreshBoard();
    scrollTo(0,y);
    restoreFocus('[data-act="cat:'+value+'"]');
  } else renderAtPosition(focus?'#'+focus:'');
  rememberBoard();
}
function selectPeek(id) {
  peek=id;
  store.lastJob=id;
  rememberBoard();
}
function move(delta) {
  const index=lastRows.findIndex(j=>j.id===peek);
  const next=lastRows[index+delta];
  if(!next||index<0) return;
  selectPeek(next.id);
  render();
  rememberBoard();
  const control=$('.peek-head [data-act="move:'+delta+'"]');
  (control&&!control.disabled?control:$('.peek-head [data-act=close-peek]'))?.focus({preventScroll:true});
}
function showPeek(id) {
  const guide=trackingGuide(), job=find(id);
  const evaluation=guide?.job===id&&guideAnalysis(guide,job,productTasks,boot?.profile.version);
  const openingGuideResult=route==='workbench'&&evaluation&&lastCurrent.some(item=>item.id===id)&&
      $('.job-row[data-job="'+id+'"] .job-name')?.getClientRects().length;
  if(openingGuideResult) {
    guide.board={evaluation:evaluation.id,snapshot:evaluation.snapshot};
    save();
  }
  if(!peek) boardY=scrollY;
  selectPeek(id);
  renderAtPosition('.peek-head [data-act=close-peek]');
}
async function handleDecision(id,status) {
  const rows=boardScope(all());
  const position=rows.findIndex(job=>job.id===id);
  const shown=route==='workbench'?peek:detailId;
  if(id!==shown||!find(id)||find(id).excluded) return;
  const guide=trackingGuide(), job=find(id);
  const evaluation=guide?.job===id&&guideAnalysis(guide,job,productTasks,boot?.profile.version);
  const tracksDecision=evaluation&&guide.located?.evaluation===evaluation.id&&job.state==='new';
  const guidedHandoff=Boolean(tracksDecision&&status==='contact'&&visibleGuide()===guide);
  const decisionRoute=route;
  if(!await updateJob(id,{state:status})) return;
  const queued=status==='contact'&&communicationQueue().some(job=>job.id===id);
  if(tracksDecision&&queued&&trackingGuide()===guide&&
      guideAnalysis(guide,find(id),productTasks,boot?.profile.version)?.id===evaluation.id) {
    guide.decision=evaluation.id;
    save();
  }
  if(guidedHandoff) {
    if(visibleGuide()!==guide||route!==decisionRoute||$('.job-detail')?.dataset.detail!==id||
        guide.decision!==evaluation.id) return;
    select.delete(id);
    rememberBoard();
    setChat(id);
    navigate('chat');
    return;
  }
  const survivors=new Set(boardScope(all()).map(job=>job.id));
  const next=route!=='workbench'||position<0?null:rows.slice(position+1).find(job=>survivors.has(job.id))?.id
    ||(!survivors.has(id)?rows.slice(0,position).reverse().find(job=>survivors.has(job.id))?.id:'');
  select.delete(id);
  if(next) {
    selectPeek(next);
    renderAtPosition(`.peek [data-act="decision:${status}:${next}"]`);
    if(!document.activeElement.closest('.peek')) restoreFocus('.peek-head [data-act=close-peek]');
  } else renderAtPosition();
  rememberBoard();
  say(states[status] +(!next&&route==='workbench'?' · 当前范围没有下一条':''),true,queued?{label:'准备文案',action:'to-chat:'+id}:null);
}
async function undo() {
  if(!undoRecord) {say('没有可以撤销的操作。');return;}
  const {items=[],page,job,ruleIds=[],restoredRules=[],patched=[]}=undoRecord;
  for(const item of items) {
    const job=find(item.id);
    if(job?.kind==='product') await changeProductState(job,item.changes);
    else patch(item.id,item.changes);
  }
  if(ruleIds.length) removeRuleIds(ruleIds);
  if(restoredRules.length) store.exclusions.push(...restoredRules);
  for(const id of patched) patch(id,{excluded:true});
  undoRecord=null;
  pg=page;
  if(job&&route==='workbench'&&items.length===1) peek=job;
  if(route==='workbench') {
    refreshBoard();
    restoreFocus(peek?'.peek-head [data-act=close-peek]':'#result-num');
  } else renderAtPosition();
  rememberBoard();
  say('已撤销上次岗位操作。');
}
let pendingExclusionFocus=false;
let profileTab='profile';
let saveTimer=0,pendingSave=false;
function saveSoon(){pendingSave=true;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{pendingSave=false;save();},350);}
function flushSave(){if(!pendingSave) return;pendingSave=false;clearTimeout(saveTimer);save();}
function quickAddDialog() {
  const existing=$('#quick-add');
  if(existing) return;
  const dialog=document.createElement('dialog');
  dialog.id='quick-add';
  dialog.className='quick-add-dialog';
  dialog.setAttribute('aria-labelledby','quick-add-title');
  dialog.innerHTML=`<form data-form="quick-add">
    <header class="quick-add-head"><h2 id="quick-add-title">添加岗位</h2>${ico('close','关闭添加岗位','quick-add-close')}</header>
    ${importInput({quick:true})}
    <p id="quick-add-error" class="warning" role="alert" hidden></p>
    <div class="actions">
      ${btn('导入文件','quick-file','subtle')}
      <button class="btn primary" type="submit">检查岗位</button>
    </div>
  </form>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>{
    if(!$('#quick-add')||$('#quick-add')===dialog) {
      if(productPreview?.quick) productPreview=null;
    }
    dialog.remove();
    syncGuide();
  },{once:true});
  dialog.showModal();
  dialog.querySelector('textarea').focus();
}
function closeQuickAdd(){const dialog=$('#quick-add');if(dialog){dialog.close();dialog.remove();}}

const newSynthetic= `岗位名称：月庭库存异常协调员
公司：虚构月庭实验站
城市：苏州
薪资：15K/月，年薪18万
来源：BOSS 直聘
来源网址：https://fixture.invalid/boss/moon-warehouse-05a
岗位说明：
负责整理模拟仓储的库存波动记录。
每周提交异常复盘报告。
薪资：15K/月，年薪18万
双休
无需出差
必须具备 SQL。
Python 优先。`;

function showProblem(error) {
  if(leavingWorkspace||error?.name==='AbortError') return;
  say(error?.status ? error.message : '本地工作区请求未完成，请检查服务后重试。');
}

async function loadProduct() {
  if(activeScopeMode()==='qa') return;
  boot=await api.request('/bootstrap');
  if(activeExperience==='tutorial'&&store.guide?.workspace!==boot.workspace_id) {
    delete store.guide;
  }
  productTasks=boot.tasks;
  if(!store.focusedTask&&!analysisSelect.size) store.focusedTask=productTasks.find(task=>task.kind==='evaluation'&&isActiveTask(task))?.id||'';
  productBatches={};
  for(const receipt of boot.imports) for(const id of receipt.postings) productBatches[id]=receipt.id;
  await loadProductBoard();
}

async function loadProductBoard() {
  if(activeScopeMode()==='qa') return;
  const {postings}=await api.request('/board');
  productRows=postings.map(row=>boardRow(row,productBatches[row.id]||''));
}

const intakeLabels={
  new:'可导入',same_record:'同一招聘记录 · 已存在',same_jd:'相同 JD · 已存在',
  update:'同一招聘记录 · 新版本',source_conflict:'来源网址与现有记录不符 · 请核对',
  cross:'跨平台疑似同岗 · 由你确认',variant:'同岗不同正文 · 保留独立记录',
  similar_other_company:'不同公司的相似 JD · 可导入',
};

function importPayload(rows,source) {
  if(rows.some(row=>!row.title?.trim()||!row.company?.trim()||!row.jd?.trim())) {
    throw new Error('请补全岗位名称、公司和岗位说明。');
  }
  return {rows:rows.map(row=>({title:row.title,company:row.company,city:row.city||'',url:row.url||'',
    jd_text:row.jd,salary:row.salary||'',platform:row.platform||source}))};
}

async function prepareRows(rows,source,quick=false,analyse=false) {
  const raw=importPayload(rows,source);
  const review=await api.request('/imports/preview','POST',raw);
  productPreview={...review,keep:new Set(),quick,analyse};
}

function productRowsFromText(text,format) {
  const rows=parseRows(text,format);
  if(['paste','txt','md'].includes(format)&&rows.length===1&&
      !rows[0].title?.trim()&&!rows[0].company?.trim()) {
    rows[0].jd=text;
  }
  return rows;
}

async function prepareProductImport(input) {
  if(sending) return;
  sending=true;
  const control=$('.intake-main [data-act=prepare-import], .intake-main [data-act=guide-sample]');
  if(control) {
    control.disabled=true;
    control.textContent='正在检查…';
  }
  importError='';
  importReview=[];
  productPreview=null;
  syncGuide();
  try {
    const text=importMode==='paste'?importText:fileText;
    if(!input&&!text.trim()) throw new Error('请先填写岗位信息或选择文件。');
    if(!input&&new TextEncoder().encode(text).length>524288) throw new Error('内容超过 512 KiB，请分批导入。');
    const rows=input||productRowsFromText(text,importMode==='paste'?'paste':fileFormat);
    if(!rows.length||rows.length>200) throw new Error('单次可导入 1 至 200 条。');
    if(rows.some(row=>!row.title?.trim()||!row.company?.trim()||!row.jd?.trim())) {
      importReview=rows.map(row=>({
        row,status:'missing',missing:['title','company','jd'].filter(field=>!row[field]?.trim()),warnings:[],
      })).map(item=>item.missing.length?item:{...item,status:'ok'});
      importError='请先在预览中补全缺失字段，再重新检查。';
    } else await prepareRows(rows,importMode==='file'?'file':'manual');
  } catch(error) {
    importError=error.message;
  } finally {
    sending=false;
    renderAtPosition();
  }
}

async function prepareQuickAdd(text) {
  if(sending) return;
  sending=true;
  try {
    if(new TextEncoder().encode(text).length>524288) throw new Error('内容超过 512 KiB。');
    const rows=productRowsFromText(text,'paste');
    if(!rows.length||rows.length>200) throw new Error('请填写 1 至 200 条岗位。');
    if(rows.some(row=>!row.title?.trim()||!row.company?.trim()||!row.jd?.trim())) {
      importMode='paste';
      importTab='manual';
      importText=store.importDraft=text;
      closeQuickAdd();
      sending=false;
      if(route!=='discover') navigate('discover');
      await prepareProductImport(rows);
      restoreFocus('.discovery .repair summary');
      return;
    }
    await prepareRows(rows,'manual',true);
    productPreview.input=text;
    const dialog=$('#quick-add');
    if(!dialog) return;
    dialog.innerHTML=productImportReview();
    dialog.querySelector('#quick-add-title')?.focus();
  } catch(error) {
    return {error:error.message};
  } finally {
    sending=false;
  }
}

function eligibleImportCount() {
  return productPreview.rows.filter(item=>['new','update','variant','similar_other_company'].includes(item.status)
    ||item.status==='cross'&&productPreview.keep.has(item.index)).length;
}

function isGuidePreviewRow({row},guide) {
  return isGuideJob({...row,jd:row.jd_text},guide.sampleVersion);
}

function updateImportButton() {
  if(!productPreview) return;
  const count=eligibleImportCount();
  for(const button of $$('[data-product-confirm],[data-product-analyse]')) {
    button.disabled=!count;
    button.textContent=button.hasAttribute('data-product-confirm')?'导入 '+count+' 条':'导入并去分析';
  }
}

function productImportReview() {
  const count=eligibleImportCount();
  const guide=visibleGuide();
  const reuse=!count&&guide&&guideState(guide)==='import'&&guideImportDuplicate(guide);
  return `<div class="panel-title quick-add-head"><h2 ${productPreview.quick?'id="quick-add-title" tabindex="-1"':''}>导入预览</h2>${productPreview.quick?ico('close','关闭预览','quick-add-close'):''}</div>
    <div class="panel-body review"><ol>${productPreview.rows.map(item=>`<li><strong>${esc(item.row.title)} · ${esc(item.row.company)}</strong>
      <span>${esc(intakeLabels[item.status])}${item.similarity==null?'':' · 相似度 '+Math.round(item.similarity*100)+'%'}</span>
      ${item.row.salary?`<p class="hint">${esc(item.row.salary)}${item.salary.note?' · '+esc(item.salary.note):''}</p>`:''}
      ${item.status==='cross'?`<label class="check-line"><input type="checkbox" data-keep-index="${item.index}"><span>保留为独立岗位</span></label>`:''}
    </li>`).join('')}</ol>
    <div class="actions">
      ${btn('导入 '+count+' 条','commit-import',guide?'secondary':'primary',`data-product-confirm ${count?'':'disabled'}`)}
      ${reuse?btn('复用练习岗位','guide-reuse','primary'):btn('导入并去分析','commit-import:analyse',guide&&count?'primary':'secondary',`data-product-analyse ${count?'':'disabled'}`)}
      ${!productPreview.quick?btn('返回编辑','clear-import-review','subtle'):btn('返回编辑','quick-edit','subtle')}
    </div>
    <p class="warning" id="product-import-error" role="alert" hidden></p></div>`;
}

async function commitProductImport() {
  const preview=productPreview;
  if(sending||!preview) return;
  sending=true;
  const controls=$$('[data-product-confirm],[data-product-analyse]');
  controls.forEach(button=>button.disabled=true);
  try {
    const receipt=await api.request('/imports/'+preview.id+'/commit','POST',{keep:[...preview.keep]});
    for(const id of receipt.postings) productBatches[id]=receipt.id;
    await loadProductBoard();
    const guide=trackingGuide();
    if(guide&&!guide.job&&receipt.added>0) {
      const imported=productRows.find(job=>receipt.postings.includes(job.id)&&isGuideJob(job,guide.sampleVersion));
      if(imported) guide.job=imported.id;
    }
    store.latestImport=receipt.id;
    store.receipts.push({id:receipt.id,date:date(),ok:receipt.added,dup:receipt.duplicates,cross:receipt.cross,missing:0,mode:importMode});
    productPreview=null;
    if(!preview.quick&&importMode==='paste') importText=store.importDraft='';
    if(!preview.quick&&importMode==='file') fileText=fileName='';
    closeQuickAdd();
    save();
    if(preview.analyse) {
      analysisScope='latest';estimate='';store.focusedTask='';
      if(route==='analysis') renderAtPosition();
      else navigate('analysis');
    } else renderAtPosition();
    say('已导入 '+receipt.added+' 条岗位。',false,receipt.added&&!preview.analyse?{label:'去智能分析',action:'continue-import'}:null);
  } catch(error) {
    const status=$('#product-import-error');
    if(status){status.textContent=error.message;status.hidden=false;}
    updateImportButton();
  } finally {sending=false;}
}

async function changeProductState(job,changes) {
  try {
    const row=await api.request('/postings/'+job.id+'/user-state','PUT',{...changes,revision:job.revision});
    productRows=productRows.map(item=>item.id===job.id?boardRow({...row,evaluation:item.result},item.batch):item);
    return true;
  } catch(error) {
    if(error.status===409) await loadProductBoard();
    showProblem(error);
    return false;
  }
}

function modelActionLabel(action) {
  return (boot?.model_consent?.mode==='simulated_transport'?'模拟传输':'实时 AI')+' '+action;
}

function modelAvailable() {
  return activeScopeMode()==='personal'&&!trackingGuide()&&Boolean(boot?.model_consent);
}

function requestModelConsent(kind, submit) {
  const config=boot?.model_consent;
  if(!modelAvailable()) return;
  if(config.breaker) {say('实时 AI 已暂停，等待核对费用账本。');return;}
  if(config.cooldown_until && new Date(config.cooldown_until) > new Date()) {say('实时 AI 正在短暂冷却，请稍后再试。');return;}
  const simulated=config.mode==='simulated_transport';
  const fields=kind==='draft'?'当前 JD 原文，以及本次勾选并授权引用的经历正文':'当前 JD 原文';
  const dialog=confirmAction(simulated?'同意本次模拟传输？':'同意本次外部模型处理？',
    (simulated?'本次仅运行无网模拟，拟处理':'为本次'+(kind==='draft'?'生成文案':'分析岗位')+'，将发送')+
    fields+'至 '+config.provider+'（'+config.model+'）。'+config.privacy_summary+'。确认后提交一次模型任务。',
    ()=>submit(config.binding));
  if(simulated) return;
  const link=document.createElement('a');
  link.href=config.privacy_url;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.textContent='供应商隐私说明';
  dialog.querySelector('p').append(' ',link);
}

async function startProductOrPreset(consent) {
  if(sending) return;
  const scope=activeScopeMode();
  const jobs=eligibleJobs();
  const chosen=analysisSelection(jobs,scope);
  const runtime=chosen.filter(job=>job.kind==='product');
  if(!runtime.length) {
    if(scope!=='qa') {
      estimate='请先选择 1 条待分析岗位。';
      renderAtPosition();
      return;
    }
    startPresetTask();
    return;
  }
  if(chosen.length!==1) {
    estimate='当前测试阶段每次支持分析 1 条岗位，请选择 1 条后开始。';
    renderAtPosition();return;
  }
  sending=true;
  try {
    await submitSingleEvaluation(runtime[0].id,{consent});
    analysisSelect.clear();
    estimate='';
    rememberAnalysis();
    renderAtPosition();
  } catch(error) {
    estimate=error.status?error.message:'本地分析任务未能提交，请重试。';
    renderAtPosition();
  } finally {sending=false;}
}

async function submitSingleEvaluation(id,{consent,monthly_confirmed}={}) {
  const guide=trackingGuide();
  const task=await api.submit('/evaluation-tasks',{posting_id:id,consent,monthly_confirmed},guide?.job===id?guide.run:undefined);
  if(guide?.job===id&&trackingGuide()===guide&&guide.profileVersion===boot.profile.version) {
    guide.evaluationTask=task.id;
    delete guide.board;
    delete guide.located;
    delete guide.decision;
    delete guide.draft;
    delete guide.draftTask;
  }
  store.focusedTask=task.id;
  receiveProductTask(task);
  save();
}

function receiveProductTask(task) {
  productTasks=[task,...productTasks.filter(item=>item.id!==task.id)].sort((a,b)=>b.created.localeCompare(a.created));
  syncShell();
}

async function cancelProductTask(id) {
  try {
    receiveProductTask(await api.request('/evaluation-tasks/'+id+'/cancel','POST',{}));
    boot=await api.request('/bootstrap');
    renderAtPosition();
  } catch(error) {showProblem(error);}
}

let productPolling=false;
async function pollProduct() {
  if(activeScopeMode()==='qa'||productPolling||!productTasks.some(isActiveTask)) return;
  productPolling=true;
  let changed=false, completed=false;
  try {
    for(const prior of productTasks.filter(isActiveTask)) {
      const task=await api.request('/evaluation-tasks/'+prior.id);
      if(task.status===prior.status) continue;
      changed=true;
      receiveProductTask(task);
      if(!isActiveTask(task)) completed=true;
      if(task.kind==='draft'&&task.status==='done') await recordGuideDraft(task).catch(()=>{});
      if(task.kind==='draft'&&task.posting===chatId&&route==='chat') {
        if(task.status==='done') await loadProductDraft(chatId,true,task.id);
        else if(!isActiveTask(task)) {updateProductDraftStatus();showProblem({status:409,message:'文案未生成完成，请稍后重试。'});}
        else updateProductDraftStatus();
      }
    }
    if(completed) {
      boot=await api.request('/bootstrap');
      await loadProductBoard();
      productHistory=new Map();
    }
    const guided=visibleGuide();
    if(completed&&route==='analysis'&&guided?.evaluationTask&&guided.evaluationTask===store.focusedTask&&guideState(guided)==='board') {
      navigate('workbench');
    } else if(changed&&route==='analysis') renderAtPosition();
    if(completed&&(route==='detail'||route==='workbench'&&peek)) renderAtPosition();
    else if(completed&&route==='workbench') updateBoardResults();
    if(completed) {syncShell();syncGuide();}
  } catch {
  } finally {productPolling=false;}
}

const historyLoads=new Map();
async function loadProductHistory(id) {
  const cache=productHistory;
  const scope=activeExperience;
  historyLoads.set(id,cache);
  try {
    const result=await api.request('/postings/'+id+'/evaluations');
    if(cache!==productHistory||scope!==activeExperience) return;
    cache.set(id,result.evaluations.filter(item=>item.historical));
    const slot=$('[data-history-slot="'+id+'"]');
    if(slot) {
      slot.innerHTML=productHistoryView(find(id));
      focusHistoryResult();
    }
  } catch(error) {
    if(cache===productHistory&&$('[data-history-slot="'+id+'"]')) showProblem(error);
  } finally {
    if(historyLoads.get(id)===cache) historyLoads.delete(id);
  }
}

function checkDetailHistory() {
  const id=$('[data-history-slot]')?.dataset.historySlot;
  if(id&&!productHistory.has(id)&&historyLoads.get(id)!==productHistory) void loadProductHistory(id);
}

function focusHistoryResult() {
  const target=$('.evaluation-history [data-requested-history]');
  if(!target||focusedHistory===detailResultId) return;
  focusedHistory=detailResultId;
  clearEvidence();
  selectDetailPane('analysis');
  target.closest('.evaluation-history').open=true;
  target.querySelector('.product-insight').open=true;
  target.scrollIntoView({block:'start'});
  target.focus({preventScroll:true});
}

function productHistoryView(job) {
  if(!job) return '';
  const fallback=job.result?.historical?[job.result]:[];
  const past=productHistory.get(job.id)||fallback;
  if(!past.length) return '';
  return `<details class="evaluation-history" data-history-id="${esc(job.id)}"><summary>历史评价 · ${past.length} 条</summary>
    <div data-history-for="${esc(job.id)}">${past.map(item=>
      `<section data-evaluation-id="${esc(item.id)}" ${item.id===detailResultId?'data-requested-history tabindex="-1"':''}>
        <p class="hint">${item.id===detailResultId?'所选任务 · ':''}${esc(new Date(item.created).toLocaleString('zh-CN'))} · 画像版本 ${item.profile}</p>
        ${insight(item,esc)}</section>`
    ).join('')}</div></details>`;
}

function usableDraftFact(fact) {
  return fact.confirmed&&!fact.withdrawn&&fact.allow_draft;
}
const productFacts=()=> (boot?.facts||[]).filter(usableDraftFact);

function readProfileForm(form) {
  const values=Object.fromEntries(new FormData(form));
  return {...values,skills_complete:form.elements.skills_complete.checked,
    ...(form.elements.qualifications_complete?{qualifications_complete:form.elements.qualifications_complete.checked}:{}),
    min_monthly_yuan:values.min_monthly_yuan===''?null:Number(values.min_monthly_yuan)};
}
function profileEditKey() {
  return 'jobpilot.profile-draft.'+boot.workspace_id;
}
function rememberProfileEdit() {
  try {
    if(profileEdit) sessionStorage.setItem(profileEditKey(),JSON.stringify(profileEdit));
    else sessionStorage.removeItem(profileEditKey());
  } catch {}
}
function recordProfileEdit(form) {
  if(!boot||profileSaving) return;
  const base=profileEdit?.base||boot.profile;
  const values=readProfileForm(form);
  const changed=Object.keys(values).filter(key=>values[key]!==base[key]);
  profileEdit=changed.length?{base,values:{...base,...values},changed}:null;
  rememberProfileEdit();
  profileFeedback='';
  if(!profileReview) profileError='';
}
const profileFieldNames={skills:'技能',skills_complete:'技能清单',qualifications:'职业资质',qualifications_complete:'资质清单',years:'经验年限',education:'学历',
  min_monthly_yuan:'月薪下限',dealbreakers:'出差偏好',stance:'沟通偏好',direction:'求职方向',
  city:'意向城市',career:'工作经历摘要',projects:'项目经历摘要'};
function syncProfileSave() {
  const form=$('[data-form=mock-profile]');
  if(!form) return;
  const button=$('button[type=submit]',form), status=$('.profile-save-status',form);
  const error=$('.profile-save-error',form), review=$('[data-act=profile-review]',form);
  const fields=$('.profile-review-fields',form);
  button.disabled=!boot||profileSaving||profileChecking||!!profileReview;
  button.textContent=profileSaving?'保存中…':'保存资料';
  const feedback=profileChecking?'正在核对版本…':profileFeedback;
  if(status.textContent!==feedback) status.textContent=feedback;
  error.hidden=!profileError;
  if(error.textContent!==profileError) error.textContent=profileError;
  fields.hidden=!profileReview;
  if(profileReview) {
    const conflicts=profileEdit?.changed.filter(key=>profileEdit.base[key]!==boot.profile[key])||[];
    fields.textContent=conflicts.length?'其他页面也更新了：'+conflicts.map(key=>profileFieldNames[key]).join('、')+'。继续编辑将保留你填写的值。':
      '继续编辑会使用最新版本，同时保留你填写的字段。';
  }
  review.hidden=!profileReview;
  const keep=$('[data-act="guide-profile:keep"]',form);
  if(keep) keep.disabled=profileSaving||profileChecking||!!profileEdit||!!profileReview;
}
async function saveProductProfile(form) {
  if(!boot||sending||profileSaving||profileChecking||profileReview) return;
  const guide=trackingGuide(), confirmForGuide=guide&&guideState(guide)==='profile';
  const submitted={...boot.profile,...profileEdit?.base,...readProfileForm(form)};
  const restoreSubmitFocus=document.activeElement===$('button[type=submit]',form);
  sending=true;
  profileSaving=true;
  profileFeedback='';
  profileError='';
  syncGuide();
  for(const field of form.querySelectorAll('input,select,textarea')) field.disabled=true;
  try {
    boot.profile=await api.request('/profile','PUT',submitted);
    profileEdit=null;
    rememberProfileEdit();
    productHistory=new Map();
    profileFeedback='已保存';
    if(confirmForGuide&&trackingGuide()===guide&&hasGuideProfile(boot.profile)) {
      acknowledgeGuideProfile(guide);
      continueGuideImport(guide);
    }
    void loadProductBoard().then(()=>{
      if(route==='workbench') refreshBoard(true);
      else if(route==='analysis'||route==='detail') renderAtPosition();
      else syncShell();
    }).catch(()=>{});
  } catch(error) {
    profileError=error.status?error.message:'保存未确认。请检查本地服务后重试，编辑已保留。';
    if(error.status===409) {
      try {
        const latest=(await api.request('/bootstrap')).profile;
        profileEdit??={base:boot.profile,values:submitted,changed:[]};
        boot.profile=latest;
        profileReview=true;
        profileError='档案已有更新，你的编辑仍保留。请核对版本后重试。';
      } catch {
        profileError='档案已有更新，暂时无法读取最新版本。请重试，编辑已保留。';
      }
    }
  } finally {
    sending=false;
    profileSaving=false;
    for(const field of form.querySelectorAll('input,select,textarea')) field.disabled=false;
    syncGuide();
    if(restoreSubmitFocus&&form.isConnected&&document.activeElement===document.body) {
      $(profileReview?'[data-act=profile-review]':'button[type=submit]',form)?.focus({preventScroll:true});
    }
  }
}

async function addProductFact(values, edit={}) {
  if(!boot||!values.confirm||!values.text.trim()||sending) return;
  sending=true;
  try {
    const fact=await api.request('/facts','PUT',{...edit,text:values.text,confirmed:true,allow_draft:true});
    boot.facts=edit.id?boot.facts.map(item=>item.id===edit.id?fact:item):[...boot.facts,fact];
    renderAtPosition();say('已保存可用于沟通的经历。');
  } catch(error){showProblem(error);} finally{sending=false;}
}

async function withdrawFact(id) {
  const fact=productFacts().find(item=>item.id===id);
  if(!fact||sending) return;
  sending=true;
  try {
    const changed=await api.request('/facts','PUT',{id,version:fact.version,text:fact.text,confirmed:true,withdrawn:true});
    boot.facts=boot.facts.map(item=>item.id===id?changed:item);
    productDraft=null;
    renderAtPosition();say('已撤回该经历，引用它的草稿需重新核对。');
  } catch(error){showProblem(error);} finally{sending=false;}
}

async function addSyntheticFact() {
  if(!boot||sending) return;
  sending=true;
  try {
    const fact=await api.request('/facts/synthetic','POST',{});
    boot.facts=[...boot.facts.filter(item=>item.id!==fact.id),fact];
    if(!usableDraftFact(fact)) {
      const message='这条示例经历已撤回，无法再次引用。可保留当前记录，在新的浏览器会话体验完整教程。';
      if(trackingGuide()) guideDraftError=message;
      say(message);
      return;
    }
    guideDraftError='';
    if(route==='chat'&&trackingGuide()?.job!==chatId&&!chatRefs.includes(fact.id)) chatRefs.push(fact.id);
    renderAtPosition();
    say('已添加一条示例经历。');
  } catch(error){showProblem(error);} finally{sending=false;}
}

const activeDraft=id=>productTasks.find(task=>task.kind==='draft'&&task.posting===id&&isActiveTask(task));

function productDraftStatus() {
  const task=activeDraft(chatId);
  if(task) return draftTaskLabels[task.status]||'状态待确认';
  if(draftNeedsReview()) return '引用经历有变更，请核对或重新生成';
  if(chatInput!==productDraft?.text&&chatInput.trim()) return '有未保存编辑';
  if(!productDraft) return '尚未生成文案';
  if(productDraft.edited) return '已保存人工编辑 · 请自行核对';
  if(productDraft.mode==='live') return '实时 AI 选取依据 · 已核验引用';
  if(productDraft.mode==='simulated_transport') return '确定性模拟传输 · 已核验引用';
  if(productDraft.mode==='local-mock') return '本地确定性演示 · 零模型调用';
  return '已保存模拟草稿';
}

function updateProductDraftStatus() {
  const label=$('#draft-status');
  if(label) label.textContent=productDraftStatus();
  const hasDraft=Boolean(chatInput.trim());
  const actionsWrap=$('.chat-editor .chat-actions');
  if(actionsWrap&&(Boolean($('[data-act=copy]',actionsWrap))!==hasDraft)) {
    actionsWrap.innerHTML=chatActionsMarkup();
  }
  for(const button of $$('.chat-editor [data-act=copy],.chat-editor [data-act=copy-next]'))
    button.disabled=!hasDraft||draftNeedsReview();
  const saveBtn=$('.chat-editor [data-act=mock-save-draft]');
  if(saveBtn) saveBtn.disabled=!hasDraft||draftNeedsReview()||Boolean(activeDraft(chatId));
}

function productDraftText(id) {
  const guide=visibleGuide();
  const reviewing=guide?.job===id&&guide.draft&&guide.draft.id===productDraft?.id;
  return (!reviewing?store.productDraftEdits?.[id]?.text:undefined)??productDraft?.text??'';
}

async function loadProductDraft(id,force=false,taskId) {
  const guide=visibleGuide();
  try {
    const {drafts}=await api.request('/postings/'+id+'/drafts');
    if(chatId!==id) return;
    if(guideDraftReadFailure===guide) guideDraftReadFailure=undefined;
    productDraft=drafts[0]||null;
    const preserve=Boolean(store.guideDraftTasks?.[taskId]);
    if(force&&!preserve) {delete (store.productDraftEdits||{})[id];save();}
    chatInput=productDraftText(id);
    if(route==='chat') renderAtPosition();
  } catch(error) {
    if(guide?.job===id&&chatId===id&&visibleGuide()===guide) guideDraftReadFailure=guide;
    showProblem(error);
  }
}

async function generateProductDraft(consent) {
  if(sending||activeDraft(chatId)) return;
  const id=chatId, guide=trackingGuide();
  const eligible=guide?.job===id&&guideState(guide)==='draft';
  if(eligible) guideDraftError='';
  sending=true;
  try {
    const selection=eligible?guideSelectedFacts(guide):productFacts().filter(fact=>chatRefs.includes(fact.id));
    const facts=selection.map(({id,version})=>({id,version}));
    const task=await api.submit('/postings/'+id+'/drafts',{facts,consent},eligible?guide.run:undefined);
    if(eligible) {
      (store.guideDraftTasks??={})[task.id]=true;
      save();
    }
    if(eligible&&store.guide===guide) {
      guide.draftTask=task.id;
      guide.draftFacts=facts;
      delete guide.draft;
      save();
      if(task.status==='done') await recordGuideDraft(task);
    }
    receiveProductTask(task);
    if(route==='chat'&&chatId===id) {
      if(task.status==='done') await loadProductDraft(id,true,task.id);
      else renderAtPosition();
    }
  } catch(error) {
    if(eligible&&trackingGuide()===guide) {
      guideDraftError='文案请求未完成，勾选已保留。可以重试。';
    }
    showProblem(error);
  } finally {sending=false;}
}

async function saveProductDraft() {
  if(sending||!chatInput.trim()) return;
  sending=true;
  try {
    const id=chatId;
    const text=chatInput;
    const prior=productDraft?.posting===id?productDraft:null;
    const edit=store.productDraftEdits?.[id];
    if(edit&&(edit.baseId!==(prior?.id||null)||edit.baseVersion!==(prior?.version||0))) {
      say('已保存的草稿版本发生变化，当前编辑已保留，请复制内容后重新核对。');
      return;
    }
    const saved=await api.request('/postings/'+id+'/drafts','PUT',{id:prior?.id||null,version:prior?.version||0,text});
    if(chatId===id) {
      productDraft=saved;
      if(chatInput===text) delete (store.productDraftEdits||{})[id];
      save();
      renderAtPosition('[data-act=mock-save-draft]');
    }
  } catch(error){showProblem(error);} finally{sending=false;}
}

function confirmAction(title,description,fn) {
  $('.confirm-dialog')?.remove();
  confirmation=fn;
  const dialog=document.createElement('dialog');
  dialog.className='confirm-dialog';
  dialog.setAttribute('aria-labelledby','confirm-title');
  dialog.innerHTML=`<h2 id="confirm-title">${esc(title)}</h2><p>${esc(description)}</p><div class="actions">${btn('返回','dismiss-confirm','secondary')}${btn('确认','accept-confirm','primary')}</div>`;
  dialog.addEventListener('close',()=>{
    dialog.remove();
    syncGuide();
  },{once:true});
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

async function switchQaMode(mode) {
  if(!qaEnabled) return;
  if(mode==='personal') {
    try {sessionStorage.removeItem(qaModeKey);} catch {}
    const target=new URL(location.href);
    target.searchParams.delete('qa');
    if (target.pathname === '/qa-archive.html') target.pathname='/';
    target.hash='home';
    location.assign(target);
    return;
  }
  if(!Object.hasOwn(qaDatasetModes,mode)) return;
  if(Object.hasOwn(privateModes,mode)&&!localCatalogReady()) {
    try {await loadReference();} catch {say('本机参考库无法读取。');return;}
  }
  try {
    sessionStorage.setItem('jobpilot.05a.qa','1');
    sessionStorage.setItem(qaModeKey,mode);
  } catch {}
  storageKey=scopeKey(mode);
  store=freshStore(mode);
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(saved) store={...store,...saved,profile:{...defaults,...saved.profile},mode};
  } catch {}
  base=dataset(mode);
  filter={...filterDefaults};
  pg=1;peek='';select.clear();analysisSelect.clear();estimate='';
  setChat('');
  syncShell();
  navigate('workbench');
  say('已切换到 QA 数据集：'+qaDatasetModes[mode]);
}

function taskAction(id,action) {
  const task=store.tasks.find(item=>item.id===id);
  if(!task) return;
  if(action==='task-results') {
    filter={...filterDefaults,batch:task.id};
    pg=1;
    peek='';
    select.clear();
    rememberBoard();
    navigate('workbench');
    return;
  }
  if(action==='cancel-task') {
    confirmAction('取消本批剩余岗位？',`剩余 ${task.ids.length-task.cursor} 条将离开任务。已完成的结果会保留。`,()=>{
      if(['running','paused','issue'].includes(task.status)) task.status='cancelled';
      save();
      renderAtPosition();
      say('已停止后续分析，保留已完成结果。');
    });
    return;
  }
  if(action==='pause'&&task.status==='running') task.status='paused';
  if((action==='resume'&&task.status==='paused')||(['retry','recover'].includes(action)&&task.status==='issue')) {
    const available=new Set(all().map(j=>j.id));
    if(task.ids.slice(task.cursor).some(job=>!available.has(job))) {
      say('请先切回创建任务时使用的工作区。');
      return;
    }
    task.status='running';
    if(action!=='resume') task.simIssue=false;
    if(action==='recover') say('已保留完成结果，继续剩余岗位。');
  }
  save();
  renderAtPosition();
}
function assessPreset(task,jobs) {
  const job=jobs.get(task.ids[task.cursor]);
  if(job&&job.cat==='pending'&&!job.excluded) {
    const current=currentContext();
    const verdict=sameEvaluationContext(task.evaluationContext,current)?demoVerdict(activeExperience,job,current):null;
    if(job.kind==='experience'&&!verdict) {
      task.contextSkipped=(task.contextSkipped||0)+1;
      if(!job.previousEvaluation) patch(job.id,{batch:task.id,short:'等待与当前画像相符的评价'});
    } else {
      patch(job.id,{...(verdict||{short:'待正式分析',key:'尚无正式岗位评价。'}),batch:task.id});
      task.loaded=(task.loaded||0)+Number(Boolean(verdict));
    }
  }
  if(job?.excluded) task.blocked=(task.blocked||0)+1;
  task.cursor++;
  if(task.cursor>=task.ids.length) task.status='done';
}
function updateRunningTasks(running) {
  for(const task of running) {
    const card=$(`[data-task="${task.id}"]`);
    if(!card) continue;
    if(card.dataset.status!==task.status) {
      const focused=card.contains(document.activeElement);
      const template=document.createElement('template');
      template.innerHTML=taskCard(task);
      card.replaceWith(template.content);
      if(focused) restoreFocus(`[data-task="${task.id}"] button`);
    } else {
      $('progress',card).value=task.cursor;
      $('.task-count',card).textContent=taskProgress(task);
    }
  }
}
function updateBoardResults() {
  const userWorking=peek||select.size||scrollY>140||document.activeElement.closest('.board-tools,.joblist');
  const update=$('#board-update');
  if(userWorking&&update) {
    update.hidden=false;
    return;
  }
  refreshBoard();
  if($('#board-update')) $('#board-update').hidden=true;
}
setInterval(()=>{
  const running=store.tasks.filter(task=>task.status==='running');
  if(!running.length) return;
  const jobs=new Map(all().map(j=>[j.id,j]));
  for(const task of running) {
    if(task.simIssue&&task.cursor>=Math.min(2,task.ids.length-1)) {
      task.status='issue';
      continue;
    }
    const limit=Math.min(task.simIssue||task.ids.length<20?1:6,task.ids.length-task.cursor);
    for(let step=0;step<limit;step++) assessPreset(task,jobs);
  }
  save();
  if($('.confirm-dialog')) return;
  if(route==='analysis') updateRunningTasks(running);
  if(route==='workbench') updateBoardResults();
},700);
function removeRuleIds(ids) {
  const set=new Set(ids);
  store.exclusions=store.exclusions.filter(rule=>!set.has(rule.id));
}
async function changeJobs(ids,command) {
  if(!ids.length) return;
  const jobs=new Map(all().map(j=>[j.id,j]));
  const remote=ids.filter(id=>jobs.get(id)?.kind==='product');
  if(remote.length) {
    const change=command==='exclude'||command==='restore'?{excluded:command==='exclude'}:{state:command};
    const items=[];
    for(const id of remote) {
      const job=jobs.get(id);
      if(await changeProductState(job,change)) items.push({id,changes:Object.fromEntries(Object.keys(change).map(k=>[k,job[k]]))});
      select.delete(id);
    }
    ids=ids.filter(id=>!remote.includes(id));
    if(!ids.length) {
      undoRecord={items,page:pg,job:peek};
      if(peek&&find(peek)?.excluded!==filter.excluded) peek='';
      renderAtPosition();
      if(items.length) say('已更新 '+items.length+' 条岗位。',true);
      return;
    }
  }
  if(command==='exclude') {
    const added=[];
    for(const id of ids) {
      const job=jobs.get(id);
      select.delete(id);
      if(!job||job.rule) continue;
      const meta=ruleMetadata('工作台','用户移到排除清单');
      if(addRule(store.exclusions,'record',job,meta)) added.push(meta.id);
    }
    undoRecord={items:[],ruleIds:added,page:pg,job:peek};
    if(route==='workbench') {
      const prior=lastRows.map(job=>job.id);
      const index=prior.indexOf(peek);
      const visible=new Set(boardScope(all()).map(job=>job.id));
      if(peek&&!visible.has(peek)) peek=prior.slice(index+1).find(id=>visible.has(id))||prior.slice(0,index).reverse().find(id=>visible.has(id))||'';
      refreshBoard(false,true);
      restoreFocus(peek?'.peek-head [data-act=close-peek]':'#result-num');
    } else renderAtPosition();
    rememberBoard();
    say('已移到排除清单 · '+added.length+' 条，可撤销',true);
    return;
  }
  if(command==='restore') {
    const recordRules=store.exclusions.filter(rule=>rule.scope==='record'&&ids.includes(rule.record));
    removeRuleIds(recordRules.map(rule=>rule.id));
    const patched=[];
    for(const id of ids) {
      const job=jobs.get(id);
      if(!job) continue;
      if(!matchedRule(job,store.exclusions)&&store.patches[id]?.excluded===true) {patch(id,{excluded:false});patched.push(id);}
    }
    undoRecord={items:[],ruleIds:[],restoredRules:recordRules,patched,page:pg,job:peek};
    if(route==='workbench') {refreshBoard(false,true);restoreFocus('#result-num');}
    else renderAtPosition();
    rememberBoard();
    const still=ids.filter(id=>matchedRule({id,...jobs.get(id)},store.exclusions)).length;
    say(still?'仍有其他排除规则命中，未恢复那条记录':'已恢复到工作台 · '+(ids.length-still)+' 条',true);
    return;
  }
  const jobsById=jobs;
  undoRecord={items:ids.filter(id=>jobsById.has(id)).map(id=>({id,changes:{state:jobsById.get(id).state}})),page:pg,job:peek};
  for(const id of ids) { if(jobsById.has(id)) patch(id,{state:command}); select.delete(id); }
  if(route==='workbench') {refreshBoard(false,true);restoreFocus('#result-num');}
  else renderAtPosition();
  rememberBoard();
  say((states[command]||command)+' · '+ids.length+' 条',true);
}
function startPresetTask() {
  const ids=selectedAnalysis(eligibleJobs()).filter(j=>j.kind!=='product').map(j=>j.id);
  if(!ids.length) {
    estimate='本次范围没有待分析岗位。';
    renderAtPosition();
    return;
  }
  const model=store.profile.model;
  const amount=presetCost(ids.length,model);
  if(amount>store.profile.budget+1e-8) {
    estimate='演示费用超出上限。可缩小范围，或在设置中调整。';
    renderAtPosition();
    return;
  }
  estimate='';
  store.focusedTask='batch-'+crypto.randomUUID();
  store.tasks.push({id:store.focusedTask,created:new Date().toISOString(),ids,estimate:amount,cursor:0,status:'running',simIssue:analysisIssue,scope:analysisScope,model,policy:store.profile.policy,evaluationContext:currentContext()});
  analysisIssue=false;
  analysisSelect.clear();
  save();
  renderAtPosition();
  say('已开始本地案例演示（实际费用 ¥0）。');
}
function switchBoard(view) {
  filter={...filterDefaults,...view};
  pg=1;
  peek='';
  boardY=0;
  select.clear();
  rememberBoard();
  if(route==='workbench') renderAtPosition();
  else navigate('workbench');
}
function captureView() {
  return {filter:{...filter},columns:[...store.columns],professional:store.professional};
}
function applyView(view) {
  if(!view) return;
  store.columns=[...view.columns];
  store.professional=view.professional;
  switchBoard(view.filter);
}
function presetDraft() {
  const job=find(chatId);
  if(!job) return;
  const facts=chatRefs.map(factText).filter(Boolean);
  chatInput=composeDraft(activeExperience,job,facts);
  store.draftEvidence[chatId]=[...facts];
  (store.draftOrigins??={})[chatId]='preset';
  saveDraft();
  render('chat-text');
}

async function act(command,resultId='') {
  const [action,value,id]=command.split(':');
  switch(action) {
    case 'favorite-preview':
      favoriteMode=value;renderAtPosition('#favorite-review summary');$('#favorite-review')?.scrollIntoView({block:'nearest'});break;
    case 'favorite-close':
      favoriteMode='';renderAtPosition('.favorite-panel .btn');break;
    case 'favorite-commit': {
      const rows=favoriteDetails(activeExperience);
      if(!rows.length||sending) break;
      favoriteMode='';importTab='manual';importMode='paste';
      await prepareProductImport(rows);
      break;
    }
    case 'quick-add-close':closeQuickAdd();break;
    case 'quick-edit': {
      const text=productPreview?.input||'';
      productPreview=null;
      closeQuickAdd();
      quickAddDialog();
      $('#quick-add-text').value=text;
      break;
    }
    case 'quick-file':
      closeQuickAdd();
      importTab='manual';importMode='file';importReview=[];productPreview=null;
      if(route==='discover') renderAtPosition('#file');else navigate('discover');
      break;
    case 'analyse-pending':
      filter={...filter,cat:'pending'};
      analysisScope=activeScopeMode()==='personal'?'manual':'filtered';
      estimate='';
      rememberBoard();
      navigate('analysis');
      break;
    case 'qa-switch':
      await switchQaMode(value);
      break;
    case 'qa-exit':
      await switchQaMode('personal');
      break;
    case 'profile-tab':
      profileTab=value;
      renderAtPosition('[data-act="profile-tab:'+value+'"]');
      if(value==='exclusions'&&pendingExclusionFocus) focusExclusionManager();
      break;
    case 'toggle-rail':
      store.railCollapsed=!store.railCollapsed;
      save();
      syncShell();
      restoreFocus('.rail-toggle');
      break;
    case 'quick-add': quickAddDialog();break;
    case 'manage-exclusions':showExclusions=true;pendingExclusionFocus=true;profileTab='exclusions';navigate('profile');break;
    case 'show-exclusions':switchBoard({excluded:true});break;
    case 'remove-rule':
      store.exclusions=store.exclusions.filter(rule=>rule.id!==value);
      showExclusions=true;save();renderAtPosition();say('已解除这条排除规则。');break;
    case 'choose-experience':$('#experience-picker')?.scrollIntoView({block:'start'});restoreFocus('#experience-picker');break;
    case 'dismiss-case-highlight': {
      store.dismissedCaseHighlight=true;
      save();
      $('.case-highlight')?.remove();
      break;
    }
    case 'home-import':
      importTab='manual';importMode='paste';navigate('discover');
      break;
    case 'home-favorites':
      importTab='favorites';navigate('discover');
      break;
    case 'open-experience':if(Object.hasOwn(experiences,value)) switchExperience(value);break;
    case 'guide-enter':switchExperience('tutorial',true);break;
    case 'guide-upgrade':
      if(currentGuide()?.sampleVersion!==GUIDE_SAMPLE.version) {
        confirmAction('开始新版练习？','新版会另开引导。旧岗位、评价、文案和已提交任务继续保留。',startGuide);
      }
      break;
    case 'guide-restart':
    case 'guide-abandon':
      if(activeExperience==='tutorial'&&boot&&!sending) showTutorialOpening();
      break;
    case 'guide-redo-decision': {
      const guide=visibleGuide(), job=guide&&find(guide.job);
      if(!canRedoGuideDecision(guide,job)||sending) break;
      confirmAction('重做本岗决定？','仅将「'+job.title+'」这条合成练习岗位恢复为未处理。已有分析和文案会保留。',()=>{
        void redoGuideDecision(guide,job);
      });
      break;
    }
    case 'guide-overview':
      guideOverview=!guideOverview;
      syncGuide();
      break;
    case 'guide-mode': {
      const guide=currentGuide();
      if(!guide||!['open','show','closed','collapsed'].includes(value)) break;
      guide.mode=value==='show'?'open':value;
      guideOverview=false;
      if(guide.mode==='closed'&&restoreGuideBoard()&&route==='workbench') renderAtPosition();
      save();
      if(['home','discover'].includes(route)) renderAtPosition();
      else {
        const bar=$('.detail-frame > .decision-bar');
        const job=bar&&find(route==='workbench'?peek:detailId);
        if(job&&(bar.querySelector('[data-act=guide-redo-decision]')||
          canRedoGuideDecision(visibleGuide(),job))) bar.outerHTML=decisionButtons(job,route==='workbench');
        if(route==='chat'&&guide.job===chatId) void loadProductDraft(chatId);
        syncGuide();
      }
      if(guide.mode==='open') await reconcileGuideDraft().catch(()=>{});
      break;
    }
    case 'tutorial-finale':showTutorialFinale(visibleGuide());break;
    case 'guide-refocus': revealGuideTarget($('[data-guide-target]'));break;
    case 'guide-profile':
      if(value==='fill') await fillGuideProfile();
      else if(value==='keep'&&visibleGuide()) await confirmGuideProfile(visibleGuide());
      break;
    case 'profile-review':
      if(profileReview) {
        const base=boot.profile, change=profileEdit?.changed||[];
        const values={...base,...Object.fromEntries(change.map(key=>[key,profileEdit.values[key]]))};
        profileEdit=change.length?{base,values,changed:change}:null;
        rememberProfileEdit();
        profileReview=null; profileError='';
        renderAtPosition();
        revealGuideTarget($('.product-profile button[type=submit]'));
      }
      break;
    case 'guide-sample': {
      const guide=visibleGuide();
      if(!guide||route!=='discover'||importTab!=='manual'||importMode!=='paste'||sending||
          guideState(guide)!=='import'||productPreview||importReview.length) break;
      const sample=guideSample(guide);
      if(importText.trim()&&importText.trim()!==sample&&value!=='replace') {
        confirmAction('用虚构岗位替换当前原文？','会保留你已有的岗位记录，并用示例原文执行查重。',()=>act('guide-sample:replace'));
        break;
      }
      importError='';importText=store.importDraft=sample;
      save();renderAtPosition();
      await prepareProductImport();
      break;
    }
    case 'guide-reuse': {
      const guide=visibleGuide(), existing=guide&&existingGuideJob(guide);
      if(!guide||guideState(guide)!=='import'||!existing||existing.excluded||sending||
          !guideImportDuplicate(guide)) break;
      guide.job=existing.id;
      if(importText.trim()===guideSample(guide)) importText=store.importDraft='';
      if(productPreview?.rows.every(item=>isGuidePreviewRow(item,guide))) productPreview=null;
      store.focusedTask='';analysisScope='local';analysisSelect=new Set([existing.id]);aq=existing.title;analysisPg=1;estimate='';
      save();navigate('analysis');
      break;
    }
    case 'guide-board-find': {
      const guide=visibleGuide(), job=guide&&find(guide.job);
      if(route!=='workbench'||!job||job.excluded) break;
      guideBoardRestore??={filter,pg,peek,boardY:scrollY,select,peekExpanded,boardScrollMemory};
      filter={...filterDefaults,q:job.title};pg=1;peek='';select=new Set();boardY=0;
      renderAtPosition();
      break;
    }
    case 'guide-end-practice':
      if(visibleGuide()&&guideState(visibleGuide())==='decision') {
        store.guide.ended=true;
        await act('guide-mode:closed');
        say('已结束本轮练习。岗位决定保持原状。');
      }
      break;
    case 'guide-action': {
      const guide=visibleGuide();
      if(!guide) break;
      await followGuide(guide,value);
      break;
    }
    case 'guide-read-draft': {
      const guide=visibleGuide();
      if(guide?.job!==chatId||guideDraftReadFailure!==guide) break;
      guideDraftReadFailure=undefined;
      syncGuide();
      await loadProductDraft(chatId);
      break;
    }
    case 'exit-experience':switchExperience('');break;
    case 'case-profile': {
      const form=$('[data-form=mock-profile]');
      const sample=experiences[activeExperience]?.profile;
      if(!form||!sample) break;
      for(const [field,value] of Object.entries(sample)) {
        const input=form.elements.namedItem(field);
        if(!input) continue;
        if(input.tagName==='SELECT'&&![...input.options].some(option=>option.value===value)) input.add(new Option(value,value));
        input.value=field==='years'?parseInt(value,10):value;
      }
      recordProfileEdit(form);
      syncProfileSave();
      break;
    }
    case 'case-original': {
      if(!experiences[activeExperience]||sending) break;
      const input=caseStartingRows(activeExperience);
      importTab='manual';importMode='paste';
      navigate('discover');
      await prepareProductImport(input);
      break;
    }
    case 'confirm-import-placeholders': {
      const index=Number(value), item=importReview?.[index];
      if(!item?.row.jd?.trim()) break;
      confirmAction('使用未注明的占位信息？','缺失项将显示为「岗位名称未注明」或「公司未注明」。岗位正文按预览内容提交用于查重。',
        ()=>prepareProductImport(importReview.map(({row},i)=>i===index?
          {...row,title:row.title?.trim()||'岗位名称未注明',company:row.company?.trim()||'公司未注明'}:row)));
      break;
    }
    case 'repair-demo': {
      const index=Number(value);
      const row=importReview[index]?.row;
      const company=row&&repairDemoCompany(activeExperience,row);
      if(company) {
        await prepareProductImport(importReview.map((entry,i)=>i===index?{...entry.row,company}:entry.row));
        say('已补全示例公司，可以继续导入。');
      }
      break;
    }
    case 'continue-job':{
      if(store.lastJob&&find(store.lastJob)) peek=store.lastJob;
      navigate('workbench');
      break;
    }
    case 'home-filter':
      if(value==='all') switchBoard({});
      else if(value==='contact') navigate('chat');
      else if(value==='pending') {analysisScope=activeScopeMode()==='personal'?'manual':'all';navigate('analysis');}
      else switchBoard({cat:'go',state:'new'});
      break;
    case 'cat': setFilter('cat',value);break;
    case 'refresh-results':{
      const valid=new Set(boardScope(all()).map(job=>job.id));
      select=new Set([...select].filter(id=>valid.has(id)));
      const y=scrollY;
      refreshBoard();
      scrollTo(0,y);
      $('#board-update').hidden=true;
      rememberBoard();
      say('已更新岗位结果。');
      break;
    }
    case 'clear-filter':setFilter(value,filterDefaults[value]);break;
    case 'reset': switchBoard({cat:filter.cat,order:filter.order,density:filter.density,size:filter.size});break;
    case 'reset-all': switchBoard({});break;
    case 'load-default-view':applyView(store.defaultView);break;
    case 'top-board-tools':
      if(peek) {peek='';refreshBoard();}
      $('.board-tools')?.scrollIntoView({block:'start'});
      restoreFocus('[data-act=more]');
      break;
    case 'more':case 'close-board-options':
      more=action==='more'&&!more;
      renderAtPosition('.board-tools [data-act=more]');
      rememberBoard();
      break;
    case 'set-default-view':
      store.defaultView=captureView();
      viewStarted=true;
      save();
      renderAtPosition('[data-act=set-default-view]');
      say('已设为默认视图。');
      break;
    case 'remove-default-view':
      delete store.defaultView;
      save();
      renderAtPosition('[data-act=set-default-view]');
      say('已移除默认视图。');
      break;
    case 'top-page':case 'page':
      pg+=Number(value);peek='';render();rememberBoard();
      $('.list-top')?.scrollIntoView({block:'start'});
      restoreFocus(`[data-act="${action}:${value}"]:not(:disabled)`);
      break;
    case 'peek': showPeek(value);break;
    case 'close-peek': {
      const row=peek;
      peek='';
      peekExpanded=false;
      renderAtPosition(`[data-act="peek:${row}"]`);
      scrollTo(0,boardY);
      break;
    }
    case 'expand-peek':
      if(!peek&&route!=='detail') break;
      peekExpanded=true;
      rememberBoard();
      renderAtPosition('.peek-head [data-act=collapse-peek]');
      break;
    case 'collapse-peek':
      peekExpanded=false;
      rememberBoard();
      renderAtPosition('.peek-head [data-act=expand-peek]');
      break;
    case 'move': move(Number(value));break;
    case 'return-detail': navigate(detailReturn);break;
    case 'star': {
      const job=find(value);
      if(!job||!await updateJob(value,{star:!job.star})) break;
      renderAtPosition(`[data-act="star:${value}"]`);
      say(job.star?'已取消收藏。':'已加入收藏。',true);
      break;
    }
    case 'decision':await handleDecision(id,value);break;
    case 'defer':
      if(await updateJob(value,{state:'deferred'})) {
        renderAtPosition();
        say('已放到「我先放着」，可随时改回。AI 评价与分类未变。',true);
      }
      break;
    case 'undo': await undo();break;
    case 'clear-select': select.clear();syncBulkBar();restoreFocus(matchMedia('(max-width: 900px)').matches?'#mobile-check-page':'#check-page');break;
    case 'bulk-more': break;
    case 'bulk': {
      const menu=$('#bulk-menu');
      if(menu?.matches(':popover-open')) menu.hidePopover();
      const valid=new Set(boardScope(all()).map(job=>job.id));
      const ids=[...select].filter(job=>valid.has(job));
      if(value==='exclude'&&ids.length) confirmAction('移到排除清单？',`选中的 ${ids.length} 条岗位将移出列表，可撤销或从排除名单恢复。`,()=>changeJobs(ids,value));
      else changeJobs(ids,value);
      break;
    }
    case 'exclude':case 'restore':changeJobs([value],action);break;
    case 'dismiss-confirm':confirmation=null;$('.confirm-dialog')?.close();break;
    case 'accept-confirm':{
      const run=confirmation;
      confirmation=null;
      $('.confirm-dialog')?.close();
      run?.();
      break;
    }
    case 'discovery-tab':importTab=value;renderAtPosition(`[data-act="discovery-tab:${value}"]`);break;
    case 'platform-demo': {
      const key='platform-'+value, current=store.prefs[key]||{};
      store.prefs[key]={...current,demoStage:Math.min(2,(current.demoStage||0)+1)};
      save();renderAtPosition();break;
    }
    case 'platform-cases':
      switchExperience('manufacture');
      break;
    case 'import-mode':importMode=value;importError='';importReview=[];productPreview=null;renderAtPosition(`[data-act="import-mode:${value}"]`);break;
    case 'clear-import-review':importError='';importReview=[];productPreview=null;renderAtPosition();break;
    case 'sample':productPreview=null;importText=experiences[activeExperience]?fixture(activeExperience,productRows):activeExperience==='tutorial'?guideSample(currentGuide()):newSynthetic;store.importDraft=importText;importReview=[];save();render('paste');break;
    case 'prepare-import':await prepareProductImport();break;
    case 'commit-import':
      if(productPreview) {
        productPreview.analyse=value==='analyse';
        await commitProductImport();
      }
      break;
    case 'jump-quote':$('#confirm-selection').scrollIntoView({block:'start'});restoreFocus('#confirm-selection');break;
    case 'apage':analysisPg+=Number(value);renderAtPosition(`[data-act="apage:${value}"]:not(:disabled)`);break;
    case 'clear-analysis-search':aq='';analysisPg=1;renderAtPosition('#analysis-q');break;
    case 'clear-analysis':analysisSelect.clear();estimate='';renderAtPosition('#analysis-scope');break;
    case 'analyse-job':
      store.focusedTask='';analysisScope='manual';analysisSelect=new Set([value]);aq='';analysisPg=1;estimate='';navigate('analysis');
      break;
    case 'detail-analyse': {
      const job=find(value);
      if(sending||job?.excluded||job?.kind!=='product') break;
      sending=true;
      try {
        await submitSingleEvaluation(value);
        renderAtPosition('.analysis-actions a');
        say('分析已提交 · 本地模拟 · ¥0');
      } finally {sending=false;}
      break;
    }
    case 'detail-jump': {
      selectDetailPane(value);
      const target=$(value==='analysis'?'.detail-analysis':'.detail-jd');
      if(matchMedia('(max-width:940px)').matches) $('.peek-inner').scrollTop=0;
      target?.focus({preventScroll:true});
      syncGuide();
      break;
    }
    case 'locate-evidence':
      locateEvidence(Number(value),Number(id));
      break;
    case 'open-evidence': {
      const evidence=$('.detail-analysis .featured-evidence')||$('.detail-analysis .product-insight');
      if(!evidence) break;
      if(evidence.tagName==='DETAILS') evidence.open=true;
      evidence.scrollIntoView({block:'start'});
      evidence.querySelector('button, summary')?.focus({preventScroll:true});
      break;
    }
    case 'continue-import':
    case 'latest-analysis':store.focusedTask='';analysisScope='latest';estimate='';navigate('analysis');break;
    case 'start-task':await startProductOrPreset();break;
    case 'start-live':requestModelConsent('evaluation',consent=>startProductOrPreset(consent));break;
    case 'live-analyse':
      requestModelConsent('evaluation',async consent=>{
        await submitSingleEvaluation(value,{consent});
        renderAtPosition();
      });
      break;
    case 'confirm-monthly': {
      const job=find(value), pay=job?.payInference;
      if(!pay) break;
      confirmAction('确认这条岗位的月薪口径？',
        '确认后，本次重评会采用月薪 ¥'+pay.lower_yuan+'–'+pay.upper_yuan+' 进行门槛判断。',
        async ()=>{
          const submit=async consent=>{
            await submitSingleEvaluation(value,{consent,monthly_confirmed:true});
            renderAtPosition();
          };
          if(['live','simulated_transport'].includes(job.result?.provider)) requestModelConsent('evaluation',submit);
          else await submit();
        });
      break;
    }
    case 'live-draft':
      requestModelConsent('draft',consent=>generateProductDraft(consent));
      break;
    case 'new-analysis':store.focusedTask='';save();renderAtPosition('#confirm-selection');break;
    case 'jump-task':$('.task')?.scrollIntoView({block:'nearest'});$('.task button')?.focus({preventScroll:true});break;
    case 'mock-cancel':await cancelProductTask(value);break;
    case 'mock-result': navigate('detail/'+value+'/analysis'+(resultId?'/'+resultId:''));break;
    case 'mock-save-draft':await saveProductDraft();break;
    case 'mock-fact':await addSyntheticFact();break;
    case 'withdraw-fact':await withdrawFact(value);break;
    case 'fresh-draft':
      if(store.productDraftEdits) delete store.productDraftEdits[chatId];
      productDraft=null;
      chatInput='';
      save();
      renderAtPosition();
      break;
    case 'pause':case 'resume' :case 'recover':case 'retry':case 'task-results':case 'cancel-task':taskAction(value,action);break;
    case 'to-chat':
      if(find(value)?.excluded!==false) break;
      setChat(value,true);navigate('chat');break;
    case 'review-draft':
      if(!draftNeedsReview()) break;
      store.draftEvidence[chatId]=chatRefs.map(factText).filter(Boolean);
      saveDraft();
      renderAtPosition('#chat-text');
      break;
    case 'chat-join': {
      const job=find(value);
      if(route!=='chat'||chatId!==value||!job||job.excluded||job.state==='contact') break;
      if(await updateJob(value,{state:'contact'})) {
        chatDirect=false;
        spaceStates[store.mode]={...spaceStates[store.mode],chatDirect:false};
        save();
        renderAtPosition('#chat-text');
        say('已加入待沟通。',true);
      }
      break;
    }
    case 'chat-pick':
      if(!communicationQueue().some(job=>job.id===value)) break;
      setChat(value);
      renderAtPosition('.chat-queue-item[aria-pressed="true"]');
      if(matchMedia('(max-width: 700px)').matches) $('.chat-editor').scrollIntoView({block:'start'});
      break;
    case 'chat-queue':$('#chat-queue-panel')?.scrollIntoView({block:'start'});$('.chat-queue-item')?.focus({preventScroll:true});break;
    case 'next-chat':{
      $('#chat-extra-menu:popover-open')?.hidePopover();
      const next=nextCommunicationJob();
      if(next) {
        setChat(next.id);
        renderAtPosition('.chat-queue-item[aria-pressed="true"]');
      }
      break;
    }
    case 'hand-write':
      handWriting=true;
      render('chat-text');
      break;
    case 'generate': {
      $('#chat-extra-menu:popover-open')?.hidePopover();
      const guide=guideDraftAtEditor();
      if(guide&&!guideHasSelectedFact(guide)) {
        revealGuideTarget($('[data-guide-target]'));
        break;
      }
      const generate=find(chatId)?.kind==='product'?generateProductDraft:presetDraft;
      if(chatInput.trim()) confirmAction('重新生成文案？',guide?
        '将基于本轮勾选经历生成一份新草稿。已有文案及手写编辑会保留。':
        '确认后会基于当前勾选经历生成新草稿并替换现有编辑内容。',generate);
      else await generate();
      break;
    }
    case 'copy':case 'copy-next':{
      if(draftNeedsReview()){say('引用经历已变化，请先核对或重新生成。');break;}
      if(!chatInput.trim()){say('请先填写或生成沟通文案。');break;}
      const copiedJob=chatId, copiedText=chatInput;
      if(find(copiedJob)?.kind==='product') {
        const prior=productDraft?.posting===copiedJob?productDraft:null;
        const base=store.productDraftEdits?.[copiedJob];
        try {
          const {drafts}=await api.request('/postings/'+copiedJob+'/drafts');
          if(route!=='chat'||chatId!==copiedJob||chatInput!==copiedText) break;
          const source=prior?drafts.find(item=>item.id===prior.id):null;
          if((prior&&(!source||source.version!==prior.version||source.needs_review))||
              (base?.baseId&&(base.baseId!==source?.id||base.baseVersion!==source.version))) {
            if(prior) {productDraft={...prior,needs_review:true};updateProductDraftStatus();}
            say('原草稿已有变更，请核对或重新生成。');
            break;
          }
        } catch(error) {showProblem(error);break;}
      }
      try {
        await navigator.clipboard.writeText(copiedText);
        if(action==='copy-next'&&route==='chat'&&chatId===copiedJob) await act('next-chat');
        say(action==='copy-next'?'已复制「'+(find(copiedJob)?.title||'上一岗位')+'」的文案。':'已复制。岗位进度保持原状。');
      } catch {
        const editor=$('#chat-text');
        editor?.focus();editor?.select();
        say('请按 Ctrl+C 复制已选中的文案。');
      }
      break;
    }
  }
}

document.addEventListener('click',e=>{
  const citation=e.target.closest('.chat-cited > summary');
  if(citation) requestAnimationFrame(()=>{
    if(citation.isConnected&&citation.parentElement.open) {
      acknowledgeGuideCitation();
      evidenceSpotlight?.scheduleLayout();
    }
  });
  const card=e.target.closest('.evidence-card');
  if(card&&!e.target.closest('button, a')&&!getSelection()?.toString()) {
    const trigger=card.querySelector('[data-evidence-start]');
    if(trigger) void act(trigger.dataset.act).catch(showProblem);
    return;
  }
  const b=e.target.closest('[data-act]');
  if(!b?.isConnected||b.disabled) return;
  if(b.dataset.act==='jump-quote') e.preventDefault();
  if(b.dataset.act.startsWith('decision:')&&e.detail>1) return;
  void act(b.dataset.act,b.dataset.resultId).catch(showProblem);
});
document.addEventListener('input',event=>{
  const input=event.target;
  if(input.id==='board-q') setFilter('q',input.value);
  if(input.id==='analysis-q') {aq=input.value;analysisPg=1;renderSearch('analysis');rememberAnalysis();}
  if(input.id==='paste') {
    productPreview=null;
    importText=input.value;
    store.importDraft=importText;
    importReview=[];
    $('.discovery-review')?.remove();
    saveSoon();
    syncGuide();
  }
  if(input.id==='chat-text') {
    handWriting=true;
    chatInput=input.value;
    if(find(chatId)?.kind==='experience') (store.draftOrigins??={})[chatId]='manual';
    autoGrowChat();
    saveDraft();
  }
  const form=input.closest('form[data-form]');
  if(form?.dataset.form==='mock-profile'&&input.name) {
    recordProfileEdit(form);
    syncGuide();
  }
  if(form?.dataset.form==='platform'&&input.name) {
    const platform=form.dataset.platform;
    store.platformDrafts={...store.platformDrafts,[platform]:{...store.platformDrafts?.[platform],[input.name]:input.value}};
    save();
  }
  if(form?.dataset.form==='analysis-settings'&&input.name) {
    store.analysisSettingsDraft={...store.analysisSettingsDraft,[input.name]:input.value};
    saveSoon();
  }
  if(form?.dataset.form==='save-view'&&input.name==='name') {
    store.viewNameDraft=input.value;
    save();
  }
  if(form?.dataset.form==='profile'&&input.name) {
    if(input.id==='facts') {
      $('input[name=confirm]').checked=false;
      store.profileDraft.confirm=false;
    }
    store.profileDraft[input.name]=input.type==='checkbox'?input.checked:input.value;
    saveSoon();
  }
});
document.addEventListener('change',async event=>{
  const input=event.target, id=input.id;
  if(route==='workbench') {
    const field=id.replace(/^m-/,'');
    if(Object.hasOwn(filter,field)&&field!=='q') {
      setFilter(field,input.type==='checkbox'?input.checked:input.value,id);
      return;
    }
  }
  if(id==='professional') {
    store.professional=input.checked;
    if(input.checked&&!store.proVisited) {
      store.columns=[...new Set([...store.columns,'fit','tags'])];
      store.proVisited=true;
    }
    save();renderAtPosition('#professional');
  } else if(input.dataset.column) {
    const name=input.dataset.column;
    store.columns=input.checked?[...new Set([...store.columns,name])]:store.columns.filter(key=>key!==name);
    save();renderAtPosition(`[data-column="${name}"]`);
  } else if(id==='saved-view') {
    if(Object.hasOwn(store.views,input.value)) applyView(store.views[input.value]);
  } else if(input.dataset.pick) {
    input.checked?select.add(input.dataset.pick):select.delete(input.dataset.pick);
    syncBulkBar();
  } else if(id==='check-page'||id==='mobile-check-page') {
    for(const job of lastCurrent) input.checked?select.add(job.id):select.delete(job.id);
    syncBulkBar();
  } else if(input.dataset.state) {
    const job=input.dataset.state;
    if(await updateJob(job,{state:input.value})) {
      renderAtPosition(`[data-state="${job}"]`);
      const more=$('#detail-progress');
      if(more&&!more.matches(':popover-open')) more.showPopover();
      restoreFocus(`[data-state="${job}"]`);
      say('进度已更新。',true);
    }
  } else if(input.dataset.keepIndex!==undefined) {
    const index=Number(input.dataset.keepIndex);
    if(input.checked) productPreview.keep.add(index);
    else productPreview.keep.delete(index);
    updateImportButton();
  } else if(input.dataset.fact!==undefined) {
    const index=input.dataset.fact;
    const guide=guideDraftAtEditor();
    if(guide) {
      const checked=new Set(guide.checkedFacts);
      input.checked?checked.add(index):checked.delete(index);
      guide.checkedFacts=[...checked];
      const versions=guide.checkedFactVersions??={};
      if(input.checked) versions[index]=productFacts().find(fact=>fact.id===index)?.version;
      else delete versions[index];
      save();
      syncGuide();
      return;
    }
    chatRefs=input.checked?[...chatRefs,index]:chatRefs.filter(ref=>ref!==index);
    if(chatId) {
      if(chatRefs.length) store.chatFacts[chatId]=[...chatRefs];
      else delete store.chatFacts[chatId];
      // Selecting a fact only records the current choice. The draft keeps the
      // evidence snapshot it was generated with until regeneration or explicit review.
      save();
      $('.chat-facts-count').textContent='已选 '+chatRefs.length+' 条';
      syncGuide();
    }
  } else if(id==='analysis-scope') {
    analysisScope=input.value;analysisSelect.clear();store.focusedTask='';estimate='';rememberAnalysis();renderAtPosition('#analysis-scope');
  } else if(id==='simulate-issue') {
    analysisIssue=input.checked;
  } else if(input.dataset.analysisSingle) {
    const job=input.dataset.analysisSingle;
    analysisSelect=new Set([job]);
    store.focusedTask='';
    estimate='';
    rememberAnalysis();
    renderAtPosition(`[data-analysis-single="${job}"]`);
  } else if(input.dataset.analysis) {
    const job=input.dataset.analysis;
    input.checked?analysisSelect.add(job):analysisSelect.delete(job);
    store.focusedTask='';
    rememberAnalysis();
    renderAtPosition(`[data-analysis="${job}"]`);
  } else if(id==='analysis-all') {
    for(const picker of $$('[data-analysis]')) input.checked?analysisSelect.add(picker.dataset.analysis):analysisSelect.delete(picker.dataset.analysis);
    store.focusedTask='';
    rememberAnalysis();
    renderAtPosition('#analysis-all');
  } else if(id==='file') {
    const file=input.files?.[0];
    importError='';importReview=[];fileText='';fileName=file?.name||'';productPreview=null;
    if(file?.size>524288) importError='这个文件超过 512 KiB，请拆分后再试。';
    else if(file) {
      try {
        fileText=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
        fileFormat=/\.csv$/i.test(file.name)?'csv':/\.json$/i.test(file.name)?'json':'paste';
      } catch {
        importError='无法读取这个文件，请重选。';
      }
    }
    renderAtPosition('#file');
  } else if(id==='resume-file') {
    const file=input.files?.[0];
    resumeFile='';resumeLabel='';
    if(file) {
      if(!/\.txt$/i.test(file.name)||file.size>250_000) resumeLabel='请选择不超过 250 KB 的 TXT 文件。';
      else {
        try {resumeFile=(await file.text()).slice(0,16_000);resumeLabel='仅显示本地文件内容预览，未自动提取或保存。';}
        catch {resumeLabel='无法读取这个文件，请重选。';}
      }
    }
    renderAtPosition('#resume-file');
  }
});
document.addEventListener('submit',async event=>{
  const form=event.target;
  event.preventDefault();
  const values=Object.fromEntries(new FormData(form));
  switch(form.dataset.form) {
    case 'quick-add':{
      const text=String(values.text||'');
      const outcome=await prepareQuickAdd(text);
      if(outcome?.error){const box=$('#quick-add-error');if(box){box.textContent=outcome.error;box.hidden=false;}say(outcome.error);}
      break;
    }
    case 'favorite-excludes':{
      const selection=favoritePairs(activeExperience).filter((_,i)=>values['pair.'+i]);
      if(!selection.length){say('请至少选择一条收藏记录。');break;}
      let added=0;
      for(const job of selection) added+=Number(addRule(store.exclusions,'pair',job,ruleMetadata('轻量收藏演示','历史收藏，避免再次处理')));
      favoriteMode='';showExclusions=true;pendingExclusionFocus=true;profileTab='exclusions';save();navigate('profile');say('已添加 '+added+' 条岗位级排除。');
      break;
    }
    case 'exclusion-rule':{
      const job=find(values.job),reason=values.reason.trim();
      if(!job||!reason||!Object.hasOwn(scopeNames,values.scope)) break;
      if(job.kind==='product') {
        if(values.scope!=='record') {say('当前工作区支持排除单条岗位。');break;}
        if(await changeProductState(job,{excluded:true})) {renderAtPosition();say('已排除该岗位。');}
        break;
      }
      const commit=()=>{
        const added=addRule(store.exclusions,values.scope,job,ruleMetadata('手动添加',reason));
        showExclusions=true;pendingExclusionFocus=true;save();renderAtPosition();if(route==='profile') focusExclusionManager();say(added?'排除规则已添加。':'已有相同范围的规则。');
      };
      if(values.scope==='company') confirmAction('添加公司排除规则？','公司规则保存在当前浏览器工作区。正式导入的岗位可在工作台逐条排除。',commit);
      else commit();
      break;
    }
    case 'mock-profile':await saveProductProfile(form);break;
    case 'mock-add-fact':await addProductFact(values);break;
    case 'mock-edit-fact':
      await addProductFact(values,{id:form.dataset.factId,version:Number(form.dataset.factVersion)});
      break;
    case 'profile':{
      const previousFacts=store.profile.facts;
      const facts=String(values.facts||'').split('\n').map(line=>line.trim()).filter(Boolean);
      if(facts.length&&!values.confirm){say('先核对并确认经历，再保存。');return;}
      const fields=profileFields.map(([key])=>key);
      store.profile={...store.profile,...Object.fromEntries(fields.map(key=>[key,(values[key]||'').trim()])),facts};
      store.profileDraft={};
      if(JSON.stringify(facts)!==JSON.stringify(previousFacts)) {
        for(const [id,refs] of Object.entries(store.chatFacts)) {
          if(store.drafts[id]) store.draftEvidence[id]??=refs.map(ref=>previousFacts.find(fact=>factId(fact)===ref)).filter(Boolean);
        }
        store.chatFacts=Object.fromEntries(Object.entries(store.chatFacts).map(([id,refs])=>[id,[...new Set(refs.filter(ref=>facts.some(fact=>factId(fact)===ref)))]]));
        chatRefs=store.chatFacts[chatId]||[];
      }
      renderAtPosition();
      if(save()) say('求职资料已保存。');
      break;
    }
    case 'analysis-settings':
      store.profile={...store.profile,model:values.model,policy:values.policy};
      delete store.analysisSettingsDraft;
      if(save()) say('演示设置已保存。');
      break;
    case 'repair':{
      const rowIndex=Number(form.dataset.row);
      const rows=importReview.map(({row},i)=>i===rowIndex?{...row,...values}:row);
      await prepareProductImport(rows);
      break;
    }
    case 'platform':{
      const key='platform-'+form.dataset.platform;
      store.prefs[key]={...store.prefs[key],city:values.city.trim(),keywords:values.keywords.trim()};
      if(store.platformDrafts) delete store.platformDrafts[form.dataset.platform];
      if(save()) say('演练范围已保存。平台仍未连接。');
      break;
    }
    case 'save-view':{
      const name=values.name.trim();
      if(!name) {say('请填写视图名称。');return;}
      if(Object.keys(store.views).length>=20&&!Object.hasOwn(store.views,name)) {say('最多保留 20 个视图，可以输入旧名称覆盖。');return;}
      const saveView=()=>{
        store.views={...store.views,[name]:captureView()};
        delete store.viewNameDraft;
        save();renderAtPosition('#saved-view');
        $('#saved-view').value=name;
        say('常用视图已保存。');
      };
      if(Object.hasOwn(store.views,name)) confirmAction('覆盖同名视图？',name,saveView);
      else saveView();
      break;
    }
  }
});
document.addEventListener('keydown',e=>{
  if($('dialog[open]')) return;
  if(e.repeat&&['Enter',' '].includes(e.key)&&e.target.closest('.decision-bar')) {e.preventDefault();return;}
  const editing=e.target.closest?.('input,textarea,select,[contenteditable=true]');
  if(e.key==='Escape'&&!e.defaultPrevented&&!$(':popover-open')) {
    if(visibleGuide()&&!editing) {e.preventDefault();void act('guide-mode:closed');return;}
    if(peek&&route==='workbench'&&!visibleGuide()) {void act('close-peek');return;}
  }
  if(route==='workbench'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!editing&&e.key==='/'&&!e.repeat) {
    e.preventDefault();$('#board-q')?.focus();
  }
});
let stateTimer;
window.addEventListener('scroll',()=>{
  clearTimeout(stateTimer);
  stateTimer=setTimeout(()=>{if(renderedRoute===route) captureModuleState();},350);
},{passive:true});
window.addEventListener('pagehide',()=>{
  clearTimeout(stateTimer);
  if(!leavingWorkspace) {flushSave();captureModuleState();}
});
window.addEventListener('pageshow',event=>{
  if(!event.persisted) return;
  if(leavingWorkspace) location.reload();
  else if(workspaceNeedsSync()) sync();
});
window.addEventListener('popstate',()=>{if(workspaceNeedsSync()) sync();});
window.addEventListener('hashchange',sync);
await loadProduct().catch(()=>{boot=null;console.warn('Local workspace unavailable');});
if(boot) {
  try { profileEdit=JSON.parse(sessionStorage.getItem(profileEditKey())); } catch {}
}
let guideEntry;
try {
  const pending=JSON.parse(sessionStorage.getItem('jobpilot.guide.entry'));
  sessionStorage.removeItem('jobpilot.guide.entry');
  if(pending?.workspace===activeExperience&&pending.epoch===currentWorkspaceEpoch()) guideEntry=true;
} catch {}
if(activeExperience==='tutorial'&&boot) {
  try {
    const next=sessionStorage.getItem('jobpilot.tutorial.next');
    sessionStorage.removeItem('jobpilot.tutorial.next');
    if(next===boot.workspace_id) store.guide=makeGuide(boot.workspace_id);
  } catch {}
}
sync();
if(activeExperience==='tutorial'&&boot&&guideEntry) showTutorialOpening();
await reconcileGuideDraft().catch(()=>{});
if(!boot&&activeScopeMode()!=='qa') say('本地测试工作区暂不可用，请检查本地候选服务并刷新。');
setInterval(()=>void pollProduct(),500);
