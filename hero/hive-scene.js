import * as THREE from './vendor/three.module.js';
import { compact } from './render-profile.js';

const { smoothstep, lerp } = THREE.MathUtils;
const tau = Math.PI * 2;

// A coiled straw skep. The cross-section of each coil is a rounded
// rectangle so the courses bed together without exposing the interior.
function skep() {
  const nest = new THREE.Group();
  const straw = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vP, vN;
      varying vec2 vUv;
      void main(){
        vP = position;
        vN = normalMatrix * normal;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 vP, vN;
      varying vec2 vUv;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
      void main(){
        if (vP.z > .5 && length(vP.xy-vec2(0.,.64)) < .315) discard;
        vec3 n=normalize(vN);
        vec2 p=vUv;
        float grain=hash(floor(p*vec2(1860.,134.)));
        float thread = p.y*27.+.39*sin(p.x*166.+vP.y*15.)+.19*sin(p.x*357.);
        float fiber=hash(vec2(floor(thread),floor(p.x*65.)));
        float twist = p.x*86.+p.y*1.34;
        float braid = sin(6.283*twist);
        float stitch = abs(fract(p.x*29.+.04*p.y+.08*vP.y)-.5);
        float tie = 1.-smoothstep(.048,.084,stitch);
        float occlusion=smoothstep(-.97,-.09,n.y)*.78+.22;
        vec3 light=normalize(vec3(-.57,.77,.62));
        float diffuse=max(0.,dot(n,light));
        float edge=pow(1.-abs(n.z),2.);
        float bounce=pow(max(0.,dot(n,normalize(vec3(1.,.42,-.14)))),3.);
        vec3 c=vec3(.54,.24,.034) + vec3(.61,.496,.16)*diffuse + vec3(.96,.59,.115)*bounce;
        float value=.8+.21*grain+.21*fiber+.066*braid+.075*sin(thread*6.283);
        c*=mix(value,.68+stitch*8.+.16*sin(570.*p.y),tie)*occlusion;
        c+=edge*vec3(.34,.19,.021);
        c+=vec3(.24,.11,.012)*pow(max(0.,dot(n,normalize(vec3(-.4,.53,1.)))),17.);
        c*=.65+.35*smoothstep(0.,.35,vP.y);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const rings = [1.43, 1.48, 1.49, 1.445, 1.36, 1.23, 1.06, 0.84, 0.53, 0.212];
  const geometry = new THREE.BufferGeometry();
  const positions = [],
    uv = [],
    indices = [];
  const slices = compact ? 80 : 144,
    steps = compact ? 14 : 22;
  rings.forEach((radius, k) => {
    const center = k * 0.257 + 0.155;
    const base = positions.length / 3;
    for (let i = 0; i <= slices; i++) {
      const theta = (tau * i) / slices;
      for (let j = 0; j <= steps; j++) {
        const phi = (tau * j) / steps;
        const r =
          radius -
          0.199 +
          0.215 * Math.cos(phi) +
          0.006 * Math.cos(theta * 29 + k * 0.52) +
          0.008 * Math.sin(5 * theta + k);
        const y = center + Math.sin(phi) * 0.154 + 0.008 * Math.sin(4 * theta + k * 0.59);
        positions.push(r * Math.sin(theta), y, r * Math.cos(theta));
        uv.push(i / slices, j / steps);
        const q = base + i * (steps + 1) + j;
        if (i < slices && j < steps)
          indices.push(q, q + steps + 1, q + 1, q + 1, q + steps + 1, q + steps + 2);
      }
    }
  });
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const coils = new THREE.Mesh(geometry, straw);
  nest.add(coils);
  const dark = new THREE.MeshPhongMaterial({ color: 0x351501, shininess: 4 });
  const glint = new THREE.MeshPhongMaterial({ color: 0xf5a417, emissive: 0x552300, specular: 0xffcd5d });
  const cord = new THREE.MeshPhongMaterial({ color: 0xb86c10, shininess: 6 });
  const tunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.317, 0.3, 0.46, 48, 1, true),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: `
      varying vec2 path;
      void main(){
        path=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 path;
      void main(){
        float seam=pow(.5+.5*sin(66.*path.y+.63*sin(path.x*31.416)),6.);
        float grain=fract(928.65*sin(dot(floor(path*vec2(986.,320.)),vec2(42.174,13.54))));
        float light=.21+.45*path.y+.34*pow(1.-path.y,4.);
        vec3 c=vec3(.46,.207,.043)*light*(.56+.25*grain+.51*seam);
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  );
  tunnel.rotation.x = Math.PI / 2;
  tunnel.position.set(0, 0.64, 1.202);
  const hole = new THREE.Mesh(
    new THREE.CircleGeometry(0.319, 48),
    new THREE.MeshBasicMaterial({ color: 0x0a0604, transparent: true, depthWrite: false }),
  );
  hole.position.set(0, 0.64, 0.965);
  hole.renderOrder = 8;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.235, 1.235, 0.055, 64), dark);
  base.position.y = 0.095;
  nest.add(tunnel, hole, base);
  function braid(r, thickness, y, z, loops) {
    for (let i = 0; i < 3; i++) {
      const path = [];
      for (let k = 0; k < 160; k++) {
        const theta = (k * tau) / 160;
        const a = theta * loops + (i * tau) / 3;
        const radius = r + thickness * 0.419 * Math.cos(a);
        path.push(
          new THREE.Vector3(
            radius * Math.cos(theta),
            y + radius * Math.sin(theta),
            z + thickness * 0.47 * Math.sin(a),
          ),
        );
      }
      nest.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(path, true),
            compact ? 112 : 192,
            thickness * 0.58,
            7,
            true,
          ),
          i === 1 ? glint : cord,
        ),
      );
    }
  }
  braid(0.321, 0.063, 0.64, 1.458, 17);
  braid(0.205, 0.071, 2.683, 0, 12);
  return { nest, hole, coils, base };
}

function floor() {
  const uniforms = {
    center: { value: 0 },
    size: { value: 1 },
    height: { value: 1 },
    impact: { value: 0 },
    fade: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform float center, size, height, impact, fade;
      void main(){
        vec2 p=world.xz-vec2(center,0.);
        float d=length(p);
        vec2 grid=vec2(1.,1.73205);
        vec2 q=world.xz*1.54;
        vec2 a=mod(q+grid*.5,grid)-.5*grid;
        vec2 b=mod(q,grid)-.5*grid;
        vec2 h=dot(a,a)<dot(b,b)?a:b;
        vec2 cell=floor((q-h)*vec2(2.,1.1547)+.5);
        float seed=fract(sin(dot(cell,vec2(21.634,43.132)))*732.6);
        float edge=max(abs(h.x),dot(abs(h),vec2(.5,.866)));
        float line=smoothstep(.471,.5,edge);
        float glow=exp(-d*d*.082);
        float shadow=1.-smoothstep(1.19-height*.58,1.56+.84*height,d/size);
        float wave=exp(-abs(d-size*1.35-impact*4.8)*4.) * pow(1.-impact,2.) * smoothstep(0.,.052,impact);
        vec3 amber=vec3(1.,.55,.096);
        vec3 c=vec3(.056,.05,.037)+amber*glow*(.24+seed*.103+line*.12);
        c*=1.-shadow*(.97-.48*height);
        c+=amber*wave*(.58+line*.86);
        float alpha=1.-smoothstep(2.9,8.6,d);
        gl_FragColor=vec4(c,alpha*(1.-fade));
      }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(64, 60), material);
  plane.rotation.x = -Math.PI / 2;
  plane.renderOrder = -3;
  return { plane, uniforms };
}

// Particle travel on impact is parameterised by scroll. Rewinding retraces
// the exact same arcs without spawning any new particles.
function pollen(burst) {
  const positions = [];
  for (let i = 0; i < (burst ? 215 : 435); i++) {
    const n = i * 2.39996;
    positions.push(Math.sin(n), Math.cos(n), 0.5 + 0.499 * Math.sin(i * 12.939));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const uniforms = { clock: { value: 0 }, opacity: { value: 1 }, pixel: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    defines: burst ? { BURST: 1 } : {},
    vertexShader: `
      uniform float clock,pixel;
      varying float alpha;
      void main(){
        float t=clock;
        float seed=position.z;
        float j=fract(63.13*seed);
        #ifdef BURST
          float radius=1.26 + t*(1.15+3.15*j);
          vec3 p=vec3(position.x*radius, .02+max(0., t*(2.+6.*seed-9.*t)),position.y*radius);
          alpha=(1.-smoothstep(.19,1.,t))*smoothstep(.0,.047,t);
          gl_PointSize=(1.5+4.*seed)*pixel;
        #else
          vec3 p=vec3(position.x*(1.+8.*j)+.17*sin(t*.41+seed*10.),mod(seed*55.+t*(.035+j*.105),8.)-4., j*5.-3.);
          alpha=(.23+.14*sin(t+seed*41.))*(.4+.6*j);
          gl_PointSize=(1.+j*j*3.9)*pixel;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float alpha;
      void main(){
        float a=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.676,.18,a*alpha*opacity);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

export function createHiveScene(scene) {
  const { nest, hole, coils, base } = skep();
  const ground = floor(),
    dust = pollen(false),
    burst = pollen(true);
  const cord = new THREE.ShaderMaterial({
    transparent: true,
    vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      void main(){
        float twist=.74+.2*sin(vUv.y*101.+vUv.x*18.85);
        float light=.7+.3*cos(vUv.x*6.283+.7);
        gl_FragColor=vec4(vec3(.95,.57,.18)*twist*light,1.-smoothstep(.68,1.,vUv.y));
      }`,
  });
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 6, 16), cord);
  scene.add(nest, rope, ground.plane, dust.points, burst.points);
  const pivot = new THREE.Vector3(),
    attachment = new THREE.Vector3(),
    line = new THREE.Vector3();
  const vertical = new THREE.Vector3(0, 1, 0);
  const entrance = new THREE.Vector3();
  const chamber = new THREE.Group();
  scene.add(chamber);
  function positionHive(p, time, width, ratio, reduced, swing, camera, portrait) {
    const focus = smoothstep(p, 0.046, 0.237);
    const fall = Math.min(1, p / 0.211);
    const drop = fall * fall;
    const impact = THREE.MathUtils.clamp((p - 0.211) / 0.157, 0, 1);
    const bounce = reduced ? 0 : Math.abs(Math.sin(impact * 8.4)) * Math.exp(-4.95 * impact);
    const startSize = portrait ? Math.min(0.7, width * 0.225) : Math.min(1.045, width * 0.133);
    const size = lerp(startSize, Math.min(1.24, width * 0.255), smoothstep(p, 0.21, 0.3));
    const floorY = portrait ? -2.39 : -2.02;
    // Pivot a rigid pendulum about the top of the screen. The anchor stays
    // fixed, and the other end of the cord meets the actual loop in 3D.
    const attached = 1 - smoothstep(p, 0, 0.17);
    const angle = (swing + 0.028 * Math.sin(time * 1.23)) * attached;
    // In portrait the rope starts just below the headline.
    pivot.set(portrait ? 0 : width * 0.185, portrait ? 0.96 : 3.015, 0);
    const length = portrait ? pivot.y + 1.39 : pivot.y - 0.37 + 1.23 * startSize;
    const x = pivot.x * (1 - focus) + Math.sin(angle) * length;
    const y = lerp(pivot.y - Math.cos(angle) * length, floorY, drop) + bounce * 0.48;
    const squash = reduced ? 0 : 0.112 * Math.sin(impact * 15.7) * Math.exp(-9 * impact);
    nest.position.set(x, y, 0);
    nest.scale.set(size * (1 + squash * 0.57), size * (1 - squash), size * (1 + squash * 0.57));
    nest.rotation.set(
      0,
      (-0.235 + 0.064 * Math.sin(time * 0.7)) * (1 - focus),
      angle + Math.sin(fall * Math.PI) * 0.117 - bounce * 0.092,
      'ZXY',
    );
    rope.visible = p < 0.092;
    if (rope.visible) {
      nest.localToWorld(attachment.set(0, 2.861, 0));
      attachment.lerp(pivot, smoothstep(p, 0, 0.092));
      line.subVectors(pivot, attachment);
      rope.position.lerpVectors(pivot, attachment, 0.5);
      rope.scale.y = line.length() / 6;
      rope.quaternion.setFromUnitVectors(vertical, line.normalize());
    }
    ground.plane.position.y = floorY;
    ground.plane.visible = p < 0.394;
    const u = ground.uniforms;
    u.center.value = x - Math.sin(angle) * 1.23 * size;
    u.size.value = size;
    u.height.value = 1 - drop + bounce * 0.47;
    u.impact.value = impact;
    u.fade.value = smoothstep(p, 0.329, 0.394);
    dust.uniforms.clock.value = time;
    dust.uniforms.pixel.value = ratio;
    dust.uniforms.opacity.value = 1 - smoothstep(p, 0.27, 0.365);
    dust.points.visible = p < 0.365;
    burst.points.visible = !reduced && impact > 0 && impact < 1;
    burst.points.position.set(x, floorY, 0);
    burst.points.scale.setScalar(size);
    burst.uniforms.clock.value = impact;
    burst.uniforms.pixel.value = ratio;
    // Track the entrance before moving through the braided rim. The chamber
    // and its bee remain behind the tunnel in hive coordinates.
    const approach = smoothstep(p, 0.267, 0.55);
    nest.localToWorld(entrance.set(0, 0.64, 0));
    const unit = 0.075 * size;
    chamber.scale.setScalar(unit);
    chamber.position.set(0, entrance.y, -0.42 * size);
    const initial = 10 - chamber.position.z;
    const z = chamber.position.z + initial * Math.pow((10 * unit) / initial, approach);
    camera.position.set(0, entrance.y * smoothstep(p, 0.245, 0.391), z);
    const depth = z / size;
    // Once the tunnel mouth fills the view, cull the far side of the
    // exterior so that it never pokes through recessed honeycomb cells.
    coils.visible = base.visible = depth >= 1.59;
    hole.material.opacity = smoothstep(depth, 1.07, 1.59);
    hole.visible = hole.material.opacity > 0;
    nest.visible = depth > 0.965;
    chamber.visible = depth < 1.59;
    return unit;
  }
  return { nest, rope, chamber, positionHive };
}
