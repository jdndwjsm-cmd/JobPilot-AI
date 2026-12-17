(function(){
 const media=matchMedia('(max-width:768px)');
 const copy={"帮你找岗、分析岗位是否适合你，并准备招呼语。": "找工作、选岗位、准备招呼语。", "填写经历和求职意向，帮助系统匹配岗位。": "填写经历与求职意向。", "AI 制定计划，确认后搜索并评估岗位。": "你确认计划，AI 帮你找岗。", "在 BOSS 直聘和智联设置搜索条件，过滤重复岗位。": "设置条件，搜索两大招聘平台。", "查看匹配分数和理由，自主选择岗位。": "看分数和理由，自己选岗位。", "根据岗位要求修改草稿，确认后自行发送。": "编辑招呼语，由你决定是否发送。", "整理上次沟通后新增的收藏，避免重复处理。": "整理新增收藏，避免重复沟通。", "查找历史岗位、核对原文，并检查检索效果。": "查历史岗位、看原文、测效果。", "AI 帮你找岗、评估、准备沟通，最终选择由你决定。": "AI 帮忙，最终由你决定。", "输入求职目标或选择快捷目标，点击「制定计划」，确认计划后再执行。也可通过「模块」手动体验。": "选择求职目标，制定计划后确认执行。", "选择 BOSS 或智联，设置搜索条件，体验模拟搜索。": "设置条件，体验模拟寻岗。", "查看岗位档案，选择岗位后体验批量操作。": "选中岗位，即可批量操作。", "查看示例个人资料、运行设置和历史档案。": "查看资料、设置及历史。", "查看历史记录与岗位快照。": "查看历史岗位与记录。", "确认计划后，AI 开始搜索和评估岗位。": "确认后，AI 寻岗并评估。", "可以修改计划，再决定是否执行": "可修改计划", "支持 BOSS 直聘和智联招聘": "BOSS / 智联", "历史记录，不代表仍在招聘": "历史岗位，非实时招聘", "判断检索结果是否符合题目要求": "核对检索结果", "点击来源可查看岗位原文": "查看岗位原文", "标注进度不是准确率": "进度 ≠ 准确率", "选岗和发送消息由你决定": "选岗、发送由你决定", "AI 协助或自行操作": "AI 或手动", "选择岗位，查看要求和草稿": "选择岗位，编辑草稿", "可以复制招呼语或导出 Word": "复制或导出 Word", "8 个已沟通岗位已同步至排除清单": "8 岗已加入排除清单", "3 份新增岗位资料待导出": "3 份资料待导出", "▲ 上次沟通位置 · 星辰智能装备": "▲ 上次沟通位置", "最新评估批次": "最新一轮", "先制定计划，经你确认后再执行": "确认计划后再执行", "分析岗位能力要求": "岗位要求", "分析个人能力差距": "我的能力差距", "分析我的能力差距": "我的能力差距", "尚未连接扩展 · 请先通过右上角「连接设置」完成配对与绑定": "扩展未连接，请先完成连接设置", "完成配对与小号标签绑定后，此处展示逐岗采集明细与岗评交接状态": "连接后显示采集结果。", "尚未连接 BOSS 小号扩展": "BOSS 扩展未连接", "BOSS 岗探（小号）": "BOSS 岗探", "本轮采集明细": "采集记录", "更新沟通进度": "更新进度", "采集新增未沟通 JD": "采集新增 JD", "导出全部未导出 JD": "导出待处理 JD", "同步收藏岗位至排除清单": "同步排除清单", "上一批最后沟通的岗位": "上次沟通岗位", "份 JD 尚未导出": "份待导出", "个岗位已同步": "岗已同步", "导出选中 JD": "导出所选", "同步至排除清单": "同步排除", "仅搜索历史岗位，不查询实时招聘信息": "仅查历史岗位，非实时招聘。", "来自近期评估入库快照，可直接核对 JD 原文依据或对照相似岗位。": "来自历史岗位，可核对原文。", "知识库测评 ›": "测评 ›", "知识库管理 ›": "管理 ›", "公司规模 300–499 人，符合 AI 岗不限规模的筛选条件": "300–499 人，AI 岗不限规模。", "汽车零部件与电子制造场景，主导设备运维助手与质检方案部署": "汽车与电子制造，设备运维及质检部署。", "个人资料与配置": "资料与配置", "个人求职资料": "个人资料", "AI 模型与配置": "模型设置", "默认思考强度": "思考强度", "合成示例：业务流程梳理、数据分析与项目协作": "示例：流程、数据与项目协作", "AI 应用实施 / 数字化产品经理 / 业务分析": "AI 实施 / 数字化 / 业务分析", "按岗探与岗评规则执行，自动对照排除清单去重": "按规则筛选，自动去重。", "默认不选中任何岗位，由本人确认后加入沟通助手": "由你确认后加入沟通助手。", "仅生成可编辑草稿，支持本地导出，严禁自动发送": "仅生成草稿，不自动发送。", "最近本机操作日志": "最近操作", "· 仅校验新增未沟通范围，未改动历史记录": "· 核对新增收藏", "· 已索引 11 份本地岗位快照，支持离线检索": "· 已收录 11 份岗位", "· 等待本人确认后启动双平台寻岗": "· 等待确认计划"}, titles={"制造数字化与 AI 应用实施专家": "制造业 AI 实施专家", "FDE 前置部署工程师（工业 AI）": "工业 AI 前置部署", "AI 产品经理（供应链与排产）": "供应链 AI 产品经理", "数字化转型项目经理（IE/MES）": "数字化项目经理", "AI 解决方案架构师（制造交付）": "制造业 AI 方案架构师", "工业工程与数字化改善专家": "工业工程与数字化", "汇川生态伙伴·精工数智": "精工数智", "华东精密电子集团": "华东精密电子"};
 const original=new Map(),foldState=new Map(); let queued=false;
 function makeFold(key,label,container,nodes,grid=false){
   if(!nodes.length||container.querySelector('[data-m31-fold="'+key+'"]'))return;
   const detail=document.createElement('details');detail.className='m31-fold';detail.dataset.m31Fold=key;detail.open=foldState.get(key)||false;
   const summary=document.createElement('summary');summary.className='m31-summary';summary.textContent=label;detail.append(summary);
   const body=document.createElement('div');body.className=grid?'m31-model-grid':'m31-fold-body';detail.append(body);
   nodes[0].before(detail);nodes.forEach(n=>body.append(n));
   detail.addEventListener('toggle',()=>foldState.set(key,detail.open));
 }
 function updateFolds(){
   if(!media.matches){document.querySelectorAll('[data-m31-fold]').forEach(d=>{const body=d.lastElementChild;d.replaceWith(...body.childNodes);});return;}
   const root=document.querySelector('#viewRoot');if(!root)return;
   const f=root.querySelector('.filter-grid-compact');if(f&&!f.closest('[data-m31-fold]'))makeFold('filters','筛选与排序',f.parentElement,[f]);
   const g=root.querySelector('.c6-gen-controls');if(g)makeFold('models','生成设置',g,[...g.querySelectorAll(':scope > .c6-field')],true);
   const jd=root.querySelector('.c6-col-right');if(jd){const title=jd.querySelector(':scope > .c6-jd-title'),body=jd.querySelector(':scope > .c6-jd-body');if(title&&body)makeFold('jd','查看岗位全文',jd,[title,body]);}
 }
 const allowed='.main';
 const listTitles='.rec-name,.job-row,.b9-table,.k8-job-row,.c6-item-ti,.c6-item-co';
 function apply(){queued=false;updateFolds();
  if(!media.matches){for(const [n,v] of original)if(n.isConnected&&n.nodeValue===v.after)n.nodeValue=v.before;original.clear();return;}
  for(const n of original.keys())if(!n.isConnected)original.delete(n);
  const roots=[...document.querySelectorAll(allowed)];
  for(const root of roots){const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
   while(n=walk.nextNode()){
    const par=n.parentElement;if(!par||par.closest('script,style,textarea,input,select,option,svg,.c6-jd-body,.p3-jd-scroll,.k8-quote-box,.modal-body,.drawer-body'))continue;
    if(original.has(n)){if(n.nodeValue===original.get(n).after)continue;original.delete(n);}
    const v=n.nodeValue.trim(); let next=Object.prototype.hasOwnProperty.call(copy,v)?copy[v]:null;
    if(par.closest(listTitles)&&Object.prototype.hasOwnProperty.call(titles,v))next=titles[v];
    if(par.closest('.b9-cutoff-desc')&&v.startsWith('上方为新增未沟通范围'))next='上方为本次新增未沟通岗位';
    if(par.closest('.b9-meta')&&/ · \d+字 · /.test(v))next=v.replace(/ · \d+字 · /,' · ');
    if(par.closest('.b9-batch-count')&&/^已选中 \d+ 个岗位$/.test(v))next=v.replace('已选中','已选').replace(' 个岗位',' 岗');
    if(par.closest('.main')&&/^将 \d+ 个岗位加入沟通助手$/.test(v))next=v.replace(/^将 /,'加入 ').replace(' 个岗位加入沟通助手',' 岗到沟通助手');
    if(next!==null&&next!==v){const before=n.nodeValue,after=before.replace(v,next);original.set(n,{before,after});n.nodeValue=after;}
   }
  }
 }
 function schedule(){if(!queued){queued=true;queueMicrotask(apply);}}
 new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true});
 media.addEventListener('change',schedule);apply();
})();
