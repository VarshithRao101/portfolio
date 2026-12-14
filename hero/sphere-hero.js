import {createHive} from './hive-sculpture.js';
import * as THREE from './vendor/three.module.js';

export function initSphereHero(root, options = {}) {
  const born = performance.now();
  const mobile = matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  const number = (name, fallback) => Number(options[name] ?? root.dataset[name] ?? fallback);
  const config = { speed:number('speed',.16), turn:number('turn',0), follow:number('follow',1), drag:number('drag',1) };
  const canvas = root.querySelector('.sh-canvas'), slot = root.querySelector('.sh-sphere-slot');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover:hover) and (pointer:fine)');
  const listeners = [], cleanup = [], geometries = [], materials = [];
  const listen = (target, event, fn, opts) => { target.addEventListener(event,fn,opts); listeners.push(()=>target.removeEventListener(event,fn,opts)); };
  const snapshots = [...root.querySelectorAll('[data-count],.sh-feed,.sh-bars,.sh-latency svg,.sh-ring-value,[data-latency],[data-throughput]')].map(el=>[el,el.innerHTML,el.getAttribute('style')]);
  let renderer, scene, camera, outer, spinning, hive, orient;
  let frame=0, last=0, time=0, dataTime=0, visible=true, canvasVisible=true, dead=false, paused=false;
  let targetX=0,targetY=0,tiltX=0,tiltY=0,yaw=0,pitch=0,inertia=0,scale=1,stageHeight=1;
  let cursorX=-100,cursorY=-100,ringX=-100,ringY=-100,pointerOn=false;
  let touch=null, entered=false, spread=0,scrollTarget=0;
  const ring = root.querySelector('.sh-cursor-ring'), dot = root.querySelector('.sh-cursor-dot');
  function data(dt, frozen) {
    if(options.data===false)return;
    if(dataTime>3&&!frozen)return;if(!frozen)dataTime+=Math.min(dt,.25);
    root.querySelectorAll('[data-count]').forEach(el=>{const goal=el.dataset.count,decimals=(goal.split('.')[1]||'').length,p=frozen?1:Math.min(1,Math.max(0,(dataTime-.9)/2));el.textContent=(Number(goal)*(1-(1-p)**4)).toFixed(decimals)+(el.dataset.suffix||'');});
  }
  try {
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
    scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(32,1,.1,100);camera.position.z=7.5;

    outer = new THREE.Group();
    orient = new THREE.Group();
    hive = createHive({mobile,geometries,materials});
    spinning = hive.group;
    spinning.rotation.y = config.turn;
    outer.add(orient);
    orient.add(spinning);
    scene.add(outer);
  } catch(error) { console.warn('Hero WebGL unavailable; content remains available.',error);renderer?.dispose();renderer=null; }

  const duration=5.8;
  let controlMix=reduce.matches?1:0, playhead=reduce.matches?duration:0;
  listen(reduce,'change',()=>{if(reduce.matches)playhead=duration});
  function resize(){
    const r=root.getBoundingClientRect(), wide=r.width>1100,s=slot.getBoundingClientRect();stageHeight=wide?r.height:s.height;const top=wide?0:s.top-r.top;
    root.style.setProperty('--stage-top',`${top}px`);root.style.setProperty('--stage-height',`${stageHeight}px`);root.style.setProperty('--glow-top',`${wide?0:top-stageHeight*.6}px`);root.style.setProperty('--glow-height',`${wide?r.height:stageHeight*2.2}px`);
    if(renderer&&stageHeight){renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.75,Math.sqrt(2600000/(r.width*stageHeight))));renderer.setSize(r.width,stageHeight,false);camera.aspect=r.width/stageHeight;camera.updateProjectionMatrix();const halfH=Math.tan(16*Math.PI/180)*7.5;scale=Math.min(halfH * (wide ? .79 : .96),halfH*camera.aspect*(wide ? .48 : 1))/1.84;outer.scale.setScalar(scale);outer.position.x=wide?halfH*camera.aspect*.37:0;}
    measureScroll();start();
  }
  function draw(now){
    frame=0;if(dead)return;const dt=Math.min((now-(last||now))/1000,.05);last=now;const frozen=reduce.matches||paused;
    if(!frozen && canvasVisible && playhead<duration){
      playhead=Math.min(duration,playhead+dt);
      if(playhead===duration) root.classList.add('sh-formed');
    }
    if(!frozen && canvasVisible){time+=dt;if(!touch){yaw+=inertia*dt;inertia*=Math.exp(-2.4*dt);}}
    if(!touch)pitch+=(0-pitch)*Math.min(1,2*dt);
    tiltX+=(targetX-tiltX)*Math.min(1,3*dt);tiltY+=(targetY-tiltY)*Math.min(1,3*dt);
    if(renderer && canvasVisible) {
      if (!frozen) spread += (scrollTarget-spread)*Math.min(1,dt*6);
      const progress=THREE.MathUtils.clamp((playhead-.85)/4.45,0,1);
      const ease=THREE.MathUtils.smootherstep(progress,0,1);
      const arc=Math.sin(ease*Math.PI);
      controlMix+=((playhead>=duration||touch?.active?1:0)-controlMix)*Math.min(1,dt*5);
      const follow=controlMix*config.follow;
      outer.rotation.set(tiltY*.23*follow+pitch,tiltX*.34*follow,0);
      outer.scale.setScalar(scale*(1+.11*(1-ease)-.14*arc));
      orient.rotation.set(.15+ease*(.35+.07*Math.sin(time*.4))+.28*arc,0,
        (1-ease)*1.37+ease*(-.48+.08*Math.sin(time*.5)-spread*.46),'ZXY');
      spinning.rotation.y=config.turn+config.speed*time+yaw+Math.PI*2*ease;
      hive.update(time,spread,progress);
      renderer.render(scene,camera);
    }
    const ease=1-Math.pow(.84,dt*60);ringX+=(cursorX-ringX)*ease;ringY+=(cursorY-ringY)*ease;ring.style.transform=`translate(${ringX}px,${ringY}px)`;dot.style.transform=`translate(${cursorX}px,${cursorY}px)`;
    data(dt,frozen);if(!entered&&now-born>2600){root.classList.add('sh-entered');entered=true;}
    const interaction=Math.abs(tiltX-targetX)+Math.abs(tiltY-targetY)+Math.abs(pitch)>.001||pointerOn&&Math.hypot(cursorX-ringX,cursorY-ringY)>.1;
    if(visible&&!document.hidden&&((!frozen && (canvasVisible||dataTime<3))||interaction))frame=requestAnimationFrame(draw);
  }
  function start(){cancelAnimationFrame(frame);frame=0;last=0;if(visible&&!document.hidden&&!dead)frame=requestAnimationFrame(draw);}
  function resetPointer(){targetX=targetY=0;pointerOn=false;root.classList.remove('sh-pointer','sh-hover');document.body.classList.remove('sphere-pointer');start();}
  listen(root,'pointermove',e=>{
    if(e.pointerType!=='mouse'||touch)return;const r=root.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width*2-1;targetY=(e.clientY-r.top)/r.height*2-1;
    if(!pointerOn){ringX=e.clientX;ringY=e.clientY;}pointerOn=true;cursorX=e.clientX;cursorY=e.clientY;
    if(fine.matches){root.classList.add('sh-pointer');document.body.classList.add('sphere-pointer');root.classList.toggle('sh-hover',!!e.target.closest('a,button'));}if(!frame)start();
  });
  function measureScroll() {
    if (!visible) return;
    const box = canvas.getBoundingClientRect();
    scrollTarget = Math.max(0,Math.min(1,(-box.top)/(box.height*.78)));
  }
  listen(window,'scroll',measureScroll,{passive:true});
  listen(root,'pointerleave',resetPointer);listen(window,'blur',()=>{touch=null;inertia=0;resetPointer();});
  listen(canvas,'pointerdown',e=>{if(config.drag===0 || e.button!==0)return;targetX=targetY=0;inertia=0;touch={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,time:e.timeStamp,active:false,scroll:false};});
  listen(canvas,'pointermove',e=>{
    if(!touch||touch.id!==e.pointerId)return;const dx=e.clientX-touch.startX,dy=e.clientY-touch.startY;
    if(!touch.active&&!touch.scroll&&Math.hypot(dx,dy)>6){if(Math.abs(dx)>Math.abs(dy)){touch.active=true;canvas.setPointerCapture(e.pointerId);}else touch.scroll=true;}
    if(touch.active){const r=1.35*scale,D=Math.max(120,stageHeight*r/Math.sqrt(7.5**2-r**2)/Math.tan(16*Math.PI/180)),delta=(e.clientX-touch.x)*Math.PI/D*config.drag;yaw+=delta;pitch=Math.max(-.9,Math.min(.9,pitch+(e.clientY-touch.y)*Math.PI/D*config.drag));inertia=.5*inertia+.5*delta/Math.max(.001,(e.timeStamp-touch.time)/1000);if(!frame)start();}
    touch.x=e.clientX;touch.y=e.clientY;touch.time=e.timeStamp;
  });
  function release(e){if(!touch||touch.id!==e.pointerId)return;if(e.type==='pointercancel'||!touch.active||e.timeStamp-touch.time>=120||reduce.matches||paused)inertia=0;else inertia=Math.max(-12,Math.min(12,inertia));touch=null;start();}
  listen(canvas,'pointerup',release);listen(canvas,'pointercancel',release);
  listen(root.querySelector('.sh-motion'),'click',e=>{paused=!paused;root.classList.toggle('sh-paused',paused);e.currentTarget.setAttribute('aria-pressed',String(paused));e.currentTarget.setAttribute('aria-label',paused?'Enable hero motion':'Pause hero motion');e.currentTarget.textContent=paused?'▶':'Ⅱ';inertia=0;start();});
  listen(reduce,'change',()=>{inertia=0;start();});listen(document,'visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else start();});
  const ro=new ResizeObserver(resize);ro.observe(root);ro.observe(slot);cleanup.push(()=>ro.disconnect());
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;document.body.classList.toggle('sphere-hero-in-view',visible);if(!visible)resetPointer();start();});io.observe(root);cleanup.push(()=>io.disconnect());
  const cio=new IntersectionObserver(entries=>{canvasVisible=entries[0].isIntersecting;if(canvasVisible){measureScroll();start();}});cio.observe(canvas);cleanup.push(()=>cio.disconnect());
  if(options.data!==false)data(0,reduce.matches);
  resize();
  return {destroy(){dead=true;cancelAnimationFrame(frame);listeners.forEach(fn=>fn());cleanup.forEach(fn=>fn());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer?.dispose();snapshots.forEach(([el,html,style])=>{el.innerHTML=html;if(style===null)el.removeAttribute('style');else el.setAttribute('style',style);});root.classList.remove('sh-pointer','sh-hover','sh-paused','sh-entered','sh-formed');document.body.classList.remove('sphere-hero-in-view','sphere-pointer');ring.removeAttribute('style');dot.removeAttribute('style');}};
}
const root=document.querySelector('.sphere-hero');
if(root)window.trntbeeSphereHero=initSphereHero(root);
