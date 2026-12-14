// Constant-speed particles with gently randomized headings, behind workshop content.
const canvas = document.createElement("canvas");
canvas.className = "workshop-particles";
canvas.setAttribute("aria-hidden", "true");
document.body.prepend(canvas);
const ctx = canvas.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let width = 0,
  height = 0,
  particles = [],
  frame = 0,
  last = 0;

let boundsDirty = true,
  protectedBounds = [];
const protectedItems = document.querySelectorAll(
  "header .nav,.hero-strip,.track,.day,.fees article,.faq details,form,footer,.detail-grid article,.contact-panel,.page-directory a,.workshop-picture,.story-shot",
);
// Avoid walking the entire page for every scroll frame. Only nearby panels
// can intersect the particle canvas, including a margin for fast scrolling.
const nearby = new Set();
const windowObserver = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) nearby.add(e.target);
      else nearby.delete(e.target);
    }
    boundsDirty = true;
    if (!frame) schedule();
  },
  { rootMargin: "120px 0px" },
);
for (const el of protectedItems) windowObserver.observe(el);
function updateBounds() {
  protectedBounds = [];
  for (const el of nearby) {
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < height) protectedBounds.push(r);
  }
  boundsDirty = false;
}
// Paint the soft halo and four-point star once. Blitting a small sprite
// avoids a shadow blur and two separate paths per star on every frame.
function sprite(star) {
  const image = document.createElement("canvas");
  image.width = image.height = 32;
  const g = image.getContext("2d");
  g.fillStyle = star ? "#fff2c9" : "#e3c359";
  g.beginPath();
  g.arc(16, 16, 4, 0, 2 * Math.PI);
  if (star) {
    g.shadowColor = "#ffce78";
    g.shadowBlur = 5;
    g.moveTo(16, 3);
    for (const [x, y] of [
      [18, 14],
      [29, 16],
      [18, 18],
      [16, 29],
      [14, 18],
      [3, 16],
      [14, 14],
    ])
      g.lineTo(x, y);
    g.closePath();
  }
  g.fill();
  return image;
}
const starArt = sprite(true),
  dotArt = sprite(false);
const paused = () =>
  reduced.matches || document.body.classList.contains("motion-paused");
function resize() {
  const mobile = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  // Mobile browser chrome changes visual height during a scroll. Keep the
  // existing stars and canvas when the viewport width stays the same.
  if (mobile && width === innerWidth && Math.abs(height - innerHeight) < 150) {
    boundsDirty = true;
    if (!frame) schedule();
    return;
  }
  width = innerWidth;
  height = innerHeight;
  const ratio = Math.min(devicePixelRatio, 1.5);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  particles = Array.from(
    {
      length: Math.min(
        mobile ? 110 : 260,
        Math.max(65, Math.round((width * height) / (mobile ? 6500 : 5000))),
      ),
    },
    () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      angle: Math.random() * Math.PI * 2,
      turn: 0,
      nextTurn: Math.random() * 3,
      radius: 0.55 + Math.random() * 0.8,
      star: Math.random() < 0.2,
      alpha: 0.22 + Math.random() * 0.26,
    }),
  );
  boundsDirty = true;
  schedule();
}
function draw(now) {
  frame = 0;
  if (last && now - last < 30 && !boundsDirty && !paused()) {
    frame = requestAnimationFrame(draw);
    return;
  }
  const dt = Math.min((now - (last || now)) / 1000, 0.04);
  last = now;
  ctx.clearRect(0, 0, width, height);
  if (boundsDirty) updateBounds();
  const moving = !paused();
  for (const p of particles) {
    if (moving) {
      p.nextTurn -= dt;
      if (p.nextTurn <= 0) {
        p.turn = (Math.random() - 0.5) * 0.8;
        p.nextTurn = 2 + Math.random() * 3;
      }
      p.angle += p.turn * dt;
      // Every particle travels at 25 CSS pixels/second, regardless of frame rate.
      p.x = (p.x + Math.cos(p.angle) * 25 * dt + width + 16) % (width + 16);
      p.y = (p.y + Math.sin(p.angle) * 25 * dt + height + 16) % (height + 16);
    }
    ctx.globalAlpha = p.alpha;
    const r = p.radius * 4;
    ctx.drawImage(
      p.star ? starArt : dotArt,
      p.x - 8 - r,
      p.y - 8 - r,
      r * 2,
      r * 2,
    );
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  // Reserve a quiet gutter around UI surfaces so dots never cross their borders.
  for (const r of protectedBounds)
    ctx.clearRect(r.left - 8, r.top - 8, r.width + 16, r.height + 16);
  if (!paused() && !document.hidden) frame = requestAnimationFrame(draw);
}
function schedule() {
  cancelAnimationFrame(frame);
  last = 0;
  if (!document.hidden) draw(performance.now());
}
let wasPaused = paused();
new MutationObserver(() => {
  const next = paused();
  if (next !== wasPaused) {
    wasPaused = next;
    schedule();
  }
}).observe(document.body, { attributes: true, attributeFilter: ["class"] });
reduced.addEventListener("change", schedule);
document.addEventListener("visibilitychange", schedule);
addEventListener("resize", resize);
addEventListener(
  "scroll",
  () => {
    boundsDirty = true;
    if (!frame) schedule();
  },
  { passive: true },
);
new ResizeObserver(() => {
  boundsDirty = true;
  if (!frame) schedule();
}).observe(document.body);
resize();
