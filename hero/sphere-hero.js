import * as THREE from './vendor/three.module.js';

export function initSphereHero(root, options = {}) {
  const born = performance.now();
  const css = getComputedStyle(root);
  const mobile = matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  const number = (name, fallback) => Number(options[name] ?? root.dataset[name] ?? fallback);
  const setting = (name, variable) => options[name] ?? css.getPropertyValue(variable).trim();
  const config = { bands: Math.max(1, Math.min(40, Math.round(number('bands',18)))), wave:number('wave',.2), cover:number('cover',.8), speed:number('speed',.16), turn:number('turn',0), follow:number('follow',1), drag:number('drag',1) };
  const canvas = root.querySelector('.sh-canvas'), slot = root.querySelector('.sh-sphere-slot');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover:hover) and (pointer:fine)');
  const listeners = [], cleanup = [], geometries = [], materials = [];
  const listen = (target, event, fn, opts) => { target.addEventListener(event,fn,opts); listeners.push(()=>target.removeEventListener(event,fn,opts)); };
  const snapshots = [...root.querySelectorAll('[data-count],.sh-feed,.sh-bars,.sh-latency svg,.sh-ring-value,[data-latency],[data-throughput]')].map(el=>[el,el.innerHTML,el.getAttribute('style')]);
  let renderer, scene, camera, outer, spinning, coreMaterial, pulseLight;
  let frame=0, last=0, time=0, dataTime=0, visible=true, canvasVisible=true, dead=false, paused=false;
  let targetX=0,targetY=0,tiltX=0,tiltY=0,yaw=0,pitch=0,inertia=0,scale=1,stageHeight=1;
  let cursorX=-100,cursorY=-100,ringX=-100,ringY=-100,pointerOn=false;
  let touch=null, entered=false, feedTick=0,lineTick=0,barsTick=0;
  const ring = root.querySelector('.sh-cursor-ring'), dot = root.querySelector('.sh-cursor-dot');
  function data(dt, frozen) {
    if(options.data===false)return;
    if(!frozen)dataTime+=Math.min(dt,.25);
    root.querySelectorAll('[data-count]').forEach(el=>{const goal=el.dataset.count,decimals=(goal.split('.')[1]||'').length,p=frozen?1:Math.min(1,Math.max(0,(dataTime-.9)/2));el.textContent=(Number(goal)*(1-(1-p)**4)).toFixed(decimals)+(el.dataset.suffix||'');});
  }
  try {
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.75));renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
    scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(32,1,.1,100);camera.position.z=7.5;
    scene.add(new THREE.HemisphereLight(0xb2aa8b,0x080805,.25));
    for(const [color,intensity,pos] of [[0xfff3ce,2.6,[-2,4,5]],[0xe5d8b0,1.4,[-5,.5,-3]],[setting('rim','--sh-accent'),1.4,[5,-1,-4]]]){const light=new THREE.DirectionalLight(color,intensity);light.position.set(...pos);scene.add(light);}
    outer=new THREE.Group();const orient=new THREE.Group();spinning=new THREE.Group();orient.rotation.set(.15,0,Math.PI/2-.2);spinning.rotation.y=config.turn;outer.add(orient);orient.add(spinning);scene.add(outer);
    const coreColors=options.core??['#734a09','#ffd02d','#fff1ad'];
    coreMaterial=new THREE.ShaderMaterial({uniforms:{time:{value:0},deep:{value:new THREE.Color(coreColors[0])},bright:{value:new THREE.Color(coreColors[1])},hot:{value:new THREE.Color(coreColors[2])}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 p;uniform float time;uniform vec3 deep,bright,hot;
      float hash(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
      float noise(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 q=p*1.6+vec3(0,time*.06,time*.04);float m=clamp(noise(q)*.65+noise(q*2.3)*.3+noise(q*5.)*.1+p.y*.22+.05,0.,1.);vec3 c=mix(deep,bright,smoothstep(.28,.5,m));c=mix(c,hot,smoothstep(.72,.9,m));c*=.88+.22*step(.6,hash(floor(p*320.)));c*=mix(.6,1.2,smoothstep(.2,.75,noise(p*3.+time*.05)));gl_FragColor=vec4(c*1.15,1.);}`});materials.push(coreMaterial);
    const R=1.35, coreGeometry=new THREE.SphereGeometry(R*.96,mobile?32:64,mobile?24:40);geometries.push(coreGeometry);spinning.add(new THREE.Mesh(coreGeometry,coreMaterial));
    const glow=options.glow??[setting('glowPrimary','--sh-glow'),setting('glowSecondary','--sh-glow2')];pulseLight=new THREE.PointLight(glow[0],9,0,0);const lower=new THREE.PointLight(glow[1],3,0,0);lower.position.y=-.6;spinning.add(pulseLight,lower);
    const bandMaterial=new THREE.MeshPhysicalMaterial({color:setting('band','--sh-band'),roughness:.9,metalness:0,sheen:1,sheenColor:new THREE.Color(setting('sheen','--sh-sheen')),sheenRoughness:.8,clearcoat:0,side:THREE.DoubleSide});materials.push(bandMaterial);
    const around=mobile?120:240, cross=mobile?12:20,t0=.06*Math.PI,span=(.96*Math.PI-t0)/config.bands;
    for(let i=0;i<config.bands;i++){
      const positions=[],indices=[];
      for(let u=0;u<=around;u++){const phi=u/around*Math.PI*2,tc=t0+span*(i+.5)+config.wave*Math.sin(2*phi+.22*i)+.08*Math.sin(3*phi+.15*i),H=R*span*.5*(config.cover+.12*Math.sin(2*phi+.5*i)),T=.022+.01*(.5+.5*Math.sin(4*phi+2.9*i+1)),fold=.04*Math.sin(3*phi+.4*i);
        for(let v=0;v<=cross;v++){const a=v/cross*Math.PI*2,lip=.5+.5*Math.cos(a),theta=tc+H*Math.cos(a)/R;let n=T*Math.sin(a)*(.3+.7*lip);if(Math.sin(a)<0)n-=.15*T*Math.sin(a);const r=R+.03+n+fold*(.4+.6*lip)+.03*lip;positions.push(r*Math.sin(theta)*Math.cos(phi),r*Math.cos(theta),r*Math.sin(theta)*Math.sin(phi));if(u<around&&v<cross){const k=u*(cross+1)+v;indices.push(k,k+cross+1,k+1,k+1,k+cross+1,k+cross+2);}}
      }
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometries.push(geometry);spinning.add(new THREE.Mesh(geometry,bandMaterial));
    }
  } catch(error) { console.warn('Hero WebGL unavailable; content remains available.',error);renderer?.dispose();renderer=null; }
  function resize(){
    const r=root.getBoundingClientRect(), wide=r.width>1100,s=slot.getBoundingClientRect();stageHeight=wide?r.height:s.height;const top=wide?0:s.top-r.top;
    root.style.setProperty('--stage-top',`${top}px`);root.style.setProperty('--stage-height',`${stageHeight}px`);root.style.setProperty('--glow-top',`${wide?0:top-stageHeight*.6}px`);root.style.setProperty('--glow-height',`${wide?r.height:stageHeight*2.2}px`);
    if(renderer&&stageHeight){renderer.setSize(r.width,stageHeight,false);camera.aspect=r.width/stageHeight;camera.updateProjectionMatrix();const halfH=Math.tan(16*Math.PI/180)*7.5;scale=Math.min(halfH,halfH*camera.aspect)/1.62*(wide?.72:1);outer.scale.setScalar(scale);}
    start();
  }
  function draw(now){
    frame=0;if(dead)return;const dt=Math.min((now-(last||now))/1000,.05);last=now;const frozen=reduce.matches||paused;
    if(!frozen){time+=dt;if(spinning)spinning.rotation.y+=config.speed*dt;if(!touch){yaw+=inertia*dt;inertia*=Math.exp(-2.4*dt);}}
    if(!touch)pitch+=(0-pitch)*Math.min(1,2*dt);
    tiltX+=(targetX-tiltX)*Math.min(1,3*dt);tiltY+=(targetY-tiltY)*Math.min(1,3*dt);
    if(outer){outer.rotation.set(tiltY*.6*config.follow+pitch,tiltX*.75*config.follow+yaw,0);coreMaterial.uniforms.time.value=time;pulseLight.intensity=9+1.5*Math.sin(1.4*time);if(canvasVisible)renderer.render(scene,camera);}
    const ease=1-Math.pow(.84,dt*60);ringX+=(cursorX-ringX)*ease;ringY+=(cursorY-ringY)*ease;ring.style.transform=`translate(${ringX}px,${ringY}px)`;dot.style.transform=`translate(${cursorX}px,${cursorY}px)`;
    data(dt,frozen);if(!entered&&now-born>2600){root.classList.add('sh-entered');entered=true;}
    const interaction=Math.abs(tiltX-targetX)+Math.abs(tiltY-targetY)+Math.abs(pitch)>.001||pointerOn&&Math.hypot(cursorX-ringX,cursorY-ringY)>.1;
    if(visible&&!document.hidden&&(!frozen||interaction))frame=requestAnimationFrame(draw);
  }
  function start(){cancelAnimationFrame(frame);frame=0;last=0;if(visible&&!document.hidden&&!dead)frame=requestAnimationFrame(draw);}
  function resetPointer(){targetX=targetY=0;pointerOn=false;root.classList.remove('sh-pointer','sh-hover');document.body.classList.remove('sphere-pointer');start();}
  listen(root,'pointermove',e=>{
    if(e.pointerType!=='mouse')return;const r=root.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width*2-1;targetY=(e.clientY-r.top)/r.height*2-1;
    if(!pointerOn){ringX=e.clientX;ringY=e.clientY;}pointerOn=true;cursorX=e.clientX;cursorY=e.clientY;
    if(fine.matches){root.classList.add('sh-pointer');document.body.classList.add('sphere-pointer');root.classList.toggle('sh-hover',!!e.target.closest('a,button'));}if(!frame)start();
  });
  listen(root,'pointerleave',resetPointer);listen(window,'blur',()=>{touch=null;inertia=0;resetPointer();});
  listen(canvas,'pointerdown',e=>{if(e.pointerType==='mouse'||config.drag===0)return;targetX=targetY=0;inertia=0;touch={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,time:e.timeStamp,active:false,scroll:false};});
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
  const cio=new IntersectionObserver(entries=>{canvasVisible=entries[0].isIntersecting;if(canvasVisible)start();});cio.observe(canvas);cleanup.push(()=>cio.disconnect());
  if(options.data!==false)data(0,reduce.matches);
  resize();
  return {destroy(){dead=true;cancelAnimationFrame(frame);listeners.forEach(fn=>fn());cleanup.forEach(fn=>fn());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer?.dispose();snapshots.forEach(([el,html,style])=>{el.innerHTML=html;if(style===null)el.removeAttribute('style');else el.setAttribute('style',style);});root.classList.remove('sh-pointer','sh-hover','sh-paused','sh-entered');document.body.classList.remove('sphere-hero-in-view','sphere-pointer');ring.removeAttribute('style');dot.removeAttribute('style');}};
}
const root=document.querySelector('.sphere-hero');
if(root)window.trntbeeSphereHero=initSphereHero(root);
