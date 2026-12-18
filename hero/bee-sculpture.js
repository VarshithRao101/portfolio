import * as THREE from './vendor/three.module.js';
import { makeWing } from './bee-wing.js';
import { beeMaterials } from './bee-materials.js?v=frames-1';
import { compact } from './render-profile.js';

const V = THREE.Vector3;
const { smoothstep } = THREE.MathUtils;

// Dual of a subdivided icosahedron. Faces meeting at a vertex define a
// polygon, typically a hexagon, with shared corners on the curved surface.
function cells(detail) {
  const sphere = new THREE.IcosahedronGeometry(1, detail);
  const attr = sphere.attributes.position;
  const points = new Map();
  for (let i = 0; i < attr.count; i += 3) {
    const tri = [0, 1, 2].map((j) => new V().fromBufferAttribute(attr, i + j));
    const corner = new V().add(tri[0]).add(tri[1]).add(tri[2]).normalize();
    for (const n of tri) {
      const key = n
        .toArray()
        .map((x) => Math.round(x * 1000))
        .join(',');
      if (!points.has(key)) points.set(key, { n, loop: [] });
      points.get(key).loop.push(corner);
    }
  }
  sphere.dispose();
  for (const { n, loop } of points.values()) {
    const a = loop[0].clone().cross(n).normalize(),
      b = n.clone().cross(a);
    const angle = (p) => Math.atan2(p.dot(b), p.dot(a));
    loop.sort((l, r) => angle(l) - angle(r));
  }
  return points.values();
}

// Both bees have the same shell and hair, but different poses, materials and
// WebGL contexts. Share the immutable vertex data while the first bee lives.
const coats = new Map();
function buildCoat(type, radii) {
  const geo = new THREE.BufferGeometry();
  const cached = coats.get(type);
  if (cached) {
    for (const [name, attr] of Object.entries(cached))
      geo.setAttribute(name, new THREE.BufferAttribute(attr.array, attr.itemSize));
    return geo;
  }
  const tail = type === 'tail',
    head = type === 'head';
  const detail = tail ? 4 : head ? 2 : 3;
  const positions = [],
    normals = [],
    pivots = [],
    colors = [];
  let state = 76544;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const map = (n) => {
    const taper = tail ? 1 - 0.22 * n.x - 0.11 * n.x * n.x : 1;
    return new V(n.x * radii.x, n.y * radii.y * taper, n.z * radii.z * taper);
  };
  const normal = (n) => n.clone().divide(radii).normalize();
  function pigment(n) {
    if (tail) {
      const t = n.x + 0.026 * n.y;
      // Fine overlapping hair along the edges of the dark abdominal bands.
      return smoothstep(Math.sin((t + 0.96) * Math.PI * 3.58), -0.12, 0.15) * (1 - smoothstep(t, 0.78, 0.93));
    }
    if (head) return smoothstep(n.y + 0.47 * n.x, -0.14, 0.13);
    return smoothstep(0.3 - n.z * n.z + 0.42 * n.y + 0.24 * n.x + 0.2 * Math.sin(6 * n.x), -0.34, 0.07);
  }
  for (const { n, loop } of cells(detail)) {
    const center = map(n),
      axis = normal(n);
    // The lower abdominal shell stays attached even when the pointer is
    // directly over it. A falloff at the equator avoids a hard hinge.
    const weight = tail ? smoothstep(n.y, -0.22, 0.42) : smoothstep(n.y, -1.18, -0.12);
    const add = (p, dir, gold, shade, tip = 0) => {
      positions.push(p.x, p.y, p.z);
      normals.push(dir.x, dir.y, dir.z);
      pivots.push(center.x, center.y, center.z, weight);
      colors.push(gold, shade, tip);
    };
    const base = 0.82 + random() * 0.18;
    const inset = (p) => p.clone().addScaledVector(axis, -0.095).lerp(center, 0.054);
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i],
        b = loop[(i + 1) % loop.length];
      const pa = map(a),
        pb = map(b);
      add(center, axis, pigment(n), base);
      add(pa, normal(a), pigment(a), base);
      add(pb, normal(b), pigment(b), base);
      for (const p of [pa, pb, inset(pa), inset(pa), pb, inset(pb)]) add(p, axis, 0, 1, -1);
      // Populate each triangle in barycentric coordinates. Keep a distinct
      // comb direction on the face, thorax and tapered abdomen.
      const strands = compact ? (head ? 6 : tail ? 5 : 9) : head ? 22 : tail ? 15 : 26;
      for (let j = 0; j < strands; j++) {
        const u = Math.sqrt(random()),
          v = random();
        const q = n
          .clone()
          .multiplyScalar(1 - u)
          .addScaledVector(a, u * (1 - v))
          .addScaledVector(b, u * v)
          .normalize();
        const root = map(q),
          dir = normal(q);
        const gold = pigment(q);
        const length =
          (head ? 0.075 : tail ? 0.093 : 0.16) * (0.32 + 0.95 * random() ** 2) * (0.65 + 0.42 * gold);
        const hair = dir.clone();
        hair.x += (head ? -0.31 : tail ? 0.76 : 0.45) + 0.55 * (random() - 0.5);
        hair.y += 0.55 * (random() - 0.5) - (q.y < 0 ? 0.32 : 0);
        hair.z += 0.45 * (random() - 0.5);
        hair.normalize();
        const tip = root.clone().addScaledVector(hair, length);
        const width = (compact ? 0.007 : 0.004) * (0.42 + random());
        const cross = new V(-hair.y, hair.x, random() - 0.5).normalize().multiplyScalar(width);
        const shade = 0.5 + random() * 0.75;
        add(root.clone().sub(cross), dir, gold, shade * 0.64);
        add(root.add(cross), dir, gold, shade * 0.64);
        add(tip, dir, gold, shade + 0.15, random() * 0.85);
      }
    }
  }
  for (const [name, values, size] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['pivot', pivots, 4],
    ['coat', colors, 3],
  ]) {
    geo.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
  }
  coats.set(type, geo.attributes);
  geo.addEventListener('dispose', () => coats.delete(type));
  return geo;
}

