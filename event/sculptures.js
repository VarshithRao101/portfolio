import * as T from "./vendor/three.module.js";

// Analytic studio lighting keeps reflections crisp without environment maps.
const vertexShader = `
varying vec3 vNormalEye,vEye;
varying vec2 vUv;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vNormalEye=normalMatrix*normal;
  vEye=-p.xyz;
  vUv=uv;
  gl_Position=projectionMatrix*p;
}`;
const fragmentShader = `
varying vec3 vNormalEye,vEye;
varying vec2 vUv;
uniform float finish;
float line(float x,float width){float t=x/width;return exp(-t*t);}
void main(){
  vec3 N=normalize(vNormalEye)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(vEye);
  vec3 R=reflect(-V,N);
  float face=clamp(dot(N,V),0.,1.);
  float rim=pow(1.-face,3.);
  float key=dot(N,normalize(vec3(-.48,.92,.42)))*.5+.5;
  float strip=R.x+.28*R.z-.32*R.y;
  float skylight=smoothstep(.02,.5,R.y);
  float bounce=line(R.y+.55,.19);
  float soft=line(strip+.48,.26)+.55*line(strip-.68,.23);
  float hard=line(strip+.48,.03)+line(strip-.83,.016)+line(R.y-.69,.035);
  float horizon=line(R.y-.02,.025)+line(R.y+.3,.012);
  float brush=sin(790.*vUv.x+9.*sin(vUv.y*11.))*.009;
  float shade=.16+.39*key+.42*skylight+.22*bounce+.23*soft;
  vec3 warm=vec3(1.,.67,.15);
  vec3 gold=mix(vec3(.16,.044,.004),vec3(1.1,.69,.04),smoothstep(.21,1.05,shade));
  gold+=vec3(.75,.74,.55)*(hard*.6+.35*pow(soft,2.)*skylight+.15*horizon);
  gold+=vec3(.4,.26,.05)*bounce+.25*rim+brush;
  vec3 black=vec3(.018,.016,.013)+vec3(.10,.106,.117)*key*key+vec3(.17,.16,.15)*skylight*soft;
  black+=vec3(.35,.36,.39)*hard*.55+warm*(rim*.64+.13*bounce+soft*.04);
  vec3 result=gold;
  if(finish==1.) result=black;
  if(finish==2.){
    vec2 p=vUv*vec2(96.,56.);
    p.x+=.5*mod(floor(p.y),2.);
    float d=length(fract(p)-.5);
    result=black*.37+vec3(.048,.055,.06)*(1.-smoothstep(.24,.45,d))+
    vec3(.35,.345,.32)*pow(soft,3.)*skylight+.25*rim*warm;
  }
  if(finish==3.)result=vec3(1.,.78,.21);
  if(finish==4.){
    float silk=.5+.5*cos((vUv.x*.33+vUv.y)*140.);
    float flash=line(R.x-.25,.44)+.45*line(R.y-.2,.4);
    result=vec3(.64,.42,.08)+vec3(.42,.43,.39)*flash+.18*silk+rim*.24;
    gl_FragColor=vec4(result,.18+.24*flash+.1*silk);
    return;
  }
  gl_FragColor=vec4(result,1.);
}`;
const paints = [0, 1, 2, 3, 4].map(
  (finish) =>
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { finish: { value: finish } },
      side: T.DoubleSide,
      transparent: finish === 4,
      depthWrite: finish !== 4,
    }),
);
const [gold, carbon, onyx, light, glass] = paints;
// The membrane is a single planar surface, so its back face needs no second pass.
glass.forceSinglePass = true;
const V = (...a) => new T.Vector3(...a);
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
const low = matchMedia("(max-width:700px),(pointer:coarse)").matches;
const sphere = new T.SphereGeometry(1, low ? 26 : 40, low ? 18 : 26);
const joint = new T.SphereGeometry(1, low ? 10 : 16, low ? 7 : 10);
function bead(parent, mat, x, y, z, a, b = a, c = a) {
  const m = mesh(
    parent,
    Math.max(a, b, c) <= 0.2 ? joint : sphere,
    mat,
    x,
    y,
    z,
  );
  m.scale.set(a, b, c);
  return m;
}
function cable(parent, mat, r, coords) {
  const curve = new T.CatmullRomCurve3(coords.map((p) => V(...p)));
  return mesh(
    parent,
    new T.TubeGeometry(curve, coords.length * 4, r, low ? 5 : 8),
    mat,
  );
}
function ring(parent, mat, r, width, x = 0, y = 0, z = 0) {
  return mesh(
    parent,
    new T.TorusGeometry(
      r,
      width,
      low ? 6 : 9,
      r < 0.8 ? (low ? 32 : 52) : low ? 60 : 96,
    ),
    mat,
    x,
    y,
    z,
  );
}
// Bake static details by material. Tiny fasteners, antennae and veins
// share draw calls while wing pivots and moving rings stay independent.
function batch(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    if (!buckets.has(m.material)) buckets.set(m.material, []);
    const geo = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld));
    buckets.get(m.material).push(geo);
  });
  root.clear();
  for (const [mat, geos] of buckets) {
    const merged = new T.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) {
      const parts = geos.map((g) => g.attributes[name]),
        data = new Float32Array(parts.reduce((a, b) => a + b.array.length, 0));
      let offset = 0;
      for (const part of parts) {
        data.set(part.array, offset);
        offset += part.array.length;
      }
      merged.setAttribute(name, new T.BufferAttribute(data, parts[0].itemSize));
    }
    mesh(root, merged, mat);
  }
}

