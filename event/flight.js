import * as T from "./vendor/three.module.js";
import { models } from "./sculptures.js";

const slots = [...document.querySelectorAll("[data-sculpture]")];
const reduce = matchMedia("(prefers-reduced-motion:reduce)");
const motionOff = () =>
  reduce.matches || document.body.classList.contains("motion-paused");
const compact = matchMedia("(max-width:767px),(pointer:coarse)");
const clamp = T.MathUtils.clamp;
const webgl = document.createElement("canvas");
webgl.setAttribute("aria-hidden", "true");
let renderer;
try {
  const context = webgl.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (context)
    renderer = new T.WebGLRenderer({
      canvas: webgl,
      context,
      alpha: true,
      antialias: true,
    });
} catch {}
const storyStage = document.querySelector(".story-stage");
const moments = [...document.querySelectorAll(".story-moments article")];
let lastChapter = -1;
function readStory() {
  if (!moments.length) return 0;
  const anchor =
    innerHeight *
    (innerWidth < 520 || (innerWidth <= 760 && innerHeight > 580)
      ? 0.69
      : 0.55);
  const centres = moments.map((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2;
  });
  const section = anchor < centres[1] ? 0 : 1;
  const progress =
    section +
    clamp(
      (anchor - centres[section]) /
        Math.max(1, centres[section + 1] - centres[section]),
      0,
      1,
    );
  const chapter = Math.round(progress);
  if (chapter !== lastChapter) {
    lastChapter = chapter;
    storyStage.dataset.chapter = chapter;
    storyStage.querySelector("img").src =
      "assets/editorial/" + ["cells", "engine", "bee"][chapter] + "-model.webp";
  }
  return progress;
}
if (renderer && slots.length) start();
else {
  document.querySelector(".hero")?.classList.remove("opening");
  if (storyStage) {
    let queued = false;
    const syncPosters = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        readStory();
        queued = false;
      });
    };
    addEventListener("scroll", syncPosters, { passive: true });
    addEventListener("resize", syncPosters);
    syncPosters();
  }
  slots.forEach((slot) => {
    slot.removeAttribute("tabindex");
    slot.setAttribute(
      "aria-label",
      slot.getAttribute("aria-label").split(". Drag")[0],
    );
  });
}

