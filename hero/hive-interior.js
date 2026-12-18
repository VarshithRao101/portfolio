import * as THREE from './vendor/three.module.js';

// A curved wall of recessed wax cells. The centre stays in shadow behind
// the insect, while deeper rims on the periphery give the entrance parallax.
export function createHoneycomb() {
  const position = [],
    colors = [],
    faces = [];
  const r = 0.88;
  const spacing = Math.sqrt(3) * r;
  const wax = new THREE.Color();
  const corners = 6;
  for (let col = -14; col <= 14; col++) {
    for (let row = -9; row <= 9; row++) {
      const x = 1.5 * r * col,
        y = spacing * (row + 0.5 * (col & 1));
      const radius = Math.hypot(x, y * 1.28);
      const seed = 0.5 + 0.5 * Math.sin(col * 44.563 + row * 78.963);
      const relief = 0.64 + seed * 0.61;
      const lip = 0.68 + 0.32 * Math.sin(col * 37.6 + row * 19.27);
      const honey = Math.pow(seed, 6);
      const layers = [
        [1, -0.42, 0.11],
        [0.966, -0.05, 0.34],
        [0.925, 0, 0.82],
        [0.865, -0.04, 0.51],
        [0.833, -0.14, 0.28],
        [0.805, -relief, 0.056],
        [0.748, -relief - 0.08, 0.08 + honey * 0.18],
        [0, -relief - 0.13, 0.035 + honey * 0.23],
      ];
      const offset = position.length / 3;
      for (let ring = 0; ring < layers.length; ring++) {
        const [size, depth, light] = layers[ring];
        for (let i = 0; i < corners; i++) {
          const a = (i * Math.PI) / 3;
          const px = x + r * size * Math.cos(a),
            py = y + r * size * Math.sin(a);
          const curve = Math.min(15, 0.087 * (px * px + py * py * 1.35));
          // Shared edges meet exactly, even between cells of uneven depth.
          position.push(px, py, -8.8 + curve + depth + (ring ? 0.34 * seed : 0));
          const edge = THREE.MathUtils.smoothstep(radius, 2.1, 8.2);
          const flare = 0.65 + 0.35 * Math.sin(a - 0.57 + x * 0.28);
          const value = (0.09 + 0.85 * edge) * light * lip * flare;
          wax.setRGB(
            0.063 + 0.097 * (1 - edge) + value,
            0.047 + 0.038 * (1 - edge) + value * (0.36 + 0.18 * seed),
            0.029 + value * 0.073,
          );
          colors.push(wax.r, wax.g, wax.b);
          if (!ring) continue;
          const j = offset + ring * corners + i,
            next = offset + ring * corners + ((i + 1) % corners);
          faces.push(j - corners, next - corners, j, j, next - corners, next);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  return new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexColors: true,
      vertexShader: `
      varying vec3 wax;
      varying vec3 local;
      void main(){
        wax=color;
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 wax;
      varying vec3 local;
      void main(){
        float d=length(local.xy*vec2(.92,1.17));
        float haze=exp(-d*d*.043);
        float vignette=1.-.79*smoothstep(5.,12.,d);
        float fleck=fract(sin(dot(floor(local.xy*260.),vec2(87.,69.)))*927.267);
        vec3 warm=vec3(.141,.066,.01)*haze;
        gl_FragColor=vec4((wax*(.73+fleck*.08)+warm)*vignette,1.);
      }`,
    }),
  );
}