function wingProfile() {
  const blade = new T.Group();

  // Broad panes with a chamfered tip. Use the same vertices for the
  // membrane and spars so the gilded edge stays joined when viewed end-on.
  const outline = [
    [0, 0],
    [0.79, 0.34],
    [1.6, 0.47],
    [2.31, 0.32],
    [2.63, 0.08],
    [2.55, -0.14],
    [1.74, -0.39],
    [0.86, -0.3],
  ];
  const pane = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)));
  mesh(blade, new T.ShapeGeometry(pane), glass);
  function spar(from, to, r) {
    const path = new T.LineCurve3(V(...from, 0.006), V(...to, 0.006));
    mesh(blade, new T.TubeGeometry(path, 1, r, 6), gold);
  }
  outline.forEach((pt, i) =>
    spar(pt, outline[(i + 1) % outline.length], 0.015),
  );
  const joint = [1.33, 0.064];
  spar(outline[0], joint, 0.012);
  for (const i of [2, 4, 6]) spar(joint, outline[i], 0.009);
  spar([0.79, 0.34], [0.62, 0.03], 0.008);
  spar([0.62, 0.03], [0.86, -0.3], 0.008);
  batch(blade);
  return blade;
}
function createBee() {
  const root = new T.Group(),
    body = group(root, 0, -0.42, 0);
  const hull = group(body);
  // Store local poses once. Re-evaluate from absolute progress so seeking,
  // background tabs and low frame rates never accumulate positional error.
  const parts = [];
  function mount(node, begin, end, offset, spin) {
    parts.push({
      node,
      begin,
      end,
      offset: V(...offset),
      spin,
      home: node.position.clone(),
      rest: node.rotation.clone(),
    });
  }
  const smooth = T.MathUtils.smootherstep;
  const cap = group(hull, -0.34);
  bead(cap, gold, -0.04, 0.2, 0, 0.82, 0.605, 0.764);
  mount(cap, 0, 0.33, [0, 1.45, -0.65], [0.3, 0.3, -0.56]);
  const thorax = group(hull, -0.34, 0, 0);
  bead(thorax, carbon, 0, 0, 0, 0.82, 0.74, 0.75);

  for (const side of [-1, 1]) {
    const hub = group(thorax, -0.06, 0.055, 0.687 * side);
    hub.rotation.x = -0.13 * side;
    bead(hub, carbon, 0, 0, 0, 0.44, 0.44, 0.131);

    ring(hub, gold, 0.403, 0.034, 0, 0, 0.079 * side);
    const hex = mesh(
      hub,
      new T.CylinderGeometry(0.305, 0.305, 0.082, 6),
      gold,
      0,
      0,
      0.132 * side,
    );
    hex.rotation.x = Math.PI / 2;
    const inset = mesh(
      hub,
      new T.CylinderGeometry(0.255, 0.255, 0.085, 6),
      onyx,
      0,
      0,
      0.144 * side,
    );
    inset.rotation.x = Math.PI / 2;
    bead(hub, light, 0, 0, 0.185 * side, 0.066, 0.066, 0.032);
    batch(hub);
    mount(
      hub,
      0.08,
      0.47,
      [0, 0.45, side * 1.72],
      [0.6 * side, 0.1, 1.9 * side],
    );
  }
  const head = group(hull, -1.25, 0.01, 0);
  head.rotation.z = 0.16;
  bead(head, carbon, 0, 0, 0, 0.59, 0.58, 0.645);
  bead(head, gold, -0.032, 0.13, 0, 0.573, 0.49, 0.632);
  bead(head, carbon, -0.33, -0.17, 0, 0.34, 0.34, 0.43);
  for (const side of [-1, 1]) {
    const eye = group(head, -0.35, 0.055, 0.435 * side);
    eye.rotation.y = -0.6 * side;
    eye.rotation.z = -0.25;
    bead(eye, gold, 0, 0, 0, 0.34, 0.49, 0.219);
    bead(eye, onyx, 0, 0, side * 0.041, 0.32, 0.463, 0.222);
    cable(head, carbon, 0.029, [
      [-0.28, 0.46, 0.19 * side],
      [-0.53, 0.88, 0.36 * side],
      [-0.94, 1.02, 0.55 * side],
      [-1.23, 0.96, 0.64 * side],
    ]);
    bead(head, gold, -0.28, 0.46, 0.19 * side, 0.083);
    bead(head, gold, -1.23, 0.96, 0.64 * side, 0.112, 0.065, 0.067).rotation.z =
      0.2;
    cable(head, gold, 0.036, [
      [-0.46, -0.27, 0.17 * side],
      [-0.67, -0.38, 0.15 * side],
      [-0.71, -0.49, 0.05 * side],
    ]);
  }
  batch(head);
  mount(head, 0.12, 0.52, [-1.55, 0.67, 0.4], [0.12, -0.62, 0.42]);
  // Overlapping curved shells follow a single tapered abdominal contour.
  const tail = group(hull, 0.22, -0.04, 0);
  tail.rotation.z = -0.12;
  const profile = (t) =>
    0.702 *
    Math.pow(Math.sin(Math.PI * (0.19 + 0.81 * t)), 0.69) *
    (1 - 0.12 * t);
  const bands = [0, 0.15, 0.33, 0.48, 0.62, 0.76, 0.87, 0.95, 1];
  for (let i = 0; i < bands.length - 1; i++) {
    const lo = bands[i],
      hi = bands[i + 1];
    const points = Array.from({ length: 9 }, (_, n) => {
      const t = lo + ((hi - lo) * n) / 8;
      return new T.Vector2(
        profile(t) * (0.98 + 0.025 * Math.sin((n * Math.PI) / 8)),
        t * 1.92,
      );
    });
    const shell = group(tail);
    const plate = mesh(
      shell,
      new T.LatheGeometry(points, low ? 36 : 58),
      i % 2 ? gold : carbon,
    );
    plate.rotation.z = -Math.PI / 2;
    if (i)
      ring(
        shell,
        i % 2 ? light : gold,
        profile(lo) * 0.978,
        0.012,
        lo * 1.92,
      ).rotation.y = Math.PI / 2;
    mount(
      shell,
      0.06 + 0.043 * i,
      0.34 + 0.047 * i,
      [0.52 + i * 0.24, 0.42 * Math.cos(i * 0.56), 0.35 * Math.sin(i * 0.67)],
      [i * 0.2, 0.15 * Math.sin(i), 0.15 * Math.cos(i * 0.63)],
    );
  }
  const spine = group(tail);
  bead(spine, carbon, 0.78, 0, 0, 0.991, 0.564, 0.564);
  const stinger = mesh(
    spine,
    new T.ConeGeometry(0.113, 0.36, 24),
    carbon,
    2.003,
    0,
    0,
  );
  stinger.rotation.z = -Math.PI / 2;
  mount(spine, 0.015, 0.28, [0.36, -1.25, -0.76], [0, 0.25, -0.42]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = group(hull);
      const a = [-1.02 + 0.51 * i, -0.24, 0.32 * side],
        b = [-1.27 + 0.83 * i, -0.78, 0.74 * side],
        c = [-1.32 + 1.13 * i, -1.14, 0.61 * side],
        d = [-1.5 + 1.46 * i, -1.29, 0.71 * side];
      cable(leg, carbon, 0.064, [a, b]);
      cable(leg, gold, 0.042, [b, c]);
      cable(leg, carbon, 0.029, [
        c,
        d,
        [d[0] + (i === 0 ? -0.13 : 0.13), d[1] - 0.01, d[2]],
      ]);
      bead(leg, gold, ...b, 0.089);
      bead(leg, carbon, ...c, 0.064);
      batch(leg);
      mount(
        leg,
        0.22 + i * 0.065,
        0.53 + i * 0.07,
        [(i - 1) * 0.53, -1.58, 0.93 * side],
        [0.46 * side, 0.23 * side, (i - 1) * 0.34],
      );
    }
  }

  // Once the last shell seats, only the wings need independent draw calls.
  // Build this from the exact rest pose before any animated offsets are applied.
  const solid = hull.clone();
  body.add(solid);
  batch(solid);
  solid.visible = false;
  const blade = wingProfile();
  const wings = [];
  for (const side of [-1, 1]) {
    for (const rear of [false, true]) {
      const pivot = group(body, -0.42 + (rear ? 0.27 : 0), 0.5, 0.32 * side);
      const wing = blade.clone();
      pivot.add(wing);
      wing.scale.set(rear ? 0.77 : 1.04, rear ? 0.69 : 1.13, 1);
      mount(
        pivot,
        rear ? 0.41 : 0.51,
        rear ? 0.78 : 0.89,
        [rear ? 0.8 : -0.47, 1.1, 1.48 * side],
        [0, 0, 0],
      );
      wings.push({ pivot, side, rear });
    }
  }
  return {
    root,
    extent: 3.02,
    update(t, phase = 0, build = 1, lift = 0) {
      const loose = 1 - smooth(build, 0, 1);
      solid.visible = build >= 0.7;
      hull.visible = !solid.visible;
      if (build < 1 || !this.seated) {
        for (const { node, begin, end, home, rest, offset, spin } of parts) {
          const d = 1 - smooth(build, begin, end);
          node.position.copy(home).addScaledVector(offset, d);
          node.rotation.set(
            rest.x + spin[0] * d,
            rest.y + spin[1] * d,
            rest.z + spin[2] * d,
          );
        }
        this.seated = build >= 1;
      }
      root.scale.setScalar((1 - 0.39 * loose) * (1 - 0.22 * lift));
      root.rotation.set(
        0.14 + 0.035 * Math.sin(t * 0.81) + 0.32 * loose - 0.24 * lift,
        0.59 + 0.13 * Math.sin(t * 0.5) - 1.12 * loose + lift * 1.18,
        -0.21 + 0.045 * Math.sin(t * 0.7) + 0.31 * loose - 0.39 * lift,
      );
      body.position.y = -0.34 + 0.068 * Math.sin(t * 1.49);
      for (const { pivot, side, rear } of wings) {
        const fold = 1 - smooth(build, rear ? 0.55 : 0.64, rear ? 0.89 : 0.97);
        const spring = Math.sin(Math.PI * smooth(build, 0.83, 1));
        const flutter =
          0.104 * Math.sin(t * 3.5 + (rear ? 0.56 : 0)) +
          0.046 * Math.sin(t * 5.4);
        pivot.rotation.set(
          (0.23 + fold * 0.52) * side,
          side * ((rear ? -0.76 : -1.04) + 0.36 * fold),
          (rear ? 0.56 : 1.32) * (1 - 0.62 * fold) +
            flutter +
            0.19 * phase +
            0.27 * spring +
            0.13 * lift * Math.sin(t * 12),
          "ZYX",
        );
      }
    },
  };
}
export const models = { bee: createBee };

