import * as THREE from '../hero/vendor/three.module.js';
import { compact } from '../hero/render-profile.js';

// Lit in camera space, with a few broad reflections like a strip light in a dark room.
function metal(dark = false) {
  return new THREE.ShaderMaterial({
    uniforms: { dark: { value: dark ? 1 : 0 } },
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 n,eye;
      void main() {
        vec4 pos=modelViewMatrix*vec4(position,1.);
        eye=-pos.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader: `
      varying vec3 n,eye;
      uniform float dark;
      void main() {
        vec3 N=normalize(n), V=normalize(eye);
        vec3 r=reflect(-V,N);
        float edge=pow(1.-abs(dot(N,V)),2.);
        float a=dot(r,normalize(vec3(.75,.48,.29)));
        float strip=exp(-pow(10.*abs(a-.18),2.))+.75*exp(-pow(15.*abs(a+.42),2.));
        float light=smoothstep(-.93,.64,r.y);
        vec3 base=vec3(.26,.098,.006)+light*vec3(.73,.52,.2);
        vec3 shade=vec3(.018,.021,.028)+light*vec3(.04,.046,.053);
        vec3 c=mix(base,shade,dark)*(.66+.29*sin(r.z*9.));
        c+=strip*mix(vec3(1.,.81,.5),vec3(.28,.29,.3),dark);
        c+=vec3(.97,.66,.22)*edge*.66;
        c+=vec3(.97,.95,.9)*pow(max(0.,dot(r,normalize(vec3(-.8,.3,.46)))),12.);
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

// Sweep parallel wires around a single continuous trefoil. The dark core
// occludes the rear strands while the thin filaments catch moving highlights.
function network() {
  const root = new THREE.Group(),
    gold = metal(),
    black = metal(true);
  const loops = compact ? 144 : 300;
  const strands = compact ? 18 : 36;
  const path = new THREE.TorusKnotGeometry(1.13, 0.398, loops, strands, 2, 3);
  root.add(new THREE.Mesh(path, black));
  const pts = path.attributes.position;
  for (let k = 0; k < strands; k++) {
    const strand = [];
    for (let i = 0; i < loops; i++)
      strand.push(new THREE.Vector3().fromBufferAttribute(pts, i * (strands + 1) + k));
    const radius = k % (strands / 6) === 0 ? 0.035 : 0.013;
    const line = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(strand, true),
      compact ? 120 : 240,
      radius,
      5,
      true,
    );
    root.add(new THREE.Mesh(line, gold));
  }
  root.rotation.z = -0.32;
  return {
    root,
    tick(t) {
      root.rotation.y = 0.37 + 0.21 * Math.sin(0.53 * t);
      root.rotation.x = 0.16 + 0.17 * Math.sin(t * 0.55);
    },
  };
}

// A folded swatch with woven threads, metallic selvedges and a flowing
// jacquard pattern, deformed in 3D along its length.
function textile() {
  const clock = { value: 0 };
  const fabric = new THREE.ShaderMaterial({
    uniforms: { clock },
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 v;
      varying vec3 p;
      uniform float clock;
      void main(){
        v=uv;
        float a=position.x, b=position.y;
        float phase=a*3.86+b*.87+clock*.98;
        vec3 q=position;
        q.z=.34*sin(phase)+.21*sin(a*2.1-b*1.2-clock*.56)+.35*cos(b*1.3+a*.36);
        q.x+=.35*sin(b*1.3+clock*.67)+.13*sin(phase*.74);
        q.y+=.3*sin(a*1.73+clock*.76)+.24*cos(a*3.35+b*.7+clock);
        p=(modelViewMatrix*vec4(q,1.)).xyz;
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 v;
      varying vec3 p;
      void main(){
        vec3 N=normalize(cross(dFdx(p),dFdy(p)));
        vec3 V=normalize(-p);
        float diffuse=max(.0,dot(N,normalize(vec3(-.67,.74,.4))));
        float silk=pow(1.-abs(dot(N,V)),1.85);
        float beam=pow(max(0.,dot(N,normalize(vec3(.43,.3,.8)))),9.);
        vec2 edge=min(v,1.-v);
        float d=min(edge.x,edge.y);
        float hem=1.-smoothstep(.008,.012,d);
        hem+=1.-smoothstep(.001,.003,abs(d-.032));
        vec2 a=v*vec2(6.,9.);
        vec2 id=floor(a);
        vec2 q=fract(a)-.5;
        q.x*=1.-2.*mod(id.x+id.y,2.);
        float angle=atan(q.y,q.x);
        float seam=abs(length(q-.5)-.5);
        float jacquard=1.-smoothstep(.03,.044,seam);
        jacquard+=1.-smoothstep(.02,.03,abs(length(q+.5)-.5));
        float weave=.86+.09*sin(v.x*1333.)+.07*cos(v.y*1540.);
        float sheen=.45+.55*sin(v.y*5.+v.x*3.);
        float gold=max(hem,jacquard*(.36+.48*sheen));
        vec3 c=mix(vec3(.039,.037,.04),vec3(1.,.61,.16),gold);
        c=c*(.35+.94*diffuse+silk+beam*1.8)+vec3(.25,.25,.27)*(.39*silk+.38*beam);
        gl_FragColor=vec4(c*weave,1.);
      }`,
  });
  const root = new THREE.Mesh(
    new THREE.PlaneGeometry(2.98, 3.6, compact ? 64 : 128, compact ? 50 : 100),
    fabric,
  );
  root.rotation.set(-0.17, 0.29, -0.49);
  return {
    root,
    tick(t) {
      clock.value = t;
    },
  };
}

function cluster() {
  const root = new THREE.Group(),
    gold = metal(),
    dark = metal(true);
  const hex = (shape, r, sign) => {
    for (let k = 0; k < 6; k++) {
      const a = (sign * k * Math.PI) / 3;
      shape[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
  };
  const shell = new THREE.Shape(),
    hole = new THREE.Path();
  hex(shell, 0.421, 1);
  hex(hole, 0.364, -1);
  shell.holes.push(hole);
  const rim = new THREE.ExtrudeGeometry(shell, {
    depth: 0.89,
    bevelThickness: 0.016,
    bevelSize: 0.017,
    bevelSegments: 3,
  });
  rim.center();
  const core = new THREE.CylinderGeometry(0.399, 0.399, 0.1, 6);
  core.rotateX(Math.PI * 0.5);
  core.rotateZ(Math.PI / 6);
  const cells = [];
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      if (Math.abs(i + j) > 2) continue;
      const cell = new THREE.Group();
      cell.position.set(0.707 * i, 0.816 * (j + 0.5 * i), 0);
      cell.add(new THREE.Mesh(rim, [gold, dark]));
      const back = new THREE.Mesh(core, (i - j) % 3 === 0 ? gold : dark);
      back.position.z = -0.35;
      cell.add(back);
      root.add(cell);
      cells.push(cell);
    }
  root.rotation.set(0.24, 0.6, 0.19);
  return {
    root,
    tick(t) {
      root.rotation.y = 0.56 + 0.15 * Math.sin(t * 0.55);
      for (const c of cells)
        c.position.z = 0.39 * Math.sin(t * 1.43 + c.position.x * 1.58 + c.position.y * 1.4);
    },
  };
}
export const openers = { '02': network, '03': textile, '04': cluster };
export function disposeScene(scene) {
  const resources = new Set();
  scene.traverse((node) => {
    if (node.geometry) resources.add(node.geometry);
    if (node.material) for (const m of [node.material].flat()) resources.add(m);
  });
  for (const resource of resources) resource.dispose();
}
