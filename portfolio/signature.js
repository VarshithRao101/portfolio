import * as THREE from '../hero/vendor/three.module.js';
import { letterDrag } from './letter-drag.js?v=signature-2';

// The logo and the lettering share a single mesh. Draw the contours in
// top-down coordinates, with quadratic curves for the bowls and wing tips.
function draw(x, y, unit, outline, counters = [], mirror = 1) {
  function trace(path, points) {
    const X = (u) => x + mirror * u * unit;
    const Y = (v) => y - v * unit;
    path.moveTo(X(points[0][0]), Y(points[0][1]));
    for (const [a, b, c, d] of points.slice(1)) {
      if (c === undefined) path.lineTo(X(a), Y(b));
      else path.quadraticCurveTo(X(a), Y(b), X(c), Y(d));
    }
    path.closePath();
    return path;
  }
  const shape = trace(new THREE.Shape(), outline);
  shape.holes = counters.map((points) => trace(new THREE.Path(), points));
  return shape;
}

// Custom inscriptional capitals. Each contour runs around its outside
// first, then through the counters. Measurements are in hundredths of a cap.
// prettier-ignore
const glyphs = {
  T: [87, [
    [1,0],[86,0],[87,21],[84,21],[79,6,65,5],[52,5],[52,82],
    [52,96,66,97],[66,100],[21,100],[21,97],[35,96,35,82],[35,5],
    [22,5],[8,6,3,21],[0,21],
  ]],
  R: [95, [
    [0,0],[43,0],[80,0,80,25],[80,45,56,50],[64,54,71,66],
    [87,94,96,98],[96,101],[76,103,65,90],[59,82,46,61],
    [41,53,32,53],[28,53],[28,84],[28,96,40,97],[40,100],
    [0,100],[0,97],[11,96,11,84],[11,16],[11,4,0,3],
  ], [
    [[28,5],[28,48],[37,48],[62,48,62,26],[62,5,38,5]],
  ]],
  N: [99, [
    [0,0],[26,0],[80,71],[80,21],[80,5,66,3],[66,0],[99,0],[99,3],
    [87,5,87,21],[87,102],[83,102],[19,20],[19,79],[19,95,33,97],
    [33,100],[0,100],[0,97],[12,95,12,79],[12,15],[12,7,0,3],
  ]],
  B: [86, [
    [0,0],[44,0],[78,0,78,23],[78,41,55,46],[86,49,86,72],
    [86,100,44,100],[0,100],[0,97],[11,96,11,84],[11,16],
    [11,4,0,3],
  ], [
    [[28,5],[28,44],[38,44],[60,44,60,24],[60,5,38,5]],
    [[28,49],[28,84],[28,95,39,95],[67,95,67,72],[67,49,39,49]],
  ]],
  E: [79, [
    [0,0],[73,0],[75,21],[72,21],[67,5,50,5],[28,5],[28,45],
    [44,45],[57,45,59,32],[62,32],[62,64],[59,64],[57,51,44,51],
    [28,51],[28,85],[28,95,38,95],[49,95],[67,95,76,75],[79,75],
    [73,100],[0,100],[0,97],[11,96,11,84],[11,16],[11,4,0,3],
  ]],
};