function createGyroscope() {
  const root = new T.Group();
  bead(root, onyx, 0, 0, 0, 0.88);
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const rotor = group(root),
      r = 1.13 + i * 0.35;
    ring(rotor, i === 1 ? carbon : gold, r, 0.093);
    ring(rotor, i === 1 ? gold : carbon, r + 0.105, 0.035);
    ring(rotor, light, r - 0.1, 0.011);
    const anchor = group(rotor, r, 0, 0);
    bead(anchor, carbon, 0, 0, 0, 0.19);
    ring(anchor, gold, 0.173, 0.027).rotation.y = Math.PI / 2;
    bead(rotor, gold, -r, 0, 0, 0.149);
    batch(rotor);
    rings.push(rotor);
  }
  return {
    root,
    extent: 2.94,
    update(t, stage) {
      root.rotation.z = t * 0.09;
      rings.forEach((m, i) => {
        m.rotation.set(
          0.55 + i * 0.64 + t * (0.22 + i * 0.04),
          0.38 - i * 0.42 + t * 0.28 + stage * i * 0.24,
          i,
        );
      });
    },
  };
}
function createToken() {
  const root = new T.Group();
  const disc = mesh(root, new T.CylinderGeometry(1.8, 1.8, 0.3, 96), gold);
  disc.rotation.x = Math.PI / 2;
  for (let i = 0; i < 84; i++) {
    const a = (i * Math.PI) / 42;
    const rib = mesh(
      root,
      new T.BoxGeometry(0.038, 0.023, 0.246),
      carbon,
      1.8 * Math.cos(a),
      1.8 * Math.sin(a),
      0,
    );
    rib.rotation.z = a;
  }
  for (const s of [-1, 1]) {
    const face = group(root, 0, 0, s * 0.16);
    face.rotation.y = s === 1 ? 0 : Math.PI;
    mesh(face, new T.CircleGeometry(1.56, 84), carbon);
    for (const r of [1.72, 1.56, 1.4]) ring(face, gold, r, 0.03);
    for (let j = 0; j < 36; j++) {
      const a = (j * Math.PI) / 18;
      bead(face, light, 1.47 * Math.cos(a), 1.47 * Math.sin(a), 0.015, 0.017);
    }
    const glyph = new T.Shape();
    glyph.moveTo(-0.63, 1);
    glyph.lineTo(0.65, 1);
    glyph.lineTo(0.53, 0.76);
    glyph.lineTo(0.12, 0.76);
    glyph.quadraticCurveTo(0.25, 0.66, 0.27, 0.52);
    glyph.lineTo(0.64, 0.52);
    glyph.lineTo(0.51, 0.29);
    glyph.lineTo(0.25, 0.29);
    glyph.quadraticCurveTo(0.16, -0.14, -0.38, -0.19);
    glyph.lineTo(0.53, -1.08);
    glyph.lineTo(0.12, -1.08);
    glyph.lineTo(-0.65, -0.25);
    glyph.lineTo(-0.65, 0.03);
    glyph.quadraticCurveTo(-0.14, -0.01, -0.075, 0.29);
    glyph.lineTo(-0.73, 0.29);
    glyph.lineTo(-0.61, 0.52);
    glyph.lineTo(-0.07, 0.52);
    glyph.quadraticCurveTo(-0.13, 0.8, -0.76, 0.76);
    glyph.closePath();
    mesh(
      face,
      new T.ExtrudeGeometry(glyph, {
        depth: 0.07,
        bevelThickness: 0.025,
        bevelSize: 0.017,
        bevelSegments: 3,
      }),
      gold,
    );
  }
  batch(root);
  return {
    root,
    extent: 2.2,
    update(t) {
      root.rotation.set(
        0.18 * Math.cos(t * 0.58),
        -0.43 + 0.44 * Math.sin(t * 0.63),
        -0.18,
      );
    },
  };
}