function start() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 50);
  const pivot = new T.Group(),
    library = new Map(),
    visible = new Map();
  scene.add(pivot);
  camera.position.z = 11;
  let target = null,
    model = null,
    raf = 0,
    prev = 0,
    t = 0,
    stage = 0,
    rotation = 0,
    inertia = 0,
    drag = null,
    ptrX = 0,
    ptrY = 0;
  let lost = false,
    dirty = true,
    needPick = true;
  const hero = document.querySelector(".hero");
  const opening = hero?.querySelector(".sculpture");
  let assembly = motionOff() || scrollY > innerHeight * 0.38 ? 1 : 0;
  let lift = 0,
    storyGoal = 0,
    scrollDirty = !!hero;
  const measure = () => {
    if (!hero || !moments.length) return;
    scrollDirty = false;
    const height = hero.offsetHeight;
    lift = T.MathUtils.smoothstep(scrollY, 0, height * 0.83);
    assembly = Math.max(assembly, clamp(scrollY / (height * 0.42), 0, 1));
    const chapter = lastChapter;
    storyGoal = readStory();
    if (chapter !== lastChapter && target?.dataset.sculpture === "story")
      dirty = true;
  };
  // Only the two neighbouring sculptures participate in each handover.
  // Local rotations leave the parent pivot free for touch and pointer input.
  function load(name) {
    if (!library.has(name)) library.set(name, models[name]());
    return library.get(name);
  }
  function createStory() {
    const root = new T.Group();
    const scenes = ["cells", "engine", "bee"].map((name) => {
      const node = new T.Group();
      root.add(node);
      return { node, model: load(name) };
    });
    return {
      root,
      extent: 3.06,
      update(time, progress) {
        scenes.forEach(({ node, model }, i) => {
          const d = progress - i;
          const open = 1 - T.MathUtils.smootherstep(Math.abs(d), 0.14, 0.77);
          node.visible = open > 0.001;
          if (!node.visible) return;
          if (model.root.parent !== node) node.add(model.root);
          node.scale.setScalar(open);
          node.rotation.y = d * 2.49;
          node.rotation.z = -0.21 * d;
          node.position.set(0.48 * d, -0.97 * d, 1.36 * d);
          model.update(
            time,
            i === 0 ? progress * 5 : progress,
            i === 2 ? T.MathUtils.smoothstep(progress, 1.17, 1.89) : 1,
          );
        });
      },
    };
  }
  let storyModel;
  const wake = () => {
    if (!raf && !document.hidden && !lost) raf = requestAnimationFrame(frame);
  };
  const enqueue = () => {
    dirty = true;
    wake();
  };
  if (hero) {
    const changed = () => {
      scrollDirty = true;
      wake();
    };
    addEventListener("scroll", changed, { passive: true });
    addEventListener("resize", changed, { passive: true });
    new ResizeObserver(changed).observe(hero);
  }
  let lastSize = "";
  const fit = () => {
    if (!target) return;
    const w = target.clientWidth,
      h = target.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(
      devicePixelRatio,
      compact.matches ? 1.55 : 1.8,
      Math.sqrt(1060000 / (w * h)),
    );
    const sizeKey = [w, h, ratio].join("/");
    if (sizeKey !== lastSize) {
      renderer.setDrawingBufferSize(w, h, ratio);
      lastSize = sizeKey;
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    pivot.scale.setScalar(
      (11 * Math.tan((16 * Math.PI) / 180) * Math.min(1, w / h)) / model.extent,
    );
    enqueue();
  };
  const resize = new ResizeObserver(fit);
  function activate(next) {
    if (next === target) return;
    if (target) {
      resize.unobserve(target);
      target.classList.remove("rendered");
      webgl.remove();
      pivot.clear();
    }
    target = next;
    drag = null;
    prev = 0;
    rotation = ptrX = ptrY = inertia = 0;
    pivot.rotation.set(0, 0, 0);
    if (!target) return;
    const name = target.dataset.sculpture;
    model = name === "story" ? (storyModel ??= createStory()) : load(name);
    if (name === "story") stage = storyGoal;
    pivot.add(model.root);
    target.append(webgl);
    resize.observe(target);
    fit();
  }
  function frame(now) {
    raf = 0;
    if (document.hidden || lost) return;
    if (scrollDirty) measure();
    if (needPick) {
      needPick = false;
      const best = [...visible].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (!drag) activate(best);
    }
    if (!target) return;
    const still = motionOff();
    if (!dirty && still) return;
    const elapsed = (now - (prev || now)) / 1000;
    const dt = Math.min(0.07, elapsed);
    prev = now;
    const ease = still ? 1 : 1 - Math.exp(-5 * dt);
    if (!still) {
      t += dt;
      if (!drag) {
        rotation += inertia * dt;
        inertia *= Math.exp(-4 * dt);
      }
    }
    const kind = target.dataset.sculpture;
    const y = rotation + (still ? 0 : ptrX * 0.37),
      x = still ? 0 : ptrY * 0.23;
    pivot.rotation.y += (y - pivot.rotation.y) * (drag ? 1 : ease);
    pivot.rotation.x += (x - pivot.rotation.x) * ease;

    if (kind === "story") {
      stage = still
        ? Math.round(storyGoal)
        : T.MathUtils.lerp(stage, storyGoal, 1 - Math.exp(-10 * dt));
      model.update(t, stage);
    } else if (target === opening) {
      assembly =
        still || drag
          ? 1
          : Math.min(1, assembly + Math.min(0.14, elapsed) / 4.65);
      model.update(t, 0, assembly, still ? 0 : lift);
      if (assembly >= 1 && !target.classList.contains("formed"))
        target.classList.add("formed");
    } else {
      model.update(t, 0);
    }
    renderer.render(scene, camera);
    if (!target.classList.contains("rendered"))
      target.classList.add("rendered");
    dirty = false;
    if (!still) wake();
  }
  const view = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting && e.intersectionRatio > 0.01)
          visible.set(e.target, e.intersectionRatio);
        else visible.delete(e.target);
      }
      needPick = true;
      wake();
    },
    { threshold: [0, 0.01, 0.12, 0.3, 0.5, 0.7, 0.9, 1] },
  );
  slots.forEach((slot) => {
    view.observe(slot);
    slot.addEventListener("pointerenter", () => {
      if (!drag && target !== slot && visible.has(slot)) {
        activate(slot);
        enqueue();
      }
    });
    slot.addEventListener("focus", () => {
      if (target !== slot) {
        activate(slot);
        enqueue();
      }
    });
    slot.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
      e.preventDefault();
      if (slot === opening) assembly = 1;
      activate(slot);
      inertia = 0;
      rotation =
        e.key === "Home"
          ? 0
          : rotation + (e.key === "ArrowRight" ? 1 : -1) * 0.35;
      enqueue();
    });
  });
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!target || drag || motionOff() || e.pointerType !== "mouse") return;
      ptrX = (e.clientX / innerWidth) * 2 - 1;
      ptrY = (e.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  webgl.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
    inertia = 0;
    webgl.setPointerCapture(e.pointerId);
  };
  webgl.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = ((e.clientX - drag.x) * 4.2) / webgl.clientWidth;
    rotation += d;
    inertia = clamp((d * 1000) / Math.max(12, e.timeStamp - drag.t), -4, 4);
    drag.x = e.clientX;
    drag.t = e.timeStamp;
    enqueue();
  };
  webgl.onlostpointercapture = (e) => {
    if (!drag) return;
    if (e.timeStamp - drag.t > 90 || motionOff()) inertia = 0;
    drag = null;
    needPick = true;
    enqueue();
  };
  const sync = () => {
    inertia = 0;
    prev = 0;
    enqueue();
  };
  new MutationObserver(sync).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  reduce.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  webgl.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
    target?.classList.remove("rendered");
  });
  webgl.addEventListener("webglcontextrestored", () => {
    lost = false;
    sync();
  });
}
