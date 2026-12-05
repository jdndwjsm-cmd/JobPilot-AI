const edge=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
const intersect=(a,b)=>edge(Math.max(a.left,b.left),Math.max(a.top,b.top),Math.min(a.right,b.right),Math.min(a.bottom,b.bottom));
const clamp=(v,min,max)=>Math.max(min,Math.min(v,Math.max(min,max)));

export function spotlightBounds(target, region, bounds, coachHeight) {
  const hit=intersect(target,bounds);
  if(hit.width<3||hit.height<3) return null;
  const context=region?intersect(region,bounds):hit;
  const space=Math.max(hit.height,bounds.height-coachHeight-27);
  const top=clamp(context.top,hit.bottom-space,hit.top);
  const bottom=Math.max(hit.bottom,Math.min(context.bottom,top+space));
  return intersect(edge(Math.min(hit.left,context.left)-7,top-7,Math.max(hit.right,context.right)+7,bottom+7),bounds);
}

export function coachPosition(hole, area, width, height) {
  const gap=13;
  const x=clamp(hole?.left??area.left,area.left,area.right-width);
  const y=clamp(hole?.top??area.top,area.top,area.bottom-height);
  if(!hole) return {x:area.right-width,y:area.bottom-height,side:'none'};
  if(hole.right+gap+width<=area.right) return {x:hole.right+gap,y,side:'right'};
  if(hole.left-gap-width>=area.left) return {x:hole.left-gap-width,y,side:'left'};
  const above=hole.top-area.top, below=area.bottom-hole.bottom;
  if(below>=height+gap) return {x,y:hole.bottom+gap,side:'below'};
  if(above>=height+gap) return {x,y:hole.top-gap-height,side:'above'};
  return {x,y:above>=below?area.top:Math.max(area.top,area.bottom-height),side:'near'};
}

let live;
const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const narrow=globalThis.matchMedia?.('(max-width: 700px), (pointer: coarse)');
const easing='cubic-bezier(.2,.72,.24,1)';
const modal=()=>document.querySelector('dialog[open], :popover-open');

function areaFor(target) {
  const v=window.visualViewport;
  const top=v?.offsetTop??0, left=v?.offsetLeft??0;
  const base=edge(left,top,left+(v?.width??document.documentElement.clientWidth),top+(v?.height??innerHeight));
  let topBar=base.top, bottomBar=base.bottom, targetBottom=bottomBar;
  const dock=target?.closest('.detail-frame > .decision-bar')??null;
  const header=document.querySelector('.top');
  const headerRect=header?.getBoundingClientRect();
  if(headerRect?.height&&headerRect.top<=base.top+2) topBar=Math.max(topBar,headerRect.bottom);
  for(const bar of document.querySelectorAll('.mobile-nav,.peek.detail-frame > .decision-bar,.bulk.bulk-float,.mobile-confirm:not(.is-covered)')) {
    const rect=bar.getBoundingClientRect();
    if(!rect.height||rect.bottom>base.bottom+2||rect.top<base.top+base.height*.6) continue;
    bottomBar=Math.min(bottomBar,rect.top);
    if(!bar.contains(target)) targetBottom=Math.min(targetBottom,rect.top);
  }
  const dockRect=dock?.getBoundingClientRect();
  if(dockRect?.height&&dockRect.top<base.top+base.height*.4) topBar=Math.max(topBar,dockRect.bottom);
  return {
    coach:edge(base.left+9,topBar+8,base.right-9,bottomBar-8),
    target:edge(base.left,dock||header?.contains(target)?base.top:topBar,base.right,targetBottom),
    dock,
  };
}

function clippingArea(target, area) {
  let rect=area;
  for(let node=target.parentElement;node&&node!==document.body;node=node.parentElement) {
    const style=getComputedStyle(node);
    const x=/auto|scroll|hidden|clip/.test(style.overflowX);
    const y=/auto|scroll|hidden|clip/.test(style.overflowY);
    if(!x&&!y) continue;
    const box=node.getBoundingClientRect();
    rect=intersect(rect,edge(x?box.left:rect.left,y?box.top:rect.top,x?box.right:rect.right,y?box.bottom:rect.bottom));
  }
  return rect;
}

function put(el,x,y) {
  el.style.left=Math.round(x)+'px';
  el.style.top=Math.round(y)+'px';
}

