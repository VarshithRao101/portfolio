import * as THREE from './vendor/three.module.js';

const host=document.querySelector('.art');
const hero=document.querySelector('.hero');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
try {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.35;
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.className='bee-canvas';
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(38,1,.1,100);
  camera.position.set(0,.65,8.5);camera.lookAt(0,.25,0);
  scene.add(new THREE.HemisphereLight(0xfff4d8,0x292f25,2.2));
  const key=new THREE.DirectionalLight(0xffedbe,4);key.position.set(-3,5,5);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffffff,3);rim.position.set(4,2,-2);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffbb22,1.8);fill.position.set(-4,-2,1);scene.add(fill);
  const bee=new THREE.Group();scene.add(bee);
  const yellow=new THREE.MeshPhysicalMaterial({color:0xffc928,roughness:.3,metalness:.12,clearcoat:.65});
  const black=new THREE.MeshPhysicalMaterial({color:0x171914,roughness:.27,metalness:.1,clearcoat:.8});
  const eyeMaterial=new THREE.MeshPhysicalMaterial({color:0x050706,roughness:.08,clearcoat:1});
  const white=new THREE.MeshBasicMaterial({color:0xfff5d0});
  const sphere=new THREE.SphereGeometry(1,40,28);
  function ellipsoid(material,position,scale,parent=bee){const mesh=new THREE.Mesh(sphere,material);mesh.position.set(...position);mesh.scale.set(...scale);parent.add(mesh);return mesh;}
  // Surface stripes are curved spherical segments, not floating rings.
  const abdomen=new THREE.Group();abdomen.position.set(.35,0,0);abdomen.rotation.z=-Math.PI/2;bee.add(abdomen);
  ellipsoid(yellow,[0,0,0],[.79,1.12,.79],abdomen);
  for(const theta of [.69,1.32,1.96]){
    const band=new THREE.Mesh(new THREE.SphereGeometry(1.008,48,16,0,Math.PI*2,theta,.27),black);
    band.scale.set(.79,1.12,.79);abdomen.add(band);
  }
  ellipsoid(black,[-.62,.06,.02],[.63,.65,.64]);
  ellipsoid(yellow,[-1.12,.18,.18],[.59,.58,.56]);
  ellipsoid(eyeMaterial,[-1.36,.31,.66],[.16,.21,.12]);
  ellipsoid(eyeMaterial,[-1.57,.33,.23],[.12,.19,.13]);
  ellipsoid(white,[-1.39,.38,.76],[.045,.055,.025]);
  ellipsoid(white,[-1.64,.4,.29],[.03,.04,.025]);
  function tube(points,radius,material,parent=bee){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,20,radius,8,false),material);parent.add(mesh);return mesh;}
  for(const z of [-.15,.5]){
    tube([[-1.15,.65,z],[-1.3,1.05,z],[-1.55,1.16,z+.08]],.035,black);
    ellipsoid(black,[-1.55,1.16,z+.08],[.085,.085,.085]);
  }
  for(const x of [-.5,0,.5])for(const z of [-.4,.4])tube([[x,-.45,z],[x+.1,-.8,z*1.3],[x+.33,-.91,z*1.4]],.035,black);
  const wingMat=new THREE.MeshPhysicalMaterial({color:0xfff5cc,transparent:true,opacity:.52,roughness:.17,metalness:.1,side:THREE.DoubleSide,depthWrite:false});
  const wings=[];
  for(const side of [-1,1]){
    const pivot=new THREE.Group();pivot.position.set(-.15,.48,side*.24);bee.add(pivot);
    const wing=ellipsoid(wingMat,[.15,.64,side*.4],[.42,.91,.045],pivot);
    wing.rotation.x=side*.55;wing.rotation.z=-.42;
    tube([[0,.05,0],[.1,.7,side*.35],[.35,1.29,side*.7]],.012,new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.45}),pivot);
    wings.push(pivot);
  }
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,64),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.16,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.6;shadow.scale.set(1.45,.8,1);scene.add(shadow);
  let targetX=0,targetY=0,x=0,y=0,time=0,last=0,frame=0,visible=true;
  function paused(){return reduce.matches||document.body.classList.contains('motion-paused');}
  function resize(){const r=host.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.position.z=camera.aspect<.85?10:8.5;camera.updateProjectionMatrix();schedule();}
  function draw(now,once=false){
    const dt=Math.min((now-(last||now))/1000,.05);last=now;
    if(!paused()){time+=dt;const ease=1-Math.exp(-dt*3.2);x+=(targetX-x)*ease;y+=(targetY-y)*ease;}
    bee.rotation.set(.08+y*.18,-.28+x*.48,-.13+x*.06);
    bee.position.set(x*.2,paused()?0:Math.sin(time*.85)*.12,0);
    wings.forEach((wing,i)=>{wing.rotation.x=(i===0?-1:1)*(.12+(paused()?0:Math.sin(time*4)*.13));});
    renderer.render(scene,camera);
    if(!once&&visible&&!document.hidden&&!paused())frame=requestAnimationFrame(draw);else frame=0;
  }
  function schedule(){cancelAnimationFrame(frame);frame=0;last=0;if(visible&&!document.hidden)draw(performance.now());}
  hero.addEventListener('pointermove',event=>{if(event.pointerType!=='mouse'||paused())return;const r=hero.getBoundingClientRect();targetX=(event.clientX-r.left)/r.width*2-1;targetY=(event.clientY-r.top)/r.height*2-1;});
  hero.addEventListener('pointerleave',()=>{targetX=targetY=0;});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  reduce.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:0}).observe(host);
  new ResizeObserver(resize).observe(host);
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();cancelAnimationFrame(frame);host.classList.remove('bee-ready');});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{host.classList.add('bee-ready');schedule();});
  host.append(renderer.domElement);resize();host.classList.add('bee-ready');schedule();
} catch(error) {
  // Existing honeycomb remains visible if WebGL is unavailable.
  host.classList.remove('bee-ready');
  console.warn('3D bee unavailable; displaying the honeycomb fallback.');
}