function contours() {
  const shapes = [];
  const letters = [];
  const text = 'TRNT BEE';
  const advance = (ch) => (ch === ' ' ? 27 : glyphs[ch][0] + 9);
  const width = Array.from(text).reduce((n, ch) => n + advance(ch), -9) * 0.01;
  let pen = -width / 2;
  for (const ch of text) {
    if (ch !== ' ') {
      const [w, outline, holes] = glyphs[ch];
      shapes.push(draw(pen, -0.255, 0.01, outline, holes));
      letters.push({ ch, x: pen + w * 0.005, y: -0.755, half: w * 0.005 });
    }
    pen += advance(ch) * 0.01;
  }
  // Trace the two halves of images/brand/trntbee-logo.webp about the body axis.
  const unit = 0.00815,
    top = 1.34;
  for (const side of [-1, 1]) {
    const half = (points, holes = []) => shapes.push(draw(0, top, unit, points, holes, side));
    half([
      [2, 51],
      [82, 9],
      [82, 59, 50, 58],
      [21, 58],
      [41, 49],
      [70, 50, 72, 25],
      [13, 56],
      [41, 86],
      [41, 114],
      [2, 150],
      [2, 138],
      [32, 110],
      [32, 90],
      [2, 62],
    ]);
    half([
      [22, 62],
      [47, 65, 66, 58],
      [58, 71, 46, 71],
      [36, 70, 22, 62],
    ]);
    half([
      [2, 21],
      [6, 10, 16, 5],
      [18, 8],
      [9, 12, 6, 23],
    ]);
    half([
      [1, 37],
      [14, 45],
      [10, 48],
      [1, 42],
    ]);
    const tip = new THREE.Shape();
    tip.absarc(19 * unit * side, top - 5 * unit, 0.032, 0, Math.PI * 2, false);
    shapes.push(tip);
  }
  const head = new THREE.Shape();
  head.absarc(0, top - 26 * unit, 0.091, 0, Math.PI * 2, false);
  shapes.push(head);
  const stripe = (points) => shapes.push(draw(0, top, unit, points));
  stripe([
    [0, 71],
    [10, 79],
    [0, 84],
    [-10, 79],
  ]);
  stripe([
    [-21, 89],
    [-15, 83],
    [0, 91],
    [15, 83],
    [21, 89],
    [0, 100],
  ]);
  stripe([
    [-25, 95],
    [0, 107],
    [25, 95],
    [25, 104],
    [0, 117],
    [-25, 104],
  ]);
  stripe([
    [-23, 111],
    [0, 124],
    [23, 111],
    [0, 133],
  ]);
  return { shapes, width, letters };
}

// Sample by triangle area. A small additional weight on the bevels lets
// a bright outline resolve slightly before the flat faces fill in.
function* destinations(geometry, count) {
  const { position, normal, part } = geometry.attributes;
  const triangles = [];
  const a = new THREE.Vector3(),
    b = a.clone(),
    c = a.clone();
  let area = 0;
  for (let i = 0; i < position.count; i += 3) {
    if (normal.getZ(i) < 0.05) continue;
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    area += b.cross(c).length() * (normal.getZ(i) < 0.995 ? 1.85 : 1);
    triangles.push({ i, area });
  }
  const target = new Float32Array(4 * count);
  let seed = 1403;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let index = 0;
  for (let j = 0; j < count; j++) {
    if (j && j % 24000 === 0) yield;
    while (triangles[index].area < (area * (j + 0.5)) / count) index++;
    const i = triangles[index].i;
    const u = Math.sqrt(rand()),
      v = u * rand();
    a.fromBufferAttribute(position, i).multiplyScalar(1 - u);
    a.addScaledVector(b.fromBufferAttribute(position, i + 1), v);
    a.addScaledVector(c.fromBufferAttribute(position, i + 2), u - v);
    // Shuffle as we go so neighbouring points on the bee can separate.
    const slot = Math.floor(rand() * (j + 1)) * 4;
    target.copyWithin(j * 4, slot, slot + 4);
    a.toArray(target, slot);
    target[slot + 3] = part.getX(i);
  }
  return new THREE.BufferAttribute(target, 4);
}