function evidenceOpening(host, evidence, hole) {
  const mask=host.querySelector('.guide-context-mask');
  const visible=evidence?.isConnected&&evidence.getClientRects().length;
  const raw=visible&&evidence.getBoundingClientRect();
  const bounds=raw&&intersect(raw,clippingArea(evidence,areaFor(evidence).target));
  const overlap=bounds&&hole&&intersect(bounds,hole);
  const usable=bounds&&bounds.width>0&&bounds.height>0&&overlap&&
    (overlap.width<=0||overlap.height<=0);
  mask.toggleAttribute('hidden',!usable);
  host.classList.toggle('has-guide-context',Boolean(usable));
  if(!usable) return null;
  const path=rect=>`M${rect.left} ${rect.top}H${rect.right}V${rect.bottom}H${rect.left}Z`;
  mask.firstElementChild.setAttribute('d',path(edge(0,0,innerWidth,innerHeight))+path(hole)+path(bounds));
  return bounds;
}

function layout(session) {
  const {host,model}=session;
  const coach=host.querySelector('.guide');
  const shade=host.querySelector('.guide-aperture');
  if(!coach||!shade) return;
  if(modal()) {
    host.dataset.suspended='true';
    session.marker?.cancel();
    session.marker=null;
    session.last=null;
    return;
  }
  delete host.dataset.suspended;
  const target=model.control?.isConnected?model.control:null;
  let area=areaFor(target);
  const changed=session.key!==model.key;
  const sameRoute=session.route===model.route;
  const coachSpace=Math.max(76,area.coach.height*.46);
  coach.style.setProperty('--coach-max',coachSpace+'px');
  coach.style.width=model.docked?'':Math.min(304,area.coach.width)+'px';
  coach.style.removeProperty('max-height');
  let raw=target?.getBoundingClientRect();
  let allowed=target?clippingArea(target,area.target):null;
  let hit=raw&&intersect(raw,allowed);
  const shouldReveal=changed||session.control!==target;
  session.control=target;
  if(target&&shouldReveal&&target.getClientRects().length&&
    (!hit||hit.height<Math.min(30,raw.height*.8)||hit.width<Math.min(30,raw.width*.8))) {
    target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    raw=target.getBoundingClientRect();
    area=areaFor(target);
    allowed=clippingArea(target,area.target);
    hit=intersect(raw,allowed);
  }
  const height=coach.getBoundingClientRect().height;
  const width=coach.getBoundingClientRect().width;
  const region=model.region?.isConnected?model.region.getBoundingClientRect():null;
  const hole=raw&&spotlightBounds(raw,region,allowed,height);
  host.dataset.offscreen=String(Boolean(model.control&&!hole));
  host.dataset.motion=motion.matches?'reduced':'normal';
  const context=evidenceOpening(host,model.evidence,hole);
  let placement=coachPosition(hole,area.coach,width,height);
  if(!model.docked&&context&&intersect(context,edge(placement.x,placement.y,placement.x+width,placement.y+height)).width>0&&
      intersect(context,edge(placement.x,placement.y,placement.x+width,placement.y+height)).height>0) {
    const right=area.coach.right-width;
    if(right>=context.right+8) placement={...placement,x:right};
  }
  coach.dataset.side=model.docked?'docked':placement.side;
  // A fixed action bar is a separate surface. Land there directly so the
  // moving aperture never highlights the gap between the body and the bar.
  const animate=Boolean(!model.docked&&hole&&changed&&sameRoute&&session.last?.dock===area.dock&&!motion.matches);
  const repositioned=session.last&&hole&&['left','top','right','bottom'].some(key=>session.last.hole[key]!==hole[key]);
  if(changed||!hole||repositioned) {
    shade.classList.toggle('is-moving',animate);
    coach.classList.toggle('is-moving',animate);
  }
  if(animate) {
    coach.getBoundingClientRect();
    shade.getBoundingClientRect();
  }
  if(!model.docked) put(coach,placement.x,placement.y);
  if(hole) {
    const pointer=host.querySelector('.guide-pointer');
    const point={x:clamp(hit.right-9,hole.left+10,hole.right-10),y:clamp(hit.bottom-6,hole.top+10,hole.bottom-10)};
    if(!model.docked&&placement.side==='near') coach.style.maxHeight=Math.max(66,
      placement.y===area.coach.top?hole.top-area.coach.top-7:area.coach.bottom-hole.bottom-7)+'px';
    else coach.style.removeProperty('max-height');
    const vertical=placement.side==='left'||placement.side==='right';
    coach.style.setProperty('--arrow',clamp(
      vertical?(hit.top+hit.bottom)/2-placement.y:(hit.left+hit.right)/2-placement.x,
      12,(vertical?height:width)-18)+'px');
    put(shade,hole.left,hole.top);
    shade.style.width=Math.round(hole.width)+'px';
    shade.style.height=Math.round(hole.height)+'px';
    shade.hidden=false;
    pointer.hidden=false;
    put(pointer,point.x,point.y);
    if(changed||!session.last) {
      session.marker?.cancel();
      if(!motion.matches) {
        const dx=animate&&!narrow.matches?clamp(session.last.point.x-point.x,-180,180):0;
        const dy=animate&&!narrow.matches?clamp(session.last.point.y-point.y,-130,130):0;
        session.marker=pointer.animate([
          {transform:`translate(${dx}px,${dy}px) scale(${narrow.matches ? .72 : .92})`,opacity:.25},
          {transform:'translate(0,0) scale(1.08)',opacity:1,offset:.76},
          {transform:'translate(0,0) scale(1)',opacity:1},
        ],{duration:290,easing});
      }
      host.dispatchEvent(new CustomEvent('jobpilot:guide-spotlight',{bubbles:true,detail:{
        key:model.key,route:model.route,from:session.last?.hole??null,to:hole,
        motion:motion.matches?'static':animate?'glide':'arrive',
        marker:motion.matches?'static':narrow.matches?'tap':'pointer',
      }}));
    }
    session.last={hole,point,dock:area.dock};
  } else {
    shade.hidden=true;
    host.querySelector('.guide-pointer').hidden=true;
    coach.style.removeProperty('max-height');
    session.last=null;
  }
  if(!hole&&model.control) return;
  session.key=model.key;
  session.route=model.route;
}

