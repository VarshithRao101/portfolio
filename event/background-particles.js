// Constant-speed particles with gently randomized headings, behind workshop content.
const canvas = document.createElement('canvas');
canvas.className = 'workshop-particles';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let width = 0, height = 0, particles = [], frame = 0, last = 0;
let boundsDirty = true, protectedBounds = [];
function updateBounds() {
  protectedBounds = [...document.querySelectorAll('header .nav,.hero-strip,.track,.day,.fees article,.faq details,form,footer,.marble-box,.detail-grid article,.contact-panel,.page-directory a,.workshop-picture')]
    .map(el => el.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < height);
  boundsDirty = false;
}
const paused = () => reduced.matches || document.body.classList.contains('motion-paused');
function resize() {
  width = innerWidth; height = innerHeight;
  const ratio = Math.min(devicePixelRatio, 1.5);
  canvas.width = width * ratio; canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const mobile = matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  particles = Array.from({ length: Math.min(mobile ? 110 : 260, Math.max(65, Math.round(width * height / (mobile ? 6500 : 5000)))) }, () => ({
    x: Math.random() * width, y: Math.random() * height, angle: Math.random() * Math.PI * 2,
    turn: 0, nextTurn: Math.random() * 3, radius: .55 + Math.random() * .8,
    star: Math.random() < .2, alpha: .22 + Math.random() * .26
  }));
  boundsDirty = true; schedule();
}
function draw(now) {
  frame = 0;
  const dt = Math.min((now - (last || now)) / 1000, .04); last = now;
  ctx.clearRect(0, 0, width, height);
  if (boundsDirty) updateBounds();
  for (const p of particles) {
    if (!paused()) {
      p.nextTurn -= dt;
      if (p.nextTurn <= 0) { p.turn = (Math.random() - .5) * .8; p.nextTurn = 2 + Math.random() * 3; }
      p.angle += p.turn * dt;
      // Every particle travels at 25 CSS pixels/second, regardless of frame rate.
      p.x = (p.x + Math.cos(p.angle) * 25 * dt + width + 16) % (width + 16);
      p.y = (p.y + Math.sin(p.angle) * 25 * dt + height + 16) % (height + 16);
    }
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.star ? '#ede9cf' : '#e3c359';
    ctx.shadowColor = '#e8cf75'; ctx.shadowBlur = p.star ? 3 : 0;
    ctx.beginPath(); ctx.arc(p.x - 8, p.y - 8, p.radius, 0, Math.PI * 2); ctx.fill();
    if (p.star) {
      const x = p.x - 8, y = p.y - 8, arm = p.radius * 3;
      ctx.beginPath(); ctx.moveTo(x, y - arm); ctx.lineTo(x + .5, y - .5);
      ctx.lineTo(x + arm, y); ctx.lineTo(x + .5, y + .5); ctx.lineTo(x, y + arm);
      ctx.lineTo(x - .5, y + .5); ctx.lineTo(x - arm, y); ctx.lineTo(x - .5, y - .5);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  // Reserve a quiet gutter around UI surfaces so dots never cross their borders.
  for (const r of protectedBounds) ctx.clearRect(r.left - 8, r.top - 8, r.width + 16, r.height + 16);
  if (!paused() && !document.hidden) frame = requestAnimationFrame(draw);
}
function schedule() { cancelAnimationFrame(frame); last = 0; if (!document.hidden) draw(performance.now()); }
let wasPaused = paused();
new MutationObserver(() => { const next = paused(); if (next !== wasPaused) { wasPaused = next; schedule(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
reduced.addEventListener('change', schedule);
document.addEventListener('visibilitychange', schedule);
addEventListener('resize', resize);
addEventListener('scroll', () => { boundsDirty = true; if (!frame) schedule(); }, { passive: true });
new ResizeObserver(() => { boundsDirty = true; if (!frame) schedule(); }).observe(document.body);
resize();
