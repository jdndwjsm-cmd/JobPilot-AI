const pointerMedia=matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const targetSelector='.home .step,.home .stat,.discovery .source-card,.board-tools .category';
let active=null,latest=null,frame=0;
function reset(card=active) {
  if(card!==active) return;
  active?.removeAttribute('data-spotlight');
  active=null;
  latest=null;
  if(frame) cancelAnimationFrame(frame);
  frame=0;
}
function draw() {
  frame=0;
  if(!active?.isConnected||!latest) return;
  const {left,top}=active.getBoundingClientRect();
  active.style.setProperty('--spot-x',(latest.x-left)+'px');
  active.style.setProperty('--spot-y',(latest.y-top)+'px');
  active.setAttribute('data-spotlight','');
}
document.addEventListener('pointermove',event=>{
  if(!pointerMedia.matches||event.pointerType!=='mouse') return;
  const card=event.target instanceof Element?event.target.closest(targetSelector):null;
  if(card!==active) {
    reset();
    active=card;
  }
  if(!card) return;
  latest={x:event.clientX,y:event.clientY};
  if(!frame) frame=requestAnimationFrame(draw);
},{passive:true});
document.addEventListener('pointerout',event=>{
  if(active?.contains(event.target)&&(!(event.relatedTarget instanceof Node)||!active.contains(event.relatedTarget))) reset();
},{passive:true});
pointerMedia.addEventListener('change',()=>reset());
window.addEventListener('blur',()=>reset());
