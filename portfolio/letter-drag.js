import * as THREE from '../hero/vendor/three.module.js';

// The ray and spring offsets live in the wordmark's own coordinate system.
// Reprojecting the pointer each frame keeps the grip under the cursor even
// while the wordmark tilts, the viewport changes or the page is zoomed.
export function letterDrag({ stage, on, start }, letters) {
  const placements = Array.from({ length: letters.length + 1 }, () => new THREE.Matrix4());
  const ray = new THREE.Raycaster();
  const inverse = new THREE.Matrix4();
  const ndc = new THREE.Vector2();
  const point = new THREE.Vector3();
  const localRay = new THREE.Ray();
  const springs = new Map();
  const front = 0.087;
  let camera,
    hold,
    pointer,
    enabled = false,
    reduced = false;
  function coordinates(z) {
    const box = stage.getBoundingClientRect();
    ndc.set((2 * (pointer.x - box.left)) / box.width - 1, 1 - (2 * (pointer.y - box.top)) / box.height);
    ray.setFromCamera(ndc, camera);
    localRay.copy(ray.ray).applyMatrix4(inverse);
    return localRay.at((z - localRay.origin.z) / localRay.direction.z, point);
  }
  // Include counters and the area beside the stem of a T when picking.
  function pick() {
    if (!enabled || !pointer) return -1;
    const p = coordinates(front);
    let selected = -1,
      top = -Infinity;
    for (const [i, letter] of letters.entries()) {
      const matrix = placements[i + 1];
      const m = matrix.elements;
      const x = p.x - m[12],
        y = p.y - m[13];
      const u = m[0] * x + m[1] * y - letter.x;
      const v = m[4] * x + m[5] * y - letter.y;
      if (Math.abs(u) <= letter.half + 0.035 && Math.abs(v) <= 0.55 && m[14] > top) {
        selected = i;
        top = m[14];
      }
    }
    return selected;
  }
  function cursor() {
    const state = hold ? 'grabbing' : pick() >= 0 ? 'grab' : '';
    if (state) {
      if (stage.dataset.pick !== state) stage.dataset.pick = state;
    } else if (stage.hasAttribute('data-pick')) delete stage.dataset.pick;
  }
  function move(e) {
    if (!enabled || !e.isPrimary) return;
    pointer = { x: e.clientX, y: e.clientY };
    cursor();
    start();
  }
  function grab(e) {
    if (!enabled || hold || e.button !== 0 || !e.isPrimary) return;
    move(e);
    const i = pick();
    if (i < 0) return;
    e.preventDefault();
    const letter = letters[i];
    const center = new THREE.Vector3(letter.x, letter.y, 0).applyMatrix4(placements[i + 1]);
    const grip = coordinates(front + center.z)
      .clone()
      .sub(center);
    springs.delete(i);
    hold = { i, id: e.pointerId, grip };
    stage.setPointerCapture(e.pointerId);
    cursor();
    start();
  }
  function transform(i, dx, dy, z, angle) {
    const { x, y } = letters[i];
    const matrix = placements[i + 1].makeRotationZ(angle);
    const m = matrix.elements;
    matrix.setPosition(x + dx - m[0] * x - m[4] * y, y + dy - m[1] * x - m[5] * y, z);
  }
  function drag() {
    const { i, grip } = hold;
    const { x, y } = letters[i];
    const p = coordinates(front + 0.14);
    const angle = -0.16 * Math.tanh((p.x - grip.x - x) * 0.64);
    const dx = p.x - x - grip.x * Math.cos(angle) + grip.y * Math.sin(angle);
    const dy = p.y - y - grip.y * Math.cos(angle) - grip.x * Math.sin(angle);
    transform(i, dx, dy, 0.14, angle);
    return { dx, dy, angle };
  }
  function release(e) {
    if (!hold || (e?.pointerId !== undefined && e.pointerId !== hold.id)) return;
    const { i, id } = hold;
    if (e?.type === 'pointerup') pointer = { x: e.clientX, y: e.clientY };
    if (reduced) placements[i + 1].identity();
    else springs.set(i, { ...drag(), start: performance.now() });
    hold = null;
    if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
    cursor();
    start();
  }
  function reset() {
    if (!enabled) return;
    enabled = false;
    if (hold && stage.hasPointerCapture(hold.id)) stage.releasePointerCapture(hold.id);
    hold = pointer = null;
    springs.clear();
    for (const matrix of placements) matrix.identity();
    cursor();
  }
  on(stage, 'pointerdown', grab);
  on(stage, 'pointermove', move);
  on(stage, 'pointerleave', () => {
    if (!hold) {
      pointer = null;
      cursor();
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(stage, type, release);
  on(window, 'blur', release);

  function update(mesh, view, seconds, reduce) {
    if (seconds < 2.85) return reset();
    enabled = true;
    reduced = reduce;
    camera = view;
    inverse.copy(mesh.matrixWorld).invert();
    if (hold) drag();
    const now = performance.now();
    for (const [i, spring] of springs) {
      const t = (now - spring.start) * 0.001;
      if (t >= 1.12 || reduce) {
        placements[i + 1].identity();
        springs.delete(i);
      } else {
        // Damped oscillator with zero initial speed and a short overshoot.
        const k = Math.exp(-6 * t) * (Math.cos(11 * t) + (6 / 11) * Math.sin(11 * t));
        transform(i, spring.dx * k, spring.dy * k, 0.14 * k * k, spring.angle * k);
      }
    }
    cursor();
  }
  return { placements, update, reset, held: () => !!hold };
}
