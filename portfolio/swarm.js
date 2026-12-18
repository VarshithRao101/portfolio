import * as THREE from '../hero/vendor/three.module.js';
import { compact } from '../hero/render-profile.js';

// Sample the *surfaces* of the original articulated bee. Vertex sampling
// would overpopulate the tips of its hairs and leave the wing membranes bare.
function* samples(root, depth, incremental) {
  let seed = 9527;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const points = [],
    normals = [],
    style = [];
  const a = new THREE.Vector3(),
    b = a.clone(),
    c = a.clone(),
    u = a.clone(),
    v = a.clone(),
    p = a.clone(),
    n = a.clone();
  const na = a.clone(),
    nb = a.clone(),
    nc = a.clone();
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((mesh) => {
    if (mesh.isMesh && !mesh.material.wireframe) meshes.push(mesh);
  });
  // Keep the same order and random sequence across idle slots. An immediate
  // jump can still drain the generator synchronously before the next draw.
  let deadline = performance.now() + 5;
  for (const mesh of meshes) {
    if (incremental && performance.now() >= deadline) {
      yield;
      deadline = performance.now() + 5;
    }
    const { index, attributes } = mesh.geometry;
    const { position, normal, coat } = attributes;
    const material = mesh.material;
    if (!normal || mesh.geometry.type === 'IcosahedronGeometry') continue;
    const lens = !!material.uniforms?.macro;
    const glass = material.isShaderMaterial && material.transparent;
    const gold = material.color?.getHex() === 0xe89719;
    const vein = gold && mesh.geometry.type === 'BufferGeometry';
    const role = lens ? 2 : glass ? 3 : vein ? 4 : coat ? 1 : 0;
    const density = [7600, 5060, 8600, 1430, 9000][role] * (compact ? 0.24 : 1);
    const matrix = mesh.matrixWorld;
    const fix = new THREE.Matrix3().getNormalMatrix(matrix);
    const shell = [];
    // First write the depth of each outer shell. Points on the far
    // side of an eye or the neighbouring body segment stay hidden.
    const solid = coat || lens || (!glass && !vein && mesh.geometry.type === 'SphereGeometry');
    const total = index ? index.count : position.count;
    for (let i = 0; i < total; i += 3) {
      const A = index ? index.getX(i) : i,
        B = index ? index.getX(i + 1) : i + 1,
        C = index ? index.getX(i + 2) : i + 2;
      if (coat && coat.getZ(A) < 0) continue;
      const hair = coat && coat.getZ(C) > 0;
      a.fromBufferAttribute(position, A).applyMatrix4(matrix);
      b.fromBufferAttribute(position, B).applyMatrix4(matrix);
      c.fromBufferAttribute(position, C).applyMatrix4(matrix);
      if (solid && !hair) shell.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      const area = u.subVectors(b, a).cross(v.subVectors(c, a)).length() * 0.5;
      const count = hair ? Number(random() < 0.59) : Math.floor(density * area + random());
      if (!count) continue;
      na.fromBufferAttribute(normal, A).applyNormalMatrix(fix);
      nb.fromBufferAttribute(normal, B).applyNormalMatrix(fix);
      nc.fromBufferAttribute(normal, C).applyNormalMatrix(fix);
      // Keep both sides. Front-facing normals are evaluated after rotation.
      for (let j = 0; j < count; j++) {
        const q = hair ? 0.58 + 0.42 * random() : Math.sqrt(random()),
          r = hair ? random() * 0.25 : random(),
          x = 1 - q,
          y = q * r,
          z = q - y;
        p.copy(a).multiplyScalar(x).addScaledVector(b, y).addScaledVector(c, z);
        n.copy(na).multiplyScalar(x).addScaledVector(nb, y).addScaledVector(nc, z).normalize();
        const yellow = coat ? x * coat.getX(A) + y * coat.getX(B) + z * coat.getX(C) : Number(gold);
        points.push(p.x, p.y, p.z);
        normals.push(n.x, n.y, n.z);
        style.push(yellow, role, random(), random());
      }
    }
    if (shell.length) depth.push(new Float32Array(shell));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('grains', new THREE.Float32BufferAttribute(style, 4));
  return geo;
}

// Dither preserves depth testing across the transition from particles
// to a solid bee, including the lenses, antennae, legs and wing veins.
export function surfaceReveal(root) {
  const dissolve = { value: 0 };
  const materials = new Set();
  root.traverse((obj) => {
    if (obj.material) materials.add(obj.material);
  });
  for (const mat of materials) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.swarmMix = dissolve;
      shader.fragmentShader =
        'uniform float swarmMix;\n' +
        shader.fragmentShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          `
        void main(){
          float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
          if(threshold<swarmMix)discard;
        `,
        );
    };
  }
  return dissolve;
}

export function createAssembly(root) {
  return prepareSwarm(root, true).next().value;
}

