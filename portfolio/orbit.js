// A sweep across the sculpture makes one turn. A held pointer can keep
// turning across multiple drags, with no jump back on release.
export function beeOrbit(stage, on) {
  const tau = Math.PI * 2;
  const sweep = (x) => Math.min(1, Math.max(-1, x / 0.73)) * Math.PI;
  let enabled = false,
    grab = null,
    bias = 0,
    target = 0,
    angle = 0,
    pitch = 0,
    tilt = 0;
  function release() {
    if (grab && stage.hasPointerCapture(grab.id)) stage.releasePointerCapture(grab.id);
    grab = null;
  }
  on(stage, 'pointerdown', (event) => {
    if (!enabled || !event.isPrimary || event.button !== 0 || event.target.closest('button,a')) return;
    grab = { x: event.clientX, angle: target, id: event.pointerId };
    stage.setPointerCapture(event.pointerId);
  });
  on(stage, 'pointerup', release);
  on(stage, 'pointercancel', release);
  on(stage, 'lostpointercapture', () => {
    grab = null;
  });
  on(stage, 'pointerleave', (event) => {
    if (grab || event.pointerType === 'touch') return;
    target = bias = tau * Math.round(angle / tau);
    tilt = 0;
  });
  function aim(event, x, y) {
    if (event.pointerType === 'touch' && !grab) return;
    if (!enabled || (!grab && (event.target.closest('.ps-profiles') || y > 0.68))) return;
    if (grab) {
      target = grab.angle + ((event.clientX - grab.x) * tau) / (stage.clientWidth * 0.58);
      bias = target - sweep(x);
    } else target = bias + sweep(x);
    tilt = Math.max(-0.29, Math.min(0.29, (y + 0.19) * 0.38));
  }
  function tick(dt, live) {
    if (!live && enabled) {
      release();
      // Reset the next close-up after the last particles have disappeared.
      target = bias = tilt = angle = pitch = 0;
    }
    enabled = live;
    const k = 1 - Math.exp(-dt * (grab ? 18 : 10));
    angle += (target - angle) * k;
    pitch += (tilt - pitch) * k;
    return { angle, pitch };
  }
  return { aim, tick, release };
}