function createCells() {
  const root = new T.Group(),
    units = [];
  const tile = new T.CylinderGeometry(0.77, 0.77, 0.5, 6);
  for (let i = 0; i < 7; i++) {
    const angle = (i * Math.PI) / 3;
    const unit = group(
      root,
      i === 6 ? 0 : Math.cos(angle) * 1.43,
      i === 6 ? 0 : Math.sin(angle) * 1.43,
      0,
    );
    for (const [k, m] of [carbon, gold, carbon, gold].entries()) {
      const plate = mesh(unit, tile, m, 0, 0, 0.115 * k);
      plate.rotation.x = Math.PI / 2;
      plate.scale.y = 0.2;
    }
    const top = mesh(unit, tile, i === 6 ? gold : onyx, 0, 0, 0.459);
    top.rotation.x = Math.PI / 2;
    top.scale.set(0.92, 0.24, 0.92);
    bead(unit, i === 6 ? carbon : gold, 0, 0, 0.538, 0.18, 0.18, 0.07);
    batch(unit);
    units.push(unit);
  }
  return {
    root,
    extent: 2.85,
    update(t, step) {
      units.forEach(
        (m, i) =>
          (m.position.z =
            0.11 * Math.sin(t * 1.6 + i) +
            0.72 * Math.max(0, 1 - Math.abs(step - i))),
      );
      root.rotation.set(
        0.47 + 0.12 * Math.cos(t * 0.5),
        -0.33 + 0.14 * Math.sin(t * 0.7),
        -0.25 + 0.08 * Math.sin(t * 0.3),
      );
    },
  };
}
Object.assign(models, {
  engine: createGyroscope,
  token: createToken,
  cells: createCells,
});
