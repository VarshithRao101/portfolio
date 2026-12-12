// Adapted from the user-supplied Particle Sphere — Originkit.
// Native Three.js version: Fibonacci shell, cursor repulsion and spring return.
import * as THREE from './vendor/three.module.js';

const host = document.querySelector('.art');
const hero = document.querySelector('.hero');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
host.classList.add('particle-art');
try {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.domElement.className = 'sphere-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 50);
  camera.position.z = 7.6;
  const count = matchMedia('(max-width: 620px)').matches ? 700 : 1300;
  const base = new Float32Array(count * 3);
  const positions = new Float32Array(count * 3);
  const displacement = new Float32Array(count * 3);
  const velocity = new Float32Array(count * 3);
  const phases = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * i / (count - 1), radius = Math.sqrt(1 - y * y);
    const angle = i * goldenAngle;
    const shell = 1.65 + Math.random() * .45;
    base.set([Math.cos(angle) * radius * shell, y * shell, Math.sin(angle) * radius * shell], i * 3);
    for (let axis = 0; axis < 3; axis++) phases[i * 3 + axis] = Math.random() * Math.PI * 2;
    sizes[i] = 1.8 + Math.random() * 2;
    color.set(i % 6 === 0 ? '#ffe8a1' : i % 3 === 0 ? '#e9a916' : '#ffce32');
    color.toArray(colors, i * 3);
  }
  positions.set(base);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { pixelRatio: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vColor;
      uniform float pixelRatio;
      void main(){ vColor=color; vec4 p=modelViewMatrix*vec4(position,1.0);
        gl_PointSize=clamp(size*pixelRatio*6.0/-p.z,1.0,12.0);
        gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 vColor;
      void main(){float r=length(gl_PointCoord-0.5)*2.0;
        if(r>1.0) discard;
        float alpha=(1.0-smoothstep(0.1,1.0,r))*.9;
        gl_FragColor=vec4(vColor,alpha);}`
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  const pointer = new THREE.Vector2(), cursor = new THREE.Vector2();
  let pointerActive = false, visible = true, contextLost = false;
  let frame = 0, last = 0, time = 0, burst = 0;
  const paused = () => reduce.matches || document.body.classList.contains('motion-paused');
  function draw(now) {
    frame = 0;
    const dt = Math.min((now - (last || now)) / 1000, .035); last = now;
    if (!paused()) {
      time += dt;
      cursor.lerp(pointer, 1 - Math.exp(-dt * 5));
      const rotation = time * .055, c = Math.cos(rotation), s = Math.sin(rotation);
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const mx = cursor.x * halfHeight * camera.aspect, my = cursor.y * halfHeight;
      for (let i = 0; i < count; i++) {
        const n = i * 3, bx = base[n], by = base[n + 1], bz = base[n + 2];
        const x = bx * c + bz * s, z = bz * c - bx * s;
        // Stable random phases give wandering motion without frame-to-frame jitter.
        const tx = x + Math.sin(time * .29 + phases[n]) * .24;
        const ty = by + Math.sin(time * .23 + phases[n + 1]) * .24;
        const tz = z + Math.cos(time * .26 + phases[n + 2]) * .24;
        const perspective = (camera.position.z - tz) / camera.position.z;
        const dx = tx + displacement[n] - mx * perspective;
        const dy = ty + displacement[n + 1] - my * perspective;
        const distance = Math.hypot(dx, dy), reach = .8;
        const force = pointerActive && tz > -.4 ? Math.max(0, 1 - distance / reach) * 5 : 0;
        for (let a = 0; a < 3; a++) {
          let push = a === 0 ? dx / (distance || 1) * force : a === 1 ? dy / (distance || 1) * force : 0;
          if (burst) push += (base[n + a] / 2 + Math.sin(phases[n + a]) * .4) * burst;
          velocity[n + a] += (push - displacement[n + a] * 2.2) * dt;
          velocity[n + a] *= Math.exp(-2.5 * dt);
          displacement[n + a] += velocity[n + a] * dt;
        }
        positions[n] = tx + displacement[n];
        positions[n + 1] = ty + displacement[n + 1];
        positions[n + 2] = tz + displacement[n + 2];
      }
      burst *= Math.exp(-dt * 6);
      if (burst < .01) burst = 0;
      geometry.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
    if (!paused() && visible && !document.hidden && !contextLost) frame = requestAnimationFrame(draw);
  }
  function schedule() {
    cancelAnimationFrame(frame); frame = 0; last = 0;
    if (visible && !document.hidden && !contextLost) draw(performance.now());
  }
  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = Math.max(7.6, 7 / camera.aspect);
    camera.updateProjectionMatrix(); schedule();
  }
  hero.addEventListener('pointermove', event => {
    if (paused() || event.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    pointer.set((event.clientX - r.left) / r.width * 2 - 1, 1 - (event.clientY - r.top) / r.height * 2);
    pointerActive = Math.abs(pointer.x) < 1 && Math.abs(pointer.y) < 1;
  });
  hero.addEventListener('pointerleave', () => { pointerActive = false; });
  hero.addEventListener('click', event => {
    if (paused() || event.target.closest('a,button,input,select')) return;
    const r = host.getBoundingClientRect();
    if (event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom) burst = 24;
  });
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }).observe(host);
  new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  reduce.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault(); contextLost = true; cancelAnimationFrame(frame); host.classList.remove('sphere-ready');
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false; host.classList.add('sphere-ready'); schedule();
  });
  host.append(renderer.domElement); host.classList.add('sphere-ready'); resize();
} catch (error) {
  host.classList.remove('sphere-ready');
  console.warn('Particle sphere unavailable; displaying static sphere fallback.', error);
}
