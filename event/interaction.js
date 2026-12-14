// Workshop-only progressive motion. Native scrolling and pointer remain available.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const stopped = () =>
  reduced.matches || document.body.classList.contains("motion-paused");
const trail = document.createElement("canvas");
trail.className = "workshop-trail";
trail.setAttribute("aria-hidden", "true");
document.body.append(trail);
const field = document.createElement("div");
field.className = "workshop-pointer-field";
field.setAttribute("aria-hidden", "true");
field.innerHTML = "<i></i><i></i><i></i>";
document.body.append(field);
const discs = [...field.children];
const discPositions = discs.map(() => ({ x: -100, y: -100 }));
const context = trail.getContext("2d");
let points = [],
  frame = 0,
  last = 0,
  dirty = true,
  active = false;
let pointer = { x: -100, y: -100 },
  ring = { x: -100, y: -100 };
let overLink = false,
  clearArea = null;
const stage = document.querySelector(".flight-stage");

function fit() {
  const ratio = fine.matches ? Math.min(devicePixelRatio, 1.5) : 0;
  trail.width = innerWidth * ratio;
  trail.height = innerHeight * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  dirty = true;
  request();
}
function request() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
}
function draw(now) {
  frame = 0;
  const dt = Math.min((now - (last || now)) / 1000, 0.05);
  last = now;
  if (clearArea) {
    context.clearRect(...clearArea);
    clearArea = null;
  }
  if (dirty) {
    if (stage)
      stage.style.setProperty(
        "--scroll-shift",
        stopped() ? "0px" : Math.max(-36, -scrollY * 0.06) + "px",
      );
    const progress = document.querySelector(".detail-reading-progress");
    if (progress)
      progress.style.scale = `${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)} 1`;
    dirty = false;
  }
  if (stopped() || !fine.matches) {
    points = [];
    field.classList.remove("is-visible");
    return;
  }
  field.classList.toggle("is-visible", active);
  let discDistance = 0;
  discPositions.forEach((p, i) => {
    const ease = 1 - Math.exp(-dt * [3.8, 5.8, 8][i]);
    p.x += (pointer.x - p.x) * ease;
    p.y += (pointer.y - p.y) * ease;
    discDistance += Math.abs(pointer.x - p.x) + Math.abs(pointer.y - p.y);
    discs[i].style.transform =
      `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-50%)`;
  });
  points = points.filter((p) => now - p.time < 430);
  let left = innerWidth,
    top = innerHeight,
    right = 0,
    bottom = 0;
  for (const p of points) {
    left = Math.min(left, p.x - 4);
    top = Math.min(top, p.y - 4);
    right = Math.max(right, p.x + 4);
    bottom = Math.max(bottom, p.y + 4);
    const life = 1 - (now - p.time) / 430;
    context.beginPath();
    context.arc(p.x, p.y, 0.5 + life * 1.7, 0, Math.PI * 2);
    context.fillStyle = `rgba(255,214,89,${life * 0.38})`;
    context.fill();
  }
  ring.x += (pointer.x - ring.x) * (1 - Math.exp(-dt * 13));
  ring.y += (pointer.y - ring.y) * (1 - Math.exp(-dt * 13));
  if (active) {
    left = Math.min(left, ring.x - 23);
    top = Math.min(top, ring.y - 23);
    right = Math.max(right, ring.x + 23);
    bottom = Math.max(bottom, ring.y + 23);
    context.beginPath();
    context.arc(ring.x, ring.y, overLink ? 20 : 12, 0, Math.PI * 2);
    context.strokeStyle = "#ffdc7070";
    context.lineWidth = 1;
    context.stroke();
  }
  if (right > left) clearArea = [left, top, right - left, bottom - top];
  if (
    points.length ||
    (active &&
      (Math.hypot(pointer.x - ring.x, pointer.y - ring.y) > 0.15 ||
        discDistance > 0.2))
  )
    request();
}
addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "mouse" || stopped() || !fine.matches) return;
    if (!active) {
      ring = { x: e.clientX, y: e.clientY };
      discPositions.forEach((p) => {
        p.x = e.clientX;
        p.y = e.clientY;
      });
    }
    active = true;
    pointer = { x: e.clientX, y: e.clientY };
    points.push({ ...pointer, time: performance.now() });
    points = points.slice(-28);
    overLink = !!e.target.closest("a,button,summary,input,select");
    request();
  },
  { passive: true },
);
function leave() {
  active = false;
  request();
}
document.documentElement.addEventListener("pointerleave", leave);
addEventListener("blur", leave);
addEventListener(
  "scroll",
  () => {
    dirty = true;
    request();
  },
  { passive: true },
);
addEventListener("resize", fit);
fine.addEventListener("change", fit);
if (document.body.classList.contains("detail-page")) {
  const progress = document.createElement("div");
  progress.className = "detail-reading-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.append(progress);
}
document
  .querySelectorAll(
    ".button,.track-link,.page-directory a,.detail-grid article",
  )
  .forEach((el) => {
    el.classList.add("interactive-surface");
    el.addEventListener("pointermove", (e) => {
      if (stopped() || e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--hover-x", `${e.clientX - r.left}px`);
      el.style.setProperty("--hover-y", `${e.clientY - r.top}px`);
    });
  });
function sync() {
  if (stopped()) {
    points = [];
    active = false;
  }
  dirty = true;
  request();
}
new MutationObserver(sync).observe(document.body, {
  attributes: true,
  attributeFilter: ["class"],
});
reduced.addEventListener("change", sync);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    points = [];
    active = false;
  } else {
    last = 0;
    request();
  }
});
fit();
