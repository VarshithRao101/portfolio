// Scoped adaptation of the user's three-circle Pug/SCSS/GSAP text-mask demo.
// Uses the existing native cursor/trail and requires no additional library.
const root = document.querySelector('.cursor-type');
if (root) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const circles = [...root.querySelectorAll('.cursor-type-shape')];
  let target = { x: 0, y: 0 }, positions = circles.map(() => ({ x: 0, y: 0 }));
  let width = 0, height = 0, frame = 0, last = 0, visible = true;
  const paused = () => reduced.matches || !fine.matches || document.body.classList.contains('motion-paused');
  function paint() {
    circles.forEach((el, i) => {
      el.style.left = '0'; el.style.top = '0';
      el.style.transform = `translate3d(${positions[i].x}px,${positions[i].y}px,0) translate(-50%,-50%)`;
    });
  }
  function reset() {
    cancelAnimationFrame(frame); frame = 0; last = 0;
    target = { x: width / 2, y: height / 2 };
    positions = circles.map(() => ({ ...target })); paint();
  }
  function draw(now) {
    frame = 0;
    if (paused() || !visible || document.hidden) return;
    const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
    let distance = 0;
    positions.forEach((p, i) => {
      const ease = 1 - Math.exp(-dt * [3.8, 5.8, 8][i]);
      p.x += (target.x - p.x) * ease; p.y += (target.y - p.y) * ease;
      distance += Math.abs(target.x - p.x) + Math.abs(target.y - p.y);
    });
    paint(); if (distance > .2) frame = requestAnimationFrame(draw);
  }
  function wake() { if (!frame && !paused() && visible && !document.hidden) { last = 0; frame = requestAnimationFrame(draw); } }
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || paused()) return;
    const bounds = root.getBoundingClientRect();
    target = { x: e.clientX - bounds.left, y: e.clientY - bounds.top }; wake();
  }, { passive: true });
  root.addEventListener('pointerleave', () => { target = { x: width / 2, y: height / 2 }; wake(); });
  new ResizeObserver(() => { width = root.clientWidth; height = root.clientHeight; reset(); }).observe(root);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (!visible) reset(); }).observe(root);
  new MutationObserver(() => { if (paused()) reset(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  reduced.addEventListener('change', reset); fine.addEventListener('change', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
}