export function createBee() {
  const root = new THREE.Group();
  const m = beeMaterials();
  const sphere = compact ? new THREE.SphereGeometry(1, 12, 8) : new THREE.SphereGeometry(1, 24, 16);
  const lens = compact ? new THREE.SphereGeometry(1, 56, 40) : new THREE.SphereGeometry(1, 96, 64);
  const wire = new THREE.MeshBasicMaterial({ color: 0xffb022, wireframe: true });
  const group = (parent, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
    const obj = new THREE.Mesh(geo, mat);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function oval(parent, mat, point, scale, geometry = sphere) {
    const o = mesh(parent, geometry, mat, ...point);
    o.scale.set(...scale);
    return o;
  }
  function stroke(parent, mat, path, width, endWidth = width) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new V(...p)));
    const tube = new THREE.TubeGeometry(curve, path.length * 4, width, 7);
    // Taper the swept cross sections rather than ending legs in blunt rods.
    const attr = tube.attributes.position;
    for (let i = 0; i < attr.count; i += 8) {
      const t = i / (attr.count - 8);
      const center = curve.getPointAt(t);
      for (let j = i; j < i + 8; j++) {
        const p = new V().fromBufferAttribute(attr, j).lerp(center, t * (1 - endWidth / width));
        attr.setXYZ(j, p.x, p.y, p.z);
      }
    }
    return mesh(parent, tube, mat);
  }
  function body(parent, type, radii) {
    mesh(parent, buildCoat(type, new V(...radii)), m.shell);
    const inner = new THREE.IcosahedronGeometry(1, 3);
    oval(
      parent,
      m.chitin,
      [0, 0, 0],
      radii.map((x) => x * 0.81),
      inner,
    );
    oval(
      parent,
      wire,
      [0, 0, 0],
      radii.map((x) => x * 0.816),
      inner,
    );
  }

  const abdomen = group(root, 1.21, -0.29, -0.14);
  abdomen.rotation.z = -0.39;
  body(abdomen, 'tail', [1.38, 0.605, 0.6]);
  stroke(
    abdomen,
    m.chitin,
    [
      [1.26, 0, 0],
      [1.42, -0.01, 0],
      [1.56, -0.04, 0],
    ],
    0.078,
    0.002,
  );

  const thorax = group(root, -0.38, 0.18, 0);
  body(thorax, 'chest', [0.81, 0.72, 0.72]);
  const head = group(root, -1.49, 0.32, 0.18);
  body(head, 'head', [0.61, 0.638, 0.57]);
  const wings = [],
    legs = [],
    antennae = [];
  // The bee faces local -X, with its anatomical left eye on +Z.
  let leftEye;
  for (const s of [-1, 1]) {
    // The large ovoid cornea is a separate surface with a field of individual lenses.
    const socket = group(head, -0.117, 0.04, s * 0.451);
    socket.rotation.set(-0.085 * s, -0.21 * s, -0.44);
    oval(socket, m.chitin, [0, 0, 0], [0.325, 0.491, 0.167]);
    const pupil = oval(socket, m.eye, [0, 0, 0.046 * s], [0.304, 0.463, 0.205], lens);
    if (s === 1) leftEye = pupil;
    const feeler = group(head, -0.503, 0.12, s * 0.205);
    const line = [
      [0, 0, 0],
      [-0.21, 0.354, 0.049 * s],
      [-0.35, 0.479, 0.08 * s],
      [-0.59, 0.531, 0.16 * s],
      [-0.89, 0.479, 0.29 * s],
      [-1.05, 0.397, 0.35 * s],
    ];
    stroke(feeler, m.chitin, line, 0.041, 0.017);
    oval(feeler, m.gold, line[2], [0.039, 0.04, 0.042]);
    oval(feeler, m.chitin, line[5], [0.048, 0.027, 0.026]);
    antennae.push(feeler);
    stroke(
      head,
      m.chitin,
      [
        [-0.41, -0.25, 0.14 * s],
        [-0.49, -0.421, 0.093 * s],
        [-0.48, -0.56, 0.05 * s],
        [-0.42, -0.63, 0],
      ],
      0.102,
      0.009,
    );
    // Articulated legs: the distant pair sits further forward in projection.
    const plans = [
      [
        [-0.98, -0.104, 0.345],
        [-1.42, -0.44, 0.55],
        [-1.36, -0.87, 0.571],
        [-1.08, -1.22, 0.541],
      ],
      [
        [-0.552, -0.134, 0.441],
        [-0.684, -0.541, 0.827],
        [-0.46, -1.11, 0.9],
        [-0.106, -1.438, 0.89],
      ],
      [
        [-0.013, -0.028, 0.419],
        [0.419, -0.324, 0.765],
        [0.873, -0.94, 0.803],
        [1.39, -1.323, 0.787],
      ],
    ];
    plans.forEach((plan, i) => {
      const [origin, ...rest] = plan;
      const leg = group(root, origin[0], origin[1], s * origin[2]);
      const chain = [
        [0, 0, 0],
        ...rest.map(([x, y, z], j) => [
          x - origin[0] - (s < 0 ? 0.18 * (j + 1) : 0),
          y - origin[1] + (s < 0 ? 0.094 : 0),
          s * (z - origin[2]),
        ]),
      ];
      for (let j = 0; j < 3; j++) {
        const from = new V(...chain[j]),
          to = new V(...chain[j + 1]);
        const mid = from.clone().lerp(to, 0.5);
        const r = (j === 2 ? 0.048 : 0.083) * (i === 2 ? 1.24 : i === 0 ? 0.79 : 1);
        const segment = oval(leg, m.chitin, mid.toArray(), [r, from.distanceTo(to) * 0.56, r]);
        segment.quaternion.setFromUnitVectors(new V(0, 1, 0), to.clone().sub(from).normalize());
        oval(leg, m.gold, from.toArray(), [r * 0.78, r * 0.78, r * 0.78]);
        if (j === 1) {
          // Short combs of stiff pollen hairs along each tibia.
          const bristles = [];
          for (let k = 1; k < 24; k++) {
            const p = from.clone().lerp(to, k / 24);
            p.x -= r * 0.85 * Math.sin((k * Math.PI) / 24);
            bristles.push(
              p.x,
              p.y,
              p.z,
              p.x - 0.047,
              p.y - 0.054,
              p.z + 0.03 * s,
              p.x + 0.012,
              p.y - 0.012,
              p.z,
            );
          }
          const brush = new THREE.BufferGeometry();
          brush.setAttribute('position', new THREE.Float32BufferAttribute(bristles, 3));
          mesh(leg, brush, wire);
        }
      }
      const [x, y, z] = chain[3];
      stroke(
        leg,
        m.chitin,
        [
          [x, y, z],
          [x + 0.124, y - 0.107, z],
          [x + 0.235, y - 0.158, z],
          [x + 0.27, y - 0.216, z],
        ],
        0.042,
        0.005,
      );
      legs.push(leg);
    });
    for (const fore of [false, true]) {
      const base = group(root, -0.433, 0.608, 0.438 * s);
      const wing = makeWing(fore, m);
      base.add(wing);
      wing.scale.set(fore ? 1.027 : 1.11, fore ? 0.87 : 0.76, s);
      oval(base, m.gold, [0, 0, 0], [0.15, 0.084, 0.114]);
      wings.push({ base, fore, s });
    }
  }
  const eyePoint = new V();
  const aim = new V();
  function update(time, mouseX, mouseY, scatter, zoom, yaw) {
    const scale = root.scale.x;
    m.cursor.value.set(mouseX, mouseY, scale);
    m.strength.value = scatter;
    m.macro.value = zoom;
    const reach = (localX, localY) => {
      aim.set(localX, localY, 0.35).applyQuaternion(root.quaternion).multiplyScalar(scale).add(root.position);
      const ratio = 10 / (10 - aim.z);
      return (
        scatter *
        (1 - smoothstep(Math.hypot(aim.x * ratio - mouseX, aim.y * ratio - mouseY) / scale, 0.22, 1.65))
      );
    };
    const side = Math.cos(yaw);
    const front = Math.abs(Math.sin(yaw));
    const lift = reach(-1.53, 0.32);
    head.position.set(-1.49 - 0.21 * lift, 0.32 + 0.26 * lift, (0.18 + 0.16 * lift) * side);
    head.rotation.set(
      0.034 * Math.sin(time * 2),
      0.225 * side,
      -0.105 + 0.037 * Math.sin(time * 2.4) + 0.16 * lift,
    );
    antennae.forEach(
      (a, i) => (a.rotation.z = 0.1 * Math.sin(3.2 * time + i * 2.6) + 0.38 * i + 0.12 * lift),
    );
    legs.forEach((leg, i) => {
      const k = reach(leg.position.x, leg.position.y - 0.66);
      leg.rotation.z = 0.083 * Math.sin(3.7 * time + i * 0.89) + ((i % 3) - 1) * 0.42 * k;
      leg.position.y = [-0.104, -0.134, -0.028][i % 3] - 0.113 * k;
    });
    const beat = Math.sin(time * 23);
    for (const { base, fore, s } of wings) {
      base.rotation.set(
        s * (0.096 + 0.33 * beat),
        -s * (0.31 + 0.21 * beat + 0.73 * front * front),
        (fore ? -0.085 : 0.136) + 0.095 * (1 - s * side) + beat * 0.079,
        'ZXY',
      );
    }
    eyePoint.set(0, 0, 1);
    return leftEye.localToWorld(eyePoint);
  }
  return { root, update, iris: m.eye.uniforms.iris.value };
}