export function* prepareSwarm(root, assembling = false) {
  const uniforms = {
    clock: { value: 0 },
    cursor: { value: new THREE.Vector2(9, 9) },
    power: { value: 0 },
    glow: { value: 0 },
    pixel: { value: 1 },
    aspect: { value: 1 },
    form: { value: 0 },
    spread: { value: 0 },
    elapsed: { value: 0 },
    signature: { value: new THREE.Matrix4() },
    opacity: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    defines: assembling ? { ENTRY: 1 } : {},
    transparent: true,
    depthWrite: true,
    vertexShader: `
      attribute vec4 grains;
      varying vec3 tint;
      varying float alpha;
      uniform float clock,power,glow,pixel,aspect,form,spread,elapsed,opacity;
      uniform vec2 cursor;
      #ifndef ENTRY
        attribute vec4 destination;
        uniform mat4 placements[PARTS];
        uniform mat4 signature;
      #endif
      void main(){
        float kind=grains.y,seed=grains.z,f=grains.w;
        bool wing=kind>2.5;
        vec3 pos=position;
        #ifndef ENTRY
        if(wing){
          // Pivot about the two real wing roots, opening the wings when
          // the viewer looks along the body, as in the opening flight.
          float s=sign(pos.z);
          vec2 joint=vec2(-.433,s*.438);
          float angle=s*.73*spread;
          pos.xz=joint+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(pos.xz-joint);
          float beat=.055*sin(clock*3.+.3*s);
          pos.y+=beat*(pos.x+.4);
          pos.z+=beat*(pos.x+.4)*sign(pos.z);
        }
        #endif
        vec4 projected=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        vec2 delta=(projected.xy/projected.w-cursor)*vec2(aspect,1.);
        float d=length(delta);
        float wake=power*(1.-smoothstep(.015,.344+.052*(seed-.5),d));
        float force=wake*smoothstep(.08,.78,f);
        float a=6.28318*f+clock*(.6+seed);
        float wave=sin(abs(glow)*3.14159);
        float fling=force*.51+wave*.095;
        #ifndef ENTRY
          fling+=(1.-form)*.37;
        #endif
        vec3 flow=vec3(cos(a),sin(a),sin(a*2.3+seed*32.));
        float wind=fling*(.2+seed*seed*1.19);
        pos+=wind*flow;
        pos.x+=glow*wave*(.27+seed*.37);
        pos.y+=wave*sin(position.x*3.+f)*.085;
        pos+=flow*.006*(.2+f*f);
        #ifdef ENTRY
          // Each point has its own arrival time. The longest flights sweep in
          // from the edges of the chamber, including on the underside.
          float drift=1.-smoothstep(.02+.41*seed,.33+.67*seed,form);
          float strand=floor(6.*f);
          float arc=fract(6.*f);
          float path=strand*1.0472+2.61*seed+drift*1.24+.19*arc+.27*clock;
          vec3 stream=vec3(5.64*cos(path),3.19*sin(path),1.49*sin(path*2.13));
          pos=mix(pos,stream*(.27+.85*seed),drift*.84)+drift*flow*(.14+.55*arc*arc);
        #endif
        vec3 n=normalize(normalMatrix*normal);
        float light=max(0.,dot(n,normalize(vec3(-.4,.78,.61))));
        float edge=pow(1.-abs(n.z),2.4);
        float shine=pow(max(0.,dot(n,normalize(vec3(-.32,.53,1.)))),14.);
        vec3 amber=mix(vec3(.83,.32,.034),vec3(1.,.87,.44),light);
        vec3 carbon=vec3(.105,.082,.06)+vec3(.28,.24,.18)*light;
        tint=mix(carbon,amber,grains.x)+vec3(.94,.62,.2)*edge*.33+shine*.32;
        if(kind==0.)tint+=vec3(.24,.143,.038);
        if(kind==2.)tint=vec3(.035,.033,.028)+vec3(1.,.67,.25)*edge*.56+vec3(.94,.94,1.)*(.16*light+1.38*shine);
        if(wing)tint=kind>3.5?vec3(1.,.827,.43):mix(vec3(.86,.45,.15),vec3(1.,.98,.81),f);
        float flicker=.5+.5*sin(seed*502.+clock*(1.+f*2.));
        tint*=.62+seed*.61+.43*flicker;
        tint+=vec3(1.,.64,.11)*(fling*.78+pow(flicker,18.)*.42);
        if(f>.994)tint+=vec3(1.,.85,.41);
        #ifdef ENTRY
          alpha=opacity*smoothstep(.0,.19,form)*(.24+.74*smoothstep(.14,.83,form))*(.6+.4*f);
          tint+=vec3(1.,.58,.08)*drift*.61;
          alpha*=1.-.39*drift;
        #else
          alpha=opacity*smoothstep(0.,.64,form)*(.75+.25*f);
        #endif
        if(kind==3.)alpha*=.61;
        if(!wing)alpha*=.08+.92*smoothstep(-.16,.12,n.z);
        tint+=vec3(1.,.45,.026)*force*.24;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        // Keep the wake in screen space, even on the far side of a turn.
        gl_Position.xy+=gl_Position.w*force*(.057+.04*seed)*normalize(delta+.0001)/vec2(aspect,1.);
        gl_PointSize=max(1.,pixel*(1.14+.74*seed*seed+.23*step(.992,f)));
        #ifndef ENTRY
        if(elapsed>0.){
          // Unfold the current pose into twin flights. Perspective is
          // maintained as the points converge on the beveled front faces.
          float phase=clamp((elapsed-.49*seed-.08*f)/(1.58+.17*f+.054*destination.x),0.,1.);
          float open=smoothstep(0.,.37,phase);
          float close=smoothstep(.61,1.,phase);
          float strand=fract(f*16.);
          float vein=floor(f*16.)/16.;
          float arc=6.28*phase-1.93*(seed-.5)+.32*vein;
          float span=.41*(1.-cos(arc))*(.82+.23*vein);
          float lift=.58*span+(.22+.089*vein)*sin(arc)+.042*sin(2.*arc);
          vec3 path=vec3(sign(destination.x)*span, lift, .24*sin(arc*2.+f));
          if(vein<.32)path.xy*=vec2(.94,-.79);
          path.y*=min(1.15,aspect*.67);
          float haze=pow(strand,5.);
          path.xy+=flow.xy*(.002+.078*haze);
          vec4 goal=signature*placements[int(destination.w)]*vec4(destination.xyz,1.);
          vec4 ribbon=vec4(path.xy,goal.z/goal.w-.019,1.)*(9.+path.z);
          vec4 journey=mix(mix(gl_Position,ribbon,open),goal,close);
          float flash=sin(phase*3.14159);
          journey.xy+=journey.w*flow.xy*flash*(.002+.041*haze);
          float reveal=elapsed-2.32-.10*destination.x;
          float polish=smoothstep(-.12,.21,reveal);
          vec2 offset=(goal.xy/goal.w-cursor)*vec2(aspect,1.);
          float wake=power*(1.-smoothstep(.025,.27,length(offset)))*polish;
          journey.xy+=journey.w*wake*(.17*flow.xy+.085*normalize(offset+.0001))*f/vec2(aspect,1.);
          journey.z-=journey.w*.00018*close;
          float ember=step(.986,f);
          journey.xy+=journey.w*polish*ember*vec2(.075*sin(clock*.86+seed*471.),.15+.46*seed);
          vec3 gold=mix(vec3(.98,.47,.08),vec3(1.,.95,.69),flicker*.72+.25*f);
          tint=mix(tint,gold*(.77+.42*seed+flash*.49),smoothstep(.0,.26,phase));
          alpha=mix(alpha,(.51+.46*flicker)*(.72+.28*seed),open);
          alpha*=1.-polish+polish*min(1.,wake+ember*(.04+.47*pow(flicker,6.)));
          gl_Position=journey;
        }
        #endif
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float alpha;
      void main(){
        float radius=length(gl_PointCoord-.5);
        float opacity=alpha*(1.-smoothstep(.19,.5,radius));
        if(opacity<.08) discard;
        gl_FragColor=vec4(tint,opacity);
      }`,
  });
  const depth = [];
  const geometry = yield* samples(root, depth, !assembling);
  const cloud = new THREE.Points(geometry, material);
  const skin = new THREE.BufferGeometry();
  const array = new Float32Array(depth.reduce((sum, part) => sum + part.length, 0));
  let start = 0;
  for (const part of depth) {
    array.set(part, start);
    start += part.length;
  }
  skin.setAttribute('position', new THREE.BufferAttribute(array, 3));
  const mask = new THREE.Mesh(
    skin,
    new THREE.ShaderMaterial({
      colorWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        v.z*=1.0032;
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    }),
  );
  cloud.add(mask);
  mask.visible = !assembling;
  cloud.frustumCulled = false;
  cloud.renderOrder = 2;
  // A foreshortened wing tip can be much closer to the camera than the
  // body. Fit the upper edges of both wings at their highest stroke.
  const { position, grains } = cloud.geometry.attributes;
  const hull = [];
  for (let i = 0; i < position.count; i += 29) {
    if (grains.getY(i) !== 4) continue;
    hull.push(new THREE.Vector3().fromBufferAttribute(position, i));
  }
  const point = new THREE.Vector3();
  function fit(aspect, size) {
    const a = uniforms.spread.value * 0.73,
      cos = Math.cos(a),
      sin = Math.sin(a);
    const top = 2.72,
      side = 2.52 * aspect;
    for (const pt of hull) {
      const sideSign = Math.sign(pt.z);
      const x = pt.x + 0.433,
        z = pt.z * sideSign - 0.438;
      point.x = x * cos - z * sin - 0.433;
      point.y = pt.y + 0.06 * (point.x + 0.433);
      point.z = sideSign * (x * sin + z * cos + 0.438 + 0.06 * (point.x + 0.433));
      point.applyQuaternion(cloud.quaternion);
      // Solve scale * y + translation <= top * (1 - scale * z / distance).
      size = Math.min(
        size,
        (top - cloud.position.y) / Math.max(0.1, point.y + (top * point.z) / 10),
        (side - Math.abs(cloud.position.x)) / Math.max(0.1, Math.abs(point.x) + (side * point.z) / 10),
      );
    }
    cloud.scale.setScalar(size);
  }
  return { cloud, mask, uniforms, fit };
}