export function clearGuideSpotlight() {
  if(!live) return;
  live.events.abort();
  live.resize.disconnect();
  cancelAnimationFrame(live.frame);
  live.marker?.cancel();
  live.host.querySelector('.guide-aperture')?.remove();
  live.host.querySelector('.guide-pointer')?.remove();
  live.host.querySelector('.guide-context-mask')?.remove();
  live.host.classList.remove('has-guide-context');
  delete live.host.dataset.suspended;
  delete live.host.dataset.offscreen;
  live=null;
}

export function showGuideSpotlight(host,model) {
  if(live?.host!==host) {
    clearGuideSpotlight();
    const shade=document.createElement('div');
    shade.className='guide-aperture';
    shade.hidden=true;
    shade.setAttribute('aria-hidden','true');
    const pointer=document.createElement('div');
    pointer.className='guide-pointer';
    pointer.hidden=true;
    pointer.setAttribute('aria-hidden','true');
    pointer.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 3l15 10-7 1.1-3.3 6.3Z" fill="currentColor" stroke="#fff8e7" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    const mask=document.createElementNS('http://www.w3.org/2000/svg','svg');
    mask.classList.add('guide-context-mask');
    mask.setAttribute('aria-hidden','true');
    mask.setAttribute('hidden','');
    mask.append(document.createElementNS(mask.namespaceURI,'path'));
    host.prepend(mask,shade,pointer);
    const session={host,events:new AbortController(),key:'',route:'',frame:0};
    session.schedule=()=>{
      if(!session.frame) session.frame=requestAnimationFrame(()=>{
        session.frame=0;
        layout(session);
      });
    };
    session.resize=new ResizeObserver(session.schedule);
    const options={signal:session.events.signal,passive:true};
    window.addEventListener('resize',session.schedule,options);
    window.addEventListener('scroll',session.schedule,{...options,capture:true});
    window.visualViewport?.addEventListener('resize',session.schedule,options);
    window.visualViewport?.addEventListener('scroll',session.schedule,options);
    document.addEventListener('toggle',session.schedule,{...options,capture:true});
    document.addEventListener('focusin',session.schedule,options);
    motion.addEventListener('change',session.schedule,options);
    live=session;
  }
  const coach=host.querySelector('.guide');
  if(live.coach!==coach||live.model?.control!==model.control||live.model?.region!==model.region||live.model?.evidence!==model.evidence) {
    live.resize.disconnect();
    for(const el of new Set([coach,model.control,model.region,model.evidence].filter(Boolean))) live.resize.observe(el);
    live.coach=coach;
  }
  const previousDock=live.model?.control?.closest('.detail-frame > .decision-bar')??null;
  const nextDock=model.control?.closest('.detail-frame > .decision-bar')??null;
  const crossesDock=previousDock!==nextDock;
  live.model=model;
  if(crossesDock&&nextDock) {
    cancelAnimationFrame(live.frame);
    live.frame=0;
    layout(live);
  } else live.schedule();
}

export function revealGuideTarget(target) {
  if(!target||!target.getClientRects().length||target.disabled) return false;
  target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  target.focus({preventScroll:true});
  return true;
}
