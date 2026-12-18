(() => {
 const $=s=>document.querySelector(s);
 const exhibition=$('#exhibition'), toggle=$('#orbit-switch'), list=$('#catalogue'), controls=$('.orbit-controls');
 let orbit=false,index=0,drag=null,suppress=false;
 const rows=()=>[...list.querySelectorAll('.cat-row:not(.is-hidden)')];
 function arrange(offset=0){
   const items=rows(), n=items.length;
   if(!n)return;
   index=(index+n)%n;
   for(const row of list.children){
     if(!orbit||row.classList.contains('is-hidden')){row.inert=false;continue}
     let d=items.indexOf(row)-index;
     if(d>n/2)d-=n;if(d< -n/2)d+=n;
     row.inert=d!==0;
     const a=d+offset;
     for(const [key,val] of Object.entries({slide:74*a+'%',depth:-Math.abs(a)*285+'px',yaw:-Math.sign(a)*Math.min(38,Math.abs(a)*33)+'deg',alpha:Math.max(0,1-Math.abs(a)*.48),z:Math.round(100-10*Math.abs(a))}))row.style.setProperty('--'+key,val);
   }
   controls.querySelector('span').textContent=(index+1)+' / '+n+' · '+items[index].querySelector('strong').textContent;
 }
 toggle.onclick=()=>{
  orbit=!orbit;index=0;toggle.setAttribute('aria-pressed',String(orbit));toggle.textContent=orbit?'▦ Grid view':'◎ Orbit view';
  exhibition.classList.toggle('orbit',orbit);controls.hidden=!orbit;arrange();window.ScrollTrigger?.refresh();
 };
 $('#filters').addEventListener('click',()=>{index=0;arrange()});
 controls.querySelectorAll('button').forEach(b=>b.onclick=()=>{index+=Number(b.dataset.step);arrange()});
 exhibition.onkeydown=e=>{
  if(!orbit||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();const focused=list.contains(document.activeElement);
  index+=e.key==='ArrowLeft'?-1:1;arrange();if(focused)rows()[index].querySelector('button').focus({preventScroll:true});
 };
 list.onpointerdown=e=>{suppress=false;if(orbit&&e.isPrimary&&e.button===0)drag={id:e.pointerId,x:e.clientX,dx:0}};
 list.ondragstart=e=>{if(orbit)e.preventDefault()};
 list.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  drag.dx=e.clientX-drag.x;
  if(Math.abs(drag.dx)<7&&!suppress)return;
  list.setPointerCapture(e.pointerId);suppress=true;exhibition.classList.add('dragging');
  arrange(Math.max(-1,Math.min(1,drag.dx/(list.clientWidth*.43))));
 };
 list.onpointercancel=list.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  exhibition.classList.remove('dragging');
  if(e.type==='pointerup'&&Math.abs(drag.dx)>32)index-=Math.sign(drag.dx);
  drag=null;arrange();setTimeout(()=>suppress=false,0);
 };
 list.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation()}},true);
 const log=$('.studio-log'),photo=log.querySelector('img'),copy=log.querySelector('p'),link=log.querySelector('a');
 const entries=[
 [photo.src,photo.alt,copy.textContent,link.href,link.textContent],
 ['images/projects/inspire.webp','Inspire college website','In 2026, Inspire brought admissions, fees, salaries and reports for four campuses into one system.','#solutions','See the work ↗'],
 ['event/assets/editorial/agents.webp','AI concept image of an agent design workspace','Next up is a proposed two-day AI workshop for school and college students. Explore both tracks and try a sample challenge.','event/','Explore the workshop ↗']];
 const milestones=log.querySelectorAll('button');
 milestones.forEach((b,i)=>b.onclick=()=>{
  milestones.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  [photo.src,photo.alt,copy.textContent,link.href,link.textContent]=entries[i];
 });
 const wire=$('#studio-wire'),readout=document.createElement('output');
 readout.className='wire-readout';readout.hidden=true;readout.setAttribute('aria-live','off');document.body.append(readout);
 function coords(e){if(!readout.hidden)readout.textContent=innerWidth+' × '+innerHeight+'   /   '+e.clientX+', '+e.clientY}
 wire.onclick=e=>{const on=document.body.classList.toggle('wires');wire.setAttribute('aria-pressed',String(on));readout.hidden=!on;coords(e)};
 window.addEventListener('pointermove',coords);
 window.addEventListener('keydown',e=>{if(e.shiftKey&&e.code==='KeyD'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('input,textarea,select,[contenteditable]'))wire.click()});
 const word=$('#footer-word'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const letters=[...word.textContent.replaceAll(' ','')].map(c=>{const el=document.createElement('span');el.textContent=c;return el});
 word.replaceChildren(...letters);
 function spring(el,x,y){
   if(reduce.matches)return;
   el.getAnimations().forEach(a=>a.cancel());
   el.animate(Array.from({length:60},(_,i)=>{
    const t=i/59,v=Math.exp(-5*t)*Math.cos(12*t)*(1-t);
    return {transform:'translate('+x*v+'px,'+y*v+'px) rotate('+x*v*.5+'deg)'};
   }),{duration:1350});
 }
 $('#throw-type').onclick=()=>letters.forEach(el=>spring(el,(Math.random()-.5)*115,-45-Math.random()*115));
 letters.forEach(el=>{
  let hold;
  el.onpointerdown=e=>{if(reduce.matches)return;el.setPointerCapture(e.pointerId);hold=[e.clientX,e.clientY];el.getAnimations().forEach(a=>a.cancel())};
  el.onpointermove=e=>{if(hold)el.style.transform='translate('+(e.clientX-hold[0])+'px,'+(e.clientY-hold[1])+'px)'};
  el.onlostpointercapture=e=>{if(!hold)return;el.style.transform='';spring(el,e.clientX-hold[0],e.clientY-hold[1]);hold=null};
 });
})();
