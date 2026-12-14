const film = document.querySelector("#film"),
  play = film.querySelector(".film-pause");
const scenes = [
  [
    "discovery",
    "What can AI see?",
    "Look at patterns and find out how predictions go wrong.",
  ],
  [
    "teamwork",
    "Find your hive.",
    "Meet the people you’ll learn with over two days.",
  ],
  [
    "creative",
    "Change a word.",
    "School students experiment with prompts, games and creative challenges.",
  ],
  [
    "agents",
    "Build a helper.",
    "College students give an agent a goal, tools and rules.",
  ],
  [
    "testing",
    "Put it to the test.",
    "Try unexpected inputs and see what needs fixing.",
  ],
  [
    "showcase",
    "Share a discovery.",
    "Bring your idea to the group or take the stage.",
  ],
];
let scene = 0,
  timer;
function change(index, auto = false) {
  clearTimeout(timer);
  scene = (index + scenes.length) % scenes.length;
  const [image, title, copy] = scenes[scene],
    img = film.querySelector("img");
  img.src = "assets/editorial/" + image + ".webp";
  img.alt = gallery.querySelector(`img[src$="/${image}.webp"]`)?.alt || title;
  film.querySelector("small").textContent =
    "0" + (scene + 1) + " / 06   ·   AI concept preview";
  film.querySelector("h2").textContent = title;
  film.querySelector("p").textContent = copy;
  play.textContent = auto ? "Pause" : scene === 5 ? "Replay" : "Play";
  if (auto)
    timer = setTimeout(
      () => (scene === 5 ? change(5) : change(scene + 1, true)),
      4500,
    );
}
document.querySelector(".film-play").onclick = () => {
  change(0, !document.body.classList.contains("motion-paused"));
  film.showModal();
};
film.querySelector(".film-close").onclick = () => film.close();
film.querySelector("a").onclick = () => film.close();
film.onclose = () => clearTimeout(timer);
film.querySelector(".film-next").onclick = () => change(scene + 1);
film.querySelector(".film-back").onclick = () => change(scene - 1);
play.onclick = () =>
  change(
    play.textContent === "Replay" ? 0 : scene,
    play.textContent !== "Pause",
  );
film.onkeydown = (e) => {
  if (e.key === "ArrowLeft") change(scene - 1);
  if (e.key === "ArrowRight") change(scene + 1);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && film.open) change(scene);
});
matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (event) => {
    if (event.matches && film.open) change(scene);
  },
);
const gallery = document.querySelector("#gallery"),
  strip = gallery.querySelector(".gallery-grid");
const shots = [...strip.querySelectorAll("figure")],
  turn = gallery.querySelector(".gallery-turn");
let current = 0,
  gesture;
function rotateTo(index) {
  const count = shots.length;
  current = (index + count) % count;
  shots.forEach((shot, i) => {
    let d = (i - current + count) % count;
    if (d > count / 2) d -= count;
    const dist = Math.abs(d);
    shot.style.setProperty("--d", Math.max(-2, Math.min(2, d)));
    shot.style.setProperty("--z", count - dist);
    shot.style.setProperty("--s", 1 - dist * 0.18);
    shot.style.setProperty("--o", [1, 0.6, 0.1, 0][dist] || 0);
    shot.setAttribute("aria-hidden", String(dist > 0));
  });
  turn.querySelector("span").textContent = "0" + (current + 1) + " / 0" + count;
}
rotateTo(0);
gallery.classList.add("interactive");
turn.querySelector("button:first-child").onclick = () => rotateTo(current - 1);
turn.querySelector("button:last-child").onclick = () => rotateTo(current + 1);
// Track the finger directly. Only the final snap uses easing.
let gestureFrame = 0;
function followGesture() {
  gestureFrame = 0;
  if (!gesture) return;
  for (const { shot, distance, scale } of gesture.cards) {
    const d = distance + gesture.offset;
    shot.style.transform =
      "translate3d(" +
      d * 76 +
      "%,0,0) rotateY(" +
      -34 * d +
      "deg) scale(" +
      (scale + 0.1 * (Math.abs(distance) - Math.abs(d))) +
      ")";
  }
}
function releaseGesture() {
  cancelAnimationFrame(gestureFrame);
  gestureFrame = 0;
  strip.classList.remove("tracking");
  for (const shot of shots) shot.style.removeProperty("transform");
  gesture = null;
}
strip.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;

  const step = shots[current].offsetWidth * 0.76;
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    t: e.timeStamp,
    offset: 0,
    step,
    i: shots.indexOf(e.target.closest("figure")),
    cards: shots.map((shot) => ({
      shot,
      distance: Number(shot.style.getPropertyValue("--d")),
      scale: Number(shot.style.getPropertyValue("--s")),
    })),
  };
  strip.setPointerCapture(e.pointerId);
};
strip.onpointermove = (e) => {
  if (!gesture || e.pointerId !== gesture.id) return;
  const dx = e.clientX - gesture.x;
  if (
    !gesture.horizontal &&
    Math.abs(dx) <= Math.max(6, Math.abs(e.clientY - gesture.y))
  )
    return;
  gesture.horizontal = true;
  strip.classList.add("tracking");
  gesture.offset = Math.max(-1, Math.min(1, dx / gesture.step));
  if (!gestureFrame) gestureFrame = requestAnimationFrame(followGesture);
};
strip.onlostpointercapture = strip.onpointercancel = releaseGesture;
strip.onpointerup = (e) => {
  if (!gesture || e.pointerId !== gesture.id) return;
  const { x, y, i, step, t, horizontal } = gesture;
  const dx = e.clientX - x;
  const speed = Math.abs(dx) / Math.max(10, e.timeStamp - t);
  releaseGesture();
  if (
    horizontal &&
    (Math.abs(dx) > step * 0.23 || (speed > 0.38 && Math.abs(dx) > 14))
  )
    rotateTo(current - Math.sign(dx));
  else if (!horizontal && Math.hypot(dx, e.clientY - y) < 7 && i !== -1)
    rotateTo(i === current ? current + 1 : i);
};
gallery.onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight")
    rotateTo(current + (e.key === "ArrowLeft" ? -1 : 1));
};
