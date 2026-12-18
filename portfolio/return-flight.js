import * as THREE from '../hero/vendor/three.module.js';
import { compact } from '../hero/render-profile.js';
import { createBee } from '../hero/bee-sculpture.js?v=frames-1';
import { prepareSwarm, surfaceReveal } from './swarm.js?v=frames-1';
import { disposeScene } from './objects.js?v=mobile-1';
import { prepareSignature } from './signature.js?v=frames-1';

const { smoothstep } = THREE.MathUtils;

// Pull out of the same compound eye used by the opening bee.
export function* prepareReturnFlight(controls, renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(0.3)), 1, 0.00002, 65);
  const key = new THREE.DirectionalLight(0xffefd8, 2.65);
  const rim = new THREE.DirectionalLight(0xffad38, 4.8);
  key.position.set(-3, 6, 4);
  rim.position.set(3, 2, -3);
  scene.add(key, rim, new THREE.HemisphereLight(0xffeacb, 0xffb34e, 1.1));
  const bee = createBee();
  const yaw = 0.128;
  bee.update(0, 0, 0, 0, 0, yaw);
  yield;
  const { cloud, mask, uniforms, fit } = yield* prepareSwarm(bee.root);
  yield;
  const mark = yield* prepareSignature(cloud, uniforms, controls);
  // After the letters settle only the drifting gold flecks are visible.
  // Keep the full buffer available for a pointer wake or reverse scroll.
  const flecks = [];
  const { grains } = cloud.geometry.attributes;
  for (let i = 0; i < grains.count; i++) {
    if (grains.getW(i) >= 0.986) flecks.push(i);
  }
  const resting = new THREE.Uint32BufferAttribute(flecks, 1);
  scene.add(bee.root, cloud, mark.mesh);
  const dissolve = surfaceReveal(bee.root);
  renderer.compile(scene, camera);
  function render(renderer, state, aspect, ratio, h) {
    const { t, x, y, pointer, pulse, progress, kind, reduce, seconds, rotation } = state;
    const end = kind === 'signature';
    const p = end ? 1 : progress;
    const width = aspect * 6;
    const dive = reduce ? 0 : 1 - smoothstep(p, 0, 0.545);
    const form = reduce ? 1 : smoothstep(p, 0.363, 0.61);
    const near = dive > 0.42 ? 0.00008 : 0.025;
    if (camera.aspect !== aspect || camera.near !== near) {
      camera.near = near;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    camera.position.set(0, 0, 10);
    const size = Math.min(width / (compact ? 6.5 : 7.6), 0.895);
    const root = bee.root;
    root.scale.setScalar(size);
    root.rotation.set(-0.087, yaw, -0.018);
    root.position.set(-0.055 * size, 0.427 * size, 0);
    root.visible = form < 0.94;
    const eye = root.visible && bee.update(0, 0, 0, 0, dive, yaw);
    if (dive > 0) {
      const start = camera.position.z - eye.z;
      const gap = start * Math.pow((0.011 * size) / start, dive);
      camera.position.lerp(eye, 1 - Math.pow(gap / start, 1.86));
      camera.position.z = eye.z + gap;
    }
    dissolve.value = smoothstep(form, 0.09, 0.94);
    uniforms.elapsed.value = seconds;
    cloud.visible = form > 0 && !(reduce && end);
    mask.visible = seconds < 0.43 && form > 0.65;
    cloud.position.copy(root.position);
    cloud.position.y += form * 0.044 * Math.sin(t * 2.6);
    const turn = rotation.angle * smoothstep(p, 0.5, 0.68);
    cloud.rotation.set(
      -0.087 + form * rotation.pitch,
      yaw + turn + form * (0.047 * Math.sin(t * 0.67) + pulse * 0.16),
      -0.018 + form * 0.027 * Math.sin(t * 1.75),
    );
    uniforms.spread.value = Math.sin(cloud.rotation.y) ** 2;
    if (cloud.visible && seconds < 3) fit(aspect, size);
    uniforms.clock.value = t;
    uniforms.aspect.value = aspect;
    uniforms.cursor.value.set(x, -y);
    uniforms.power.value = reduce ? 0 : pointer;
    uniforms.glow.value = pulse;
    uniforms.pixel.value = compact
      ? ratio * 0.94
      : (ratio * Math.min(1.18, Math.max(0.84, h / 900)) * size) / 0.895;
    uniforms.form.value = form;
    camera.updateMatrixWorld();
    mark.update(camera, aspect, state);
    cloud.geometry.setIndex(seconds > 3 && uniforms.power.value < 0.004 ? resting : null);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = true;
  }
  return {
    render,
    reset: mark.reset,
    dispose() {
      mark.reset();
      disposeScene(scene);
    },
  };
}
