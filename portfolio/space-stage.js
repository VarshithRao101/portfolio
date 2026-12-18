import * as THREE from '../hero/vendor/three.module.js';

import { prepareReturnFlight } from './return-flight.js?v=frames-1';
import { openers, disposeScene } from './objects.js?v=mobile-1';
import { compact, mobileRatio } from '../hero/render-profile.js';
import { drawingBuffer } from '../hero/drawing-buffer.js';

const { lerp, smoothstep } = THREE.MathUtils;
const width = 2.76,
  height = 4.12;

// Build a laminated card with a flat glass face, rounded shoulders and a
// separate metal rim. The reflections move in camera space as it turns.
function cardGeometry() {
  const shape = new THREE.Shape();
  const x = width / 2,
    y = height / 2,
    r = 0.126;
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r);
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y);
  shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.046,
    curveSegments: 12,
    bevelEnabled: true,
    bevelSize: 0.017,
    bevelThickness: 0.017,
    bevelSegments: 5,
  });
  geometry.center();
  return geometry;
}

function makeCard(art) {
  // Only the face of the approved illustration is sampled. Four measured
  // corners on the source keep the wing and gold lettering in register.
  const plate = document.createElement('canvas');
  plate.width = 256;
  plate.height = 128;
  const ctx = plate.getContext('2d');
  const stamp = new THREE.CanvasTexture(plate);
  const surface = new THREE.ShaderMaterial({
    uniforms: { art: { value: art }, stamp: { value: stamp }, clock: { value: 0 } },
    vertexShader: `
      varying vec3 vLocal;
      varying vec3 vNormal;
      varying vec3 vEye;
      void main(){
        vLocal=position;
        vNormal=normalMatrix*normal;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        vEye=-pos.xyz;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader: `
      uniform sampler2D art,stamp;
      uniform float clock;
      varying vec3 vNormal,vEye,vLocal;
      void main(){
        vec2 uv=vLocal.xy/vec2(2.76,4.12)+.5;
        vec2 lo=mix(vec2(622.,870.),vec2(1110.,789.),uv.x);
        vec2 hi=mix(vec2(559.,141.),vec2(1022.,52.),uv.x);
        vec2 sampleAt=mix(lo,hi,uv.y)/vec2(1672.,941.);
        vec3 c=texture2D(art,vec2(sampleAt.x,1.-sampleAt.y)).rgb;
        vec3 n=normalize(vNormal), v=normalize(vEye);
        vec3 reflection=reflect(-v,n);
        vec3 gold=vec3(1.,.737,.348);
        vec3 ice=vec3(.77,.88,1.);
        vec2 label=(uv-vec2(.807,.021))/vec2(.18,.06);
        float ink=texture2D(stamp,clamp(label,0.,1.)).a;
        float shade=smoothstep(.75,.824,uv.x)*(1.-smoothstep(.102,.164,uv.y));
        c=mix(c,vec3(.042,.039,.034),shade);
        c+=gold*ink*.92;
        if(vLocal.z<0.) c=vec3(.032,.028,.025);
        float slope=uv.x-.42*uv.y+reflection.x*.82+.19*sin(clock*.65);
        float sheen=exp(-pow(abs(slope-.18)*4.2,2.));
        float stripe=exp(-pow(abs(slope-.4)*26.,2.));
        float shimmer=clamp(c.r-c.b,0.,1.);
        c*=1.08+shimmer*(.82+sheen*1.12+.6*stripe);
        c+=ice*(sheen*.078+stripe*.018+pow(1.-abs(dot(n,v)),2.)*.37);
        c+=gold*shimmer*.13;
        float inner=length(max(abs(vLocal.xy)-vec2(1.264,1.944),0.));
        c+=gold*.65*smoothstep(.108,.116,inner);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const rim = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 n,p;
      void main(){
        n=normalMatrix*normal;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p;
      void main(){
        float s=dot(normalize(n),normalize(vec3(-.68,.35,.8)));
        float streak=pow(abs(sin(p.y*2.2+p.x+s*5.)),7.);
        vec3 metal=vec3(.96,.621,.24)*(.39+.72*streak+.33*s);
        metal+=vec3(.61,.77,1.)*smoothstep(.7,1.,s);
        metal*=.32+.68*smoothstep(.008,.019,abs(p.z));
        gl_FragColor=vec4(metal,1.);
      }`,
  });
  const mesh = new THREE.Mesh(cardGeometry(), [surface, rim]);
  let number;
  function update(code, time) {
    if (code !== number) {
      number = code;
      ctx.clearRect(0, 0, 256, 128);
      ctx.fillStyle = '#fff';
      ctx.font = '78px Georgia,serif';
      ctx.textAlign = 'center';
      ctx.fillText(code, 128, 94);
      stamp.needsUpdate = true;
    }
    surface.uniforms.clock.value = time;
  }
  return { mesh, update, stamp };
}

// Depth, star size and brightness are independent. Only the nearest few
// stars have a diffraction glint, leaving space for black between layers.
function starfield() {
  let state = 193;
  const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const vertices = [],
    seeds = [];
  for (let i = 0; i < (compact ? 1500 : 3600); i++) {
    vertices.push((rand() - 0.5) * 44, (rand() - 0.5) * 22, -rand() * 19);
    seeds.push(rand(), rand(), rand());
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  stars.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 3));
  const uniforms = {
    tick: { value: 0 },
    travel: { value: 0 },
    pixel: { value: 1 },
    offset: { value: new THREE.Vector2() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 seed;
      uniform float tick, travel, pixel;
      uniform vec2 offset;
      varying float intensity,glare;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        float depth=mod(-p.z-travel+57.,19.);
        p.z=-depth-1.;
        p.xy+=offset*(.25+seed.z)+vec2(.10*sin(tick*.09+seed.z*6.),.05*cos(tick*.16+seed.y*7.));
        glare=step(.984,seed.y);
        float light=.7+.29*sin(tick*(.24+seed.z)+seed.y*145.);
        intensity=(.19+.72*seed.x*seed.x)*light*smoothstep(0.,1.8,depth)*(1.-smoothstep(15.,19.,depth));
        tint=mix(vec3(.72,.83,1.),vec3(1.,.94,.83),seed.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=pixel*(1.2+seed.x*seed.x*2.6+glare*15.)*13./(10.+depth);
      }`,
    fragmentShader: `
      varying float intensity,glare;
      varying vec3 tint;
      void main(){
        vec2 d=abs(gl_PointCoord-.5)*2.;
        float r=length(d);
        float base=1.-smoothstep(.05,.88,r);
        float flare=exp(-r*6.)+.26*exp(-min(d.x,d.y)*41.)*max(0.,1.-r);
        gl_FragColor=vec4(tint,intensity*mix(base,flare*1.75,glare));
      }`,
  });
  const points = new THREE.Points(stars, material);
  points.frustumCulled = false;
  return { points, uniforms };
}

export function createStage(canvas, controls) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !compact || devicePixelRatio < 1.5,
    alpha: true,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(0.3)), 1, 0.08, 48);
  camera.position.z = 10;
  const art = new URL(compact ? './wing-mobile.webp' : './wing.png', import.meta.url);
  let disposed = false,
    painted = false;
  const texture = new THREE.TextureLoader().load(art.href, (image) => {
    if (disposed) return;
    if (compact && !painted) {
      // Upload textures and buffers before the first swipe into the stage.
      renderer.initTexture(image);
      renderer.render(scene, camera);
    }
    controls.start();
  });
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), compact ? 2 : 8);
  const { mesh, update, stamp } = makeCard(texture);
  const { points, uniforms } = starfield();
  const display = new THREE.Group();
  display.add(mesh);
  scene.add(display, points);
  if (compact) renderer.compile(scene, camera);
  const models = new Map([['01', { root: mesh }]]);
  let current, flight;
  function addOpener(code) {
    const model = openers[code]();
    model.root.visible = false;
    display.add(model.root);
    models.set(code, model);
    return model;
  }
  function prepareNext(code) {
    const next = { '01': '02', '02': '03', '03': '04' }[code];
    if (!next || models.has(next)) return;
    const prepare = () => {
      if (disposed || models.has(next)) return;
      renderer.compile(addOpener(next).root, camera, scene);
    };
    if (window.requestIdleCallback) window.requestIdleCallback(prepare, { timeout: 900 });
    else setTimeout(prepare, 80);
  }
  const preparation = prepareReturnFlight(controls, renderer);
  // Progress one step per idle slot, or finish immediately for a direct link.
  function ready() {
    if (!flight) flight = preparation.next().value;
    return !!flight;
  }
  const pin = new THREE.Vector3();
  const label = { x: 0, y: 0, alpha: 0 };
  let w, h, aspect;
  const buffer = drawingBuffer(() => {
    if (!w || !h) return;
    uniforms.pixel.value = compact
      ? mobileRatio(w, h)
      : Math.min(devicePixelRatio, 1.65, Math.sqrt(2500000 / (w * h)));
    renderer.setDrawingBufferSize(w, h, uniforms.pixel.value);
    controls.start();
  });
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = aspect = w / h;
    camera.updateProjectionMatrix();
    buffer.resize(w);
  }

  function paint(state) {
    painted = true;
    const { t, x, y, travel, code, cover, progress, reduce, kind } = state;
    const closing = kind === 'flight' || kind === 'signature';
    uniforms.tick.value = t;
    uniforms.travel.value = reduce ? 0 : travel * 0.68;
    uniforms.offset.value.set(-x * 0.16, y * 0.11);
    display.visible = cover && progress < (reduce ? 0.5 : 0.665);
    label.alpha = 0;
    if (display.visible) {
      if (!models.has(code)) addOpener(code);
      if (current !== code) {
        for (const [key, model] of models) model.root.visible = key === code;
        current = code;
        prepareNext(code);
      }
      if (code === '01') update(code, t);
      models.get(code).tick?.(t);
      const roll = Math.sin(t * 0.87) * 0.022;
      const pop = smoothstep(progress, 0, 0.19);
      const zoom = reduce ? 0 : smoothstep(progress, 0.155, 0.416);
      const swing = reduce ? 0 : smoothstep(progress, 0.395, 0.665);
      const lift = reduce ? 0 : 1 - pop;
      const rising = progress < 0 ? 1 - smoothstep(progress, state.arrival, 0) : 0;
      const scale = reduce ? 0.95 : lerp(0.66, 1, pop) + 0.34 * zoom;
      display.scale.setScalar(scale * Math.min(1, aspect * (code === '01' ? 1.37 : 1.15)));
      display.position.set(
        0.083 * x + Math.min(5, aspect * 3) * swing,
        Math.sin(t * 1.24) * 0.065 - 1.26 * lift - 3.54 * rising + 4.45 * swing,
        0.19 * zoom + 3.15 * swing,
      );
      display.rotation.set(
        0.056 + 0.08 * y + lift * 0.26 + swing * 0.76,
        -0.22 + x * 0.21 + roll * 1.7 - lift * 0.24 + swing * 1.96,
        0.135 + roll - 0.065 * zoom - 0.61 * swing,
        'ZXY',
      );
      label.alpha = reduce ? 1 : (1 - rising) * (1 - smoothstep(progress, 0.271, 0.35));
    }
    renderer.render(scene, camera);
    if (closing) {
      while (!flight) ready();
      flight.render(renderer, state, aspect, uniforms.pixel.value, h);
    } else flight?.reset();
    if (label.alpha) {
      if (code === '01') pin.set(-width * 0.466, height * 0.477, 0.044);
      else if (code === '02') pin.set(-1.15, 0.98, 0.75);
      else if (code === '03') pin.set(-1.13, 1.05, 0.2);
      else pin.set(-1.22, 0.79, 0.53);
      pin.applyMatrix4(display.matrixWorld).project(camera);
      label.x = (pin.x + 1) * w * 0.5;
      label.y = (1 - pin.y) * h * 0.5;
    }
    return label;
  }
  function dispose() {
    disposed = true;
    buffer.dispose();
    preparation.return();
    texture.dispose();
    stamp.dispose();
    disposeScene(scene);
    flight?.dispose();
    renderer.dispose();
  }
  return { paint, resize, dispose, ready };
}
