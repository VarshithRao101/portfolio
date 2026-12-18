import * as THREE from './vendor/three.module.js';

// The membrane and all its ribs use the same curved surface. u runs from
// shoulder to tip and v crosses the wing from trailing edge to leading edge.
function surface(u, v, fore) {
  const span = fore ? 3.13 : 2.38;
  const arch = Math.sin(Math.PI * u);
  const chord = Math.sqrt(Math.max(0, arch)) * (0.26 + 1.48 * u);
  const x = span * u;
  const y = fore
    ? 1.39 * u + 0.03 * arch + (v - 0.48) * chord
    : -0.24 * u - 0.23 * arch + (v - 0.42) * chord * 0.69;
  const z = -0.21 * u + arch * (0.22 - 0.62 * (v - 0.51) ** 2) + 0.15 * chord * (v - 0.5);
  return new THREE.Vector3(x, y, z);
}

export function makeWing(fore, materials) {
  const wing = new THREE.Group();
  const rows = 60,
    cols = 12;
  const positions = [],
    uv = [],
    indices = [];
  const point = (u, v) => surface(u, v, fore);
  for (let i = 0; i <= rows; i++) {
    // Extra samples near the tip keep the rounded edge smooth.
    const u = 0.5 - 0.5 * Math.cos((Math.PI * i) / rows);
    for (let j = 0; j <= cols; j++) {
      const v = j / cols;
      positions.push(...point(u, v).toArray());
      uv.push(u, v);
      if (i === rows || j === cols) continue;
      const k = i * (cols + 1) + j;
      indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
    }
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  sheet.setIndex(indices);
  sheet.computeVertexNormals();
  // Membrane and frame remain a single articulated wing.
  wing.add(new THREE.Mesh(sheet, materials.glass));

  // Branching spars divide a real bee wing into a handful of long cells.
  // Bake their swept tubes into one indexed mesh per pair of wings.
  const vertices = [],
    normals = [],
    triangles = [];
  function rib(path, radius, steps) {
    const curve = new THREE.CatmullRomCurve3(path.map(([u, v]) => point(u, v)));
    const tube = new THREE.TubeGeometry(curve, steps, radius, 6);
    const base = vertices.length / 3;
    vertices.push(...tube.attributes.position.array);
    normals.push(...tube.attributes.normal.array);
    for (const i of tube.index.array) triangles.push(i + base);
    tube.dispose();
  }
  for (const v of [0, 1]) {
    const edge = Array.from({ length: rows + 1 }, (_, i) => [0.5 - 0.5 * Math.cos((Math.PI * i) / rows), v]);
    rib(edge, v ? 0.021 : 0.012, rows);
  }
  const veins = fore
    ? [
        [
          [0, 0.6],
          [0.25, 0.61],
          [0.46, 0.7],
          [0.69, 0.77],
          [0.82, 0.86],
          [0.93, 1],
        ],
        [
          [0, 0.5],
          [0.2, 0.35],
          [0.35, 0.33],
          [0.57, 0.41],
          [0.78, 0.51],
          [0.96, 0.56],
          [1, 0.5],
        ],
        [
          [0.35, 0.33],
          [0.41, 0.56],
          [0.46, 0.7],
        ],
        [
          [0.35, 0.33],
          [0.49, 0.12],
          [0.54, 0],
        ],
        [
          [0.57, 0.41],
          [0.61, 0.64],
          [0.69, 0.77],
        ],
        [
          [0.57, 0.41],
          [0.65, 0.14],
          [0.67, 0],
        ],
        [
          [0.78, 0.51],
          [0.77, 0.69],
          [0.82, 0.86],
        ],
        [
          [0.78, 0.51],
          [0.86, 0.28],
          [0.88, 0],
        ],
        [
          [0.2, 0.35],
          [0.27, 0.07],
          [0.34, 0],
        ],
        [
          [0.46, 0.7],
          [0.42, 0.84],
          [0.42, 1],
        ],
      ]
    : [
        [
          [0, 0.6],
          [0.31, 0.71],
          [0.66, 0.81],
          [0.84, 0.8],
          [1, 0.52],
        ],
        [
          [0, 0.45],
          [0.32, 0.32],
          [0.52, 0.42],
          [0.82, 0.39],
          [0.97, 0.45],
        ],
        [
          [0.31, 0.71],
          [0.42, 0.52],
          [0.52, 0.42],
          [0.56, 0.21],
          [0.54, 0],
        ],
        [
          [0.66, 0.81],
          [0.73, 0.62],
          [0.82, 0.39],
          [0.83, 0],
        ],
        [
          [0.32, 0.32],
          [0.33, 0.15],
          [0.3, 0],
        ],
      ];
  veins.forEach((path, i) => rib(path, i < 2 ? 0.012 : 0.007, i < 2 ? 24 : 7));
  const frame = new THREE.BufferGeometry();
  frame.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  frame.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  frame.setIndex(triangles);
  wing.add(new THREE.Mesh(frame, materials.gold));
  return wing;
}