export function* prepareSignature(cloud, uniforms, controls) {
  const { shapes, width, letters } = contours();
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.075,
    bevelSize: 0.006,
    bevelThickness: 0.012,
    bevelSegments: 4,
    curveSegments: 18,
  });
  yield;
  // Index zero belongs to the fixed emblem. Each letter and the points
  // on its surface use the same transform, including the two separate Es.
  const { position } = geometry.attributes;
  const parts = new Uint8Array(position.count);
  for (let i = 0; i < parts.length; i++) {
    if (position.getY(i) < 0)
      parts[i] = 1 + letters.findIndex((l) => Math.abs(position.getX(i) - l.x) < l.half + 0.035);
  }
  geometry.setAttribute('part', new THREE.BufferAttribute(parts, 1));
  yield;
  const target = yield* destinations(geometry, cloud.geometry.attributes.position.count);
  cloud.geometry.setAttribute('destination', target);
  const drag = letterDrag(controls, letters);
  uniforms.placements = { value: drag.placements };
  cloud.material.defines.PARTS = drag.placements.length;
  const material = new THREE.ShaderMaterial({
    uniforms,
    defines: { PARTS: drag.placements.length },
    vertexShader: `
      attribute float part;
      uniform mat4 placements[PARTS];
      varying vec3 local,eye,norm;
      void main(){
        local=position;
        mat4 move=placements[int(part)];
        vec4 p=modelViewMatrix*move*vec4(position,1.);
        eye=-p.xyz;
        norm=normalMatrix*mat3(move)*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 local,eye,norm;
      uniform float clock,elapsed,aspect,power;
      uniform vec2 cursor;
      float noise(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float strip(float d,float w) {return exp(-abs(d)/w);}
      void main(){
        float reveal=elapsed-2.32-.10*local.x;
        float grain=noise(floor(gl_FragCoord.xy));
        if(grain>smoothstep(-.12,.21,reveal))discard;
        vec3 n=normalize(norm);
        vec3 refl=reflect(-normalize(eye),n);
        vec2 q=vec2(-eye.x,-eye.y)/(.30*eye.z);
        vec2 mouse=q-cursor*vec2(aspect,1.);
        float d=length(mouse);
        float brush=noise(floor(local.xy*vec2(125.,940.)))-.5;
        float v=refl.x+.43*refl.y+.057*sin(.81*clock)+.085*local.y+.001*brush;
        float key=.44+.34*sin(9.*v+.7)+.17*cos(16.*v+1.1);
        key+=.25*strip(v+.26,.1)+.24*strip(v-.4,.08);
        float bevel=1.-smoothstep(.86,.997,n.z);
        key=mix(key,.24+.76*pow(abs(sin(refl.y*5.5-refl.x*3.)),3.),bevel);
        vec3 bronze=vec3(.28,.127,.027);
        vec3 gold=vec3(1.,.727,.31);
        vec3 light=vec3(1.,.968,.81);
        vec3 color=mix(bronze,gold,smoothstep(-.25,.72,key));
        color=mix(color,light,smoothstep(.59,1.12,key));
        color+=vec3(1.,.86,.49)*(.057*brush+.027*(grain-.5));
        color+=vec3(1.,.75,.3)*(.5*strip(reveal-.20,.09)+.38*strip(d,.25));
        color+=light*(.45*strip(v-.085,.016)+.26*bevel*max(0.,n.y));
        if(d<.25 && grain<.67*power*(1.-smoothstep(.02,.25,d)))discard;
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  function update(camera, aspect, { x, y, t, seconds, reduce }) {
    mesh.visible = seconds >= 1.83;
    if (!seconds) return drag.reset();
    const ease = THREE.MathUtils.smoothstep(seconds, 0.72, 2.7);
    const scale = Math.min((5.17 * aspect) / width, 1.42);
    mesh.scale.setScalar(scale);
    mesh.position.set(0, 0, -2.5 * (1 - ease));
    mesh.rotation.set(
      reduce ? 0 : 0.065 * y + 0.016 * Math.sin(0.54 * t),
      reduce ? 0 : 0.14 * x + 0.036 * Math.sin(0.46 * t) - 0.43 * (1 - ease),
      0,
    );
    mesh.updateMatrixWorld();
    drag.update(mesh, camera, seconds, reduce);
    if (drag.held()) uniforms.power.value = 0;
    uniforms.signature.value
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(mesh.matrixWorld);
  }
  return { mesh, update, reset: drag.reset };
}
