import * as THREE from './vendor/three.module.js';
import { compact, mobileRatio } from './render-profile.js';
import { drawingBuffer } from './drawing-buffer.js';
import { createBee } from './bee-sculpture.js?v=frames-1';
import { createHoneycomb } from './hive-interior.js';
import { createHiveScene } from './hive-scene.js?v=mobile-1';
import { createAssembly, surfaceReveal } from '../portfolio/swarm.js?v=frames-1';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const distance = 10;
const frameHeight = 6;
const rightProfile = Math.PI - 0.225;
const leftProfile = 0.128;
const canSwing = (p) => p < 0.018;
const canRotate = (p) => p >= 0.445 && p < 0.797;

// Position is measured against the sticky section's actual travel. This
// keeps native scrolling, Lenis, browser history and keyboard jumps in sync.
export function startJourney(root) {
  const track = root.closest('.bee-journey');
  const canvas = root.querySelector('.sh-canvas');
  const ring = root.querySelector('.sh-cursor-ring');
  const dot = root.querySelector('.sh-cursor-dot');
  const motion = root.querySelector('.sh-motion');
  const skip = root.querySelector('.sh-scroll');
  const hint = root.querySelector('.sh-hint');
  const copy = [...root.querySelectorAll('.sh-copy,.sh-side,.sh-pitch')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const portrait = matchMedia('(orientation: portrait) and (max-width: 1024px)');
  const lifetime = new AbortController();
  const listen = (target, event, handler) =>
    target.addEventListener(event, handler, { signal: lifetime.signal, passive: event === 'scroll' });

  const camera = new THREE.PerspectiveCamera(
    THREE.MathUtils.radToDeg(2 * Math.atan(frameHeight / (2 * distance))),
    1,
    0.001,
    70,
  );
  const scene = new THREE.Scene();
  let renderer,
    bee,
    hive,
    assembly,
    dissolve,
    flightTime = 0;
  const swing = { angle: 0, speed: 0 };
  const rotation = { yaw: 0, pitch: 0, start: 0.655 };
  const follow = new THREE.Vector2();
  // A drag made during the scroll turn needs its own travel to ease out.
  const dragWeight = (p) => 1 - smoothstep(p, rotation.start, Math.max(0.788, rotation.start + 0.04));
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  let drag = null;
  let visible = true,
    paused = false,
    destroyed = false;
  let frame = 0,
    last = 0,
    time = 0,
    width = 0,
    height = 0,
    viewWidth = 0,
    progress = 0;
  let activePointer = false,
    pointerOn = false,
    force = 0;
  let cursorX = 0,
    cursorY = 0,
    ringX = 0,
    ringY = 0,
    aimX = 0,
    aimY = 0;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !compact || devicePixelRatio < 1.5,
      powerPreference: 'high-performance',
    });
    const key = new THREE.DirectionalLight(0xffefd8, 2.65);
    const rim = new THREE.DirectionalLight(0xffad38, 4.8);
    key.position.set(-3, 6, 4);
    rim.position.set(3, 2, -3);
    scene.add(key, rim, new THREE.HemisphereLight(0xffeacb, 0xffb34e, 1.1));
    bee = createBee();
    bee.update(0, 0, 0, 0, 0, rightProfile);
    assembly = createAssembly(bee.root);
    dissolve = surfaceReveal(bee.root);
    hive = createHiveScene(scene);
    hive.chamber.add(createHoneycomb(), bee.root, assembly.cloud);
    // Queue the hidden chamber's programs while the opening hive is loading.
    if (compact) renderer.compile(scene, camera);
    track.classList.add('sh-enabled');
  } catch (error) {
    console.warn('3D bee unavailable, using a still frame.', error);
    renderer?.dispose();
    root.classList.add('sh-fallback');
    return {
      destroy() {
        root.classList.remove('sh-fallback');
      },
    };
  }

  function start() {
    if (!frame && !destroyed && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  const buffer = drawingBuffer(() => {
    if (!width || !height) return;
    const maxRatio = Math.min(2, Math.sqrt(2600000 / (width * height)));
    const ratio = compact
      ? mobileRatio(width, height)
      : Math.min(Math.max(devicePixelRatio, 1.25), maxRatio);
    renderer.setDrawingBufferSize(width, height, ratio);
    bee.iris.x = canvas.width / 2;
    bee.iris.y = canvas.height / 2;
    start();
  });
  function resize() {
    const rotated = touch.matches && width && width !== root.clientWidth;
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    if (rotated && visible && progress > 0 && progress < 1) {
      release();
      const rect = track.getBoundingClientRect();
      scrollTo({ top: scrollY + rect.top + progress * (rect.height - height), behavior: 'instant' });
    }
    viewWidth = (frameHeight * width) / height;
    if (renderer) {
      buffer.resize(width);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      stage(progress);
    }
    start();
  }

  function stage(p) {
    const fade = smoothstep(p, 0.018, 0.164);
    const zoom = smoothstep(p, 0.787, 0.843);
    const portal = smoothstep(p, 0.93, 0.999);
    root.style.setProperty('--copy-opacity', 1 - fade);
    root.style.setProperty(
      '--scene-center',
      lerp(portrait.matches ? 50 : 68.5, 50, smoothstep(p, 0.04, 0.24)) + '%',
    );
    bee.iris.z = portal * 1.56;
    root.style.setProperty('--nav-opacity', 1 - zoom);
    root.classList.toggle('sh-iris', portal > 0);
    root.classList.toggle('sh-through', portal === 1);
    for (const el of copy) {
      if (el.inert !== (fade === 1)) el.inert = fade === 1;
    }
    root.classList.toggle('sh-close', zoom === 1);
    root.classList.toggle('sh-flight', canRotate(p));
    const prompt = canSwing(p)
      ? touch.matches
        ? 'Drag hive · Swipe up to drop'
        : 'Drag hive · Scroll to drop'
      : p < 0.206
        ? 'Scroll to drop'
        : p < 0.445
          ? 'Scroll into the hive'
          : canRotate(p)
            ? touch.matches
              ? 'Touch to scatter · Drag to rotate'
              : 'Move to fly · Drag to rotate'
            : 'Scroll into the left eye';
    if (hint.textContent !== prompt) hint.textContent = prompt;
    skip.setAttribute(
      'aria-label',
      p < 0.2
        ? 'Drop the hive'
        : p < 0.47
          ? 'Enter the hive'
          : p < 0.79
            ? 'Turn to the left side'
            : 'Enter the left eye',
    );
  }

  function renderScene(p, dt) {
    if (drag && !(drag.type === 'hive' ? canSwing(p) : canRotate(p))) release();
    if (p >= 0.18) swing.angle = swing.speed = 0;
    if (p < 0.425) rotation.pitch = rotation.yaw = 0;
    if (!paused && !reduce.matches && drag?.type !== 'hive') {
      // Small integration steps keep the damped pendulum stable on slow GPUs.
      for (let remaining = dt; remaining > 0; remaining -= 1 / 120) {
        const h = Math.min(1 / 120, remaining);
        swing.speed -= h * (26 * Math.sin(swing.angle) + 3.25 * swing.speed);
        swing.angle += h * swing.speed;
      }
    }
    const unit = hive.positionHive(
      p,
      time,
      viewWidth,
      renderer.getPixelRatio(),
      reduce.matches,
      swing.angle,
      camera,
      portrait.matches,
    );
    const near = p > 0.81 ? 0.00009 : 0.001;
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    if (!hive.chamber.visible) {
      activePointer = false;
      follow.set(0, 0);
      force = 0;
      renderer.render(scene, camera);
      return;
    }

    const turn = smoothstep(p, 0.655, 0.788);
    const dive = smoothstep(p, 0.797, 1);
    const motionScale = 1 - smoothstep(p, 0.755, 0.819);
    const drift = Math.sin(time * 1.94) * 0.051;
    const obj = bee.root;
    if (!canRotate(p) || (drag && !drag.touch)) activePointer = false;
    const enabled = activePointer && !paused;
    const targetX = (cursorX / width - 0.5) * viewWidth,
      targetY = (0.5 - cursorY / height) * frameHeight;
    // Steer both representations of the bee. Hold its position while
    // inspecting it by drag, then return to the eye path as the zoom begins.
    if (reduce.matches || p < 0.425) follow.set(0, 0);
    else if (!drag && !paused) {
      const ease = 1 - Math.exp(-8 * dt);
      follow.x = lerp(follow.x, enabled ? (2 * targetX) / viewWidth : 0, ease);
      follow.y = lerp(follow.y, enabled ? (2 * targetY) / frameHeight : 0, ease);
    }
    const steer = smoothstep(p, 0.425, 0.48) * (1 - smoothstep(p, 0.797, 0.837));
    const dx = follow.x * steer;
    const dy = follow.y * steer;
    // Reserve room for the leading antenna and the swept wingtip when
    // flying towards an edge, without shrinking the centered profile.
    const size = Math.min(viewWidth / ((portrait.matches ? 6.92 : 7.1) + 2 * dx * dx), 1.074);
    const manual = dragWeight(p);
    const yaw =
      lerp(rightProfile, leftProfile, turn) +
      rotation.yaw * manual +
      0.46 * dx +
      0.04 * Math.sin(time * 1.7) * motionScale;
    const pitch = rotation.pitch * manual - 0.2 * dy;
    obj.scale.setScalar(size * (1 - 0.105 * Math.abs(Math.sin(pitch))));
    obj.position.set(
      (-0.055 + motionScale * drift + 0.64 * dx) * size,
      (-0.095 + 0.074 * Math.sin(time * 3.07) * motionScale + 0.39 * dy) * size,
      0,
    );
    obj.rotation.set(
      -0.087 + pitch + 0.038 * Math.sin(time * 2.3) * motionScale,
      yaw,
      -0.018 + 0.026 * Math.sin(time * 2.1) * motionScale - 0.07 * dy * Math.cos(yaw),
      'XYZ',
    );

    // The cursor and each cell centre are projected onto the same plane.
    // Only the cells within reach separate. Their weights taper at the belly.
    const ease = reduce.matches ? 1 : 1 - Math.exp(-12 * dt);
    if (enabled) {
      aimX = lerp(aimX, targetX, force < 0.01 ? 1 : ease);
      aimY = lerp(aimY, targetY, force < 0.01 ? 1 : ease);
    }
    force = lerp(force, enabled ? 1 : 0, ease);
    const scatter = force * 0.79 * smoothstep(p, 0.51, 0.56) * (1 - smoothstep(p, 0.775, 0.797));
    const form = reduce.matches ? 1 : smoothstep(p, 0.412, 0.519);
    const solid = reduce.matches ? 1 : smoothstep(p, 0.507, 0.563);
    const { cloud, uniforms } = assembly;
    obj.visible = solid > 0;
    dissolve.value = 1 - solid;
    cloud.visible = solid < 1;
    if (cloud.visible) {
      cloud.position.copy(obj.position);
      cloud.quaternion.copy(obj.quaternion);
      cloud.scale.copy(obj.scale);
      assembly.mask.visible = form > 0.93;
      uniforms.form.value = form;
      uniforms.opacity.value = 1 - solid;
      uniforms.clock.value = time;
      uniforms.pixel.value =
        renderer.getPixelRatio() * (compact ? 0.96 : Math.min(1.35, Math.max(0.82, height / 790)));
      uniforms.cursor.value.set(aimX / (viewWidth * 0.5), aimY / 3);
      uniforms.aspect.value = width / height;
      uniforms.power.value = force * 0.81;
    }
    if (solid === 0) flightTime = 0;
    else if (!paused && !reduce.matches) flightTime += dt * solid * solid;
    const eye = bee.update(flightTime, aimX, aimY, scatter, dive, yaw);

    // Dolly toward the front of the actual moving cornea. Exponential
    // distance keeps the angular zoom gradual even in the last millimetres.
    if (dive > 0) {
      const start = camera.position.z - eye.z;
      const gap = start * Math.pow((0.011 * size * unit) / start, dive);
      const follow = 1 - Math.pow(gap / start, 1.86);
      camera.position.lerp(eye, follow);
      camera.position.z = eye.z + gap;
    }
    renderer.render(scene, camera);
  }

  function draw(now) {
    frame = 0;
    if (destroyed || !visible || document.hidden) return;
    const dt = last ? Math.min(0.067, (now - last) / 1000) : 1 / 60;
    last = now;
    const active = !paused && !reduce.matches;
    if (active) time += dt;
    if (renderer) {
      const rect = track.getBoundingClientRect();
      const p = clamp(-rect.top / Math.max(rect.height - height, 1), 0, 1);
      if (p !== progress || !root.classList.contains('sh-formed')) stage(p);
      progress = p;
      if (p < 1) renderScene(p, dt);
      else force = 0;
      root.classList.add('sh-formed');
    }
    if (pointerOn) {
      const ease = reduce.matches ? 1 : 1 - Math.exp(-16 * dt);
      ringX = lerp(ringX, cursorX, ease);
      ringY = lerp(ringY, cursorY, ease);
      ring.style.transform = `translate(${ringX}px,${ringY}px)`;
      dot.style.transform = `translate(${cursorX}px,${cursorY}px)`;
    }
    const tracking = pointerOn && Math.hypot(cursorX - ringX, cursorY - ringY) > 0.1;
    if ((active && renderer && progress < 1) || tracking || (!activePointer && force > 0.004)) start();
    else last = 0;
  }

  function release() {
    if (!drag) return;
    const { id, type, stamp: releaseTime } = drag;
    drag = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    if (type === 'hive') {
      if (paused || reduce.matches) swing.angle = swing.speed = 0;
      else swing.speed *= Math.exp(-Math.max(0, performance.now() - releaseTime) / 90);
    }
    // Preserve the inspected pose, using its nearest equivalent angle on scroll.
    rotation.yaw = Math.atan2(Math.sin(rotation.yaw), Math.cos(rotation.yaw));
    root.classList.remove('sh-grabbing');
    activePointer = false;
    start();
  }

  function grab(event) {
    if (drag || !event.isPrimary || event.button !== 0 || (!canSwing(progress) && !canRotate(progress)))
      return;
    if (canSwing(progress)) {
      point.set((2 * event.clientX) / width - 1, 1 - (2 * event.clientY) / height);
      ray.setFromCamera(point, camera);
      if (!ray.intersectObjects([hive.nest, hive.rope]).length) return;
    } else {
      const weight = dragWeight(progress);
      rotation.yaw *= weight;
      rotation.pitch *= weight;
      rotation.start = Math.max(0.655, progress);
    }
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      touch: event.pointerType !== 'mouse',
      type: canSwing(progress) ? 'hive' : 'bee',
      x: event.clientX,
      y: event.clientY,
      angle: swing.angle,
      yaw: rotation.yaw,
      pitch: rotation.pitch,
      stamp: event.timeStamp,
    };
    swing.speed = force = 0;
    root.classList.add('sh-grabbing');
    aim(event);
  }

  function resetPointer() {
    release();
    activePointer = pointerOn = false;
    root.classList.remove('sh-pointer', 'sh-hover');
    document.body.classList.remove('sphere-pointer');
    start();
  }
  function aim(event) {
    if (!event.isPrimary || (event.pointerType !== 'mouse' && drag?.id !== event.pointerId)) return;
    cursorX = event.clientX;
    cursorY = event.clientY;
    const control = !!event.target.closest('a,button');
    activePointer = !control && (!drag || drag.touch) && canRotate(progress);
    if (drag && drag.id === event.pointerId) {
      const dx = (cursorX - drag.x) / (drag.touch ? Math.min(width * 0.85, height) : height),
        dy = (cursorY - drag.y) / height;
      if (drag.type === 'hive') {
        const reach = Math.min(0.64, viewWidth * (portrait.matches ? 0.086 : 0.053));
        const angle = clamp(drag.angle + dx * 2.24, -reach, reach);
        const elapsed = Math.max(0.016, (event.timeStamp - drag.stamp) * 0.001);
        swing.speed = clamp((angle - swing.angle) / elapsed, -1.4, 1.4);
        swing.angle = angle;
        drag.stamp = event.timeStamp;
      } else {
        rotation.yaw = drag.yaw + dx * 2 * Math.PI;
        rotation.pitch = clamp(drag.pitch + dy * Math.PI, -0.8, 0.8);
      }
    }
    start();
    if (event.pointerType !== 'mouse') return;
    if (!pointerOn) {
      ringX = cursorX;
      ringY = cursorY;
      pointerOn = true;
      root.classList.add('sh-pointer');
      document.body.classList.add('sphere-pointer');
    }
    root.classList.toggle('sh-hover', control);
  }
  listen(canvas, 'pointerdown', grab);
  listen(canvas, 'pointerup', release);
  listen(canvas, 'lostpointercapture', release);
  listen(root, 'pointermove', aim);
  listen(root, 'pointerleave', (e) => {
    if (!drag && e.pointerType === 'mouse') resetPointer();
  });
  listen(canvas, 'pointercancel', resetPointer);
  listen(window, 'blur', resetPointer);
  listen(window, 'resize', () => {
    if (width !== root.clientWidth) resize();
  });
  listen(window, 'scroll', start);
  listen(skip, 'click', (event) => {
    if (!renderer) return;
    event.preventDefault();
    event.stopPropagation();
    const goal = progress < 0.2 ? 0.249 : progress < 0.47 ? 0.58 : progress < 0.79 ? 0.793 : 1;
    const rect = track.getBoundingClientRect();
    const top = scrollY + rect.top + (rect.height - height) * goal;
    if (window.TBX?.lenis) window.TBX.lenis.scrollTo(top, { duration: 1.65 });
    else window.scrollTo({ top, behavior: reduce.matches ? 'instant' : 'smooth' });
  });
  listen(motion, 'click', () => {
    paused = !paused;
    force = 0;
    root.classList.toggle('sh-paused', paused);
    motion.setAttribute('aria-pressed', String(paused));
    motion.setAttribute('aria-label', paused ? 'Enable hero motion' : 'Pause hero motion');
    motion.textContent = paused ? '▶' : 'Ⅱ';
    stage(progress);
    start();
  });
  listen(reduce, 'change', start);
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      last = frame = 0;
    } else start();
  });
  const resizeObserver = new ResizeObserver(() => {
    if (width !== root.clientWidth || height !== root.clientHeight) resize();
  });
  resizeObserver.observe(root);
  const visibility = new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    if (!visible) resetPointer();
    start();
  });
  visibility.observe(root);
  resize();

  return {
    destroy() {
      destroyed = true;
      buffer.dispose();
      cancelAnimationFrame(frame);
      lifetime.abort();
      resizeObserver.disconnect();
      visibility.disconnect();
      const resources = new Set();
      scene.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.material) resources.add(o.material);
      });
      resources.forEach((resource) => resource.dispose());
      renderer?.dispose();
      resetPointer();
      track.classList.remove('sh-enabled');
      root.classList.remove(
        'sh-paused',
        'sh-formed',
        'sh-fallback',
        'sh-flight',
        'sh-close',
        'sh-iris',
        'sh-through',
      );
      for (const el of copy) el.inert = false;
      for (const prop of ['--copy-opacity', '--scene-center', '--nav-opacity'])
        root.style.removeProperty(prop);
      ring.removeAttribute('style');
      dot.removeAttribute('style');
      motion.setAttribute('aria-pressed', 'false');
      motion.setAttribute('aria-label', 'Pause hero motion');
      motion.textContent = 'Ⅱ';
      hint.textContent = 'Scroll';
      skip.removeAttribute('aria-label');
    },
  };
}
