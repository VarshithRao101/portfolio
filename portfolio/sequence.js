import { setupClosing } from './closing.js?v=signature-2';
import { buildChapters } from './chapters.js?v=mobile-1';
import { beeOrbit } from './orbit.js?v=mobile-1';
import { compact, journeyEnabled } from '../hero/render-profile.js';

const quiet = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x) => Math.min(1, Math.max(0, x));
function ease(value, start, end) {
  const u = clamp((value - start) / (end - start));
  return u * u * (3 - 2 * u);
}
let cleanup,
  generation = 0;
async function selectMode() {
  const request = ++generation;
  cleanup?.();
  cleanup = null;
  if (!journeyEnabled.matches) return;
  const intro = document.getElementById('divisions');
  const track = document.createElement('section');
  track.className = 'ps-track';
  track.setAttribute('aria-label', 'TRNT BEE portfolio');
  track.innerHTML = `
    <div class="ps-stage">
      <div class="ps-space"></div>
      <div class="ps-grid"></div>
      <canvas class="ps-sky" aria-hidden="true"></canvas>
      <div class="ps-label" aria-hidden="true"><span></span><i></i></div>
      <div class="ps-pages"></div>
      <div class="ps-letter-zone" aria-hidden="true"></div>
      <div class="ps-bottom">
        <nav aria-label="Portfolio chapters" class="ps-index"></nav>
        <button class="ps-scroll" aria-label="Continue to next scene"><span>Scroll</span> ↓</button>
        <div class="ps-controls">
          <button class="ps-extra" aria-haspopup="dialog"></button>
          <button class="ps-arrow" aria-label="Previous scene">←</button>
          <button class="ps-arrow" aria-label="Next scene">→</button>
        </div>
      </div>
    </div>`;
  const $ = (selector) => track.querySelector(selector);
  const stage = $('.ps-stage'),
    pages = $('.ps-pages');
  const undo = [];
  const life = new AbortController();
  const on = (target, type, fn) =>
    target.addEventListener(type, fn, {
      signal: life.signal,
      passive: type === 'scroll' || type === 'wheel',
    });
  let scene,
    frame = 0,
    observer,
    resizeObserver;
  const restore = () => {
    life.abort();
    observer?.disconnect();
    resizeObserver?.disconnect();
    cancelAnimationFrame(frame);
    scene?.dispose();
    for (const fn of undo.reverse()) fn();
    track.remove();
    intro.classList.remove('ps-intro-active');
    window.TBX?.lenis?.resize?.();
    window.ScrollTrigger?.refresh();
  };

  try {
    const { createStage } = await import('./space-stage.js?v=frames-1');
    if (request !== generation) return;
    // Leave the original inline site in place if accelerated graphics or
    // project data are unavailable. Keep the prelude and footer in normal flow.
    scene = createStage($('.ps-sky'), { stage, on, start });
    const chapters = buildChapters(track, pages, undo);
    const { steps, highlights, ip, gallery, total, links } = chapters;
    const closing = setupClosing(chapters, on, start);
    const orbit = beeOrbit(stage, on);
    undo.push(orbit.release);
    undo.push(() => document.body.classList.remove('ps-outside'));
    intro.after(track);
    intro.classList.add('ps-intro-active');
    const keys = highlights.map((chapter) => {
      const key = document.createElement('button');
      key.type = 'button';
      key.textContent = chapter.code;
      key.title = chapter.label;
      key.setAttribute('aria-label', chapter.label);
      on(key, 'click', () => go(chapter.start));
      $('.ps-index').append(key);
      return key;
    });
    const space = $('.ps-space'),
      grid = $('.ps-grid'),
      label = $('.ps-label'),
      extra = $('.ps-extra');
    const next = $('[aria-label="Next scene"]'),
      prev = $('[aria-label="Previous scene"]');
    const stops = steps.flatMap((s) => (s.cover ? [s.stop, s.start + s.length * 0.75] : [s.stop]));
    let finaleStarted = null;
    let lastWheel = -Infinity;
    const controls = $('.ps-bottom');
    let power = 0,
      lastMove = -Infinity,
      prepared = false;
    const navLinks = [...document.querySelectorAll('.sh-nav a[href^="#"]')];
    function highlight(chapter) {
      for (const link of navLinks) link.classList.toggle('is-active', link.hash === '#' + chapter?.id);
    }
    undo.push(() => highlight(null));
    let current,
      active = false,
      nowAt = 0,
      screenH,
      screenW;
    let time = 0,
      lastFrame = 0,
      x = 0,
      y = 0,
      mouseX = 0,
      mouseY = 0;
    // A second click during a smooth scroll should advance from the requested
    // stop, even if the camera is still approaching it.
    let destination = null;
    let deadline = 0;
    function stepFrom() {
      return destination !== null && performance.now() < deadline ? destination : nowAt;
    }
    on(window, 'wheel', (event) => {
      destination = null;
      // Once the visitor has paused at the profiles, a new scroll gesture
      // should take them straight to the last scene even on a trackpad.
      if (
        active &&
        current?.kind === 'flight' &&
        !links.inert &&
        !event.ctrlKey &&
        event.deltaY > 0 &&
        performance.now() - lastWheel > 220 &&
        nowAt - current.start > 0.68 * current.length
      )
        go(total);
      lastWheel = performance.now();
    });
    on(window, 'pointerdown', (event) => {
      if (!event.target.closest('.ps-bottom')) destination = null;
    });
    function go(to) {
      destination = to;
      deadline = performance.now() + 1400;
      const rect = track.getBoundingClientRect();
      const position = rect.top + scrollY + Math.min(to, total) * ((rect.height - screenH) / total);
      const top = Math.round(position);
      const lenis = window.TBX?.lenis;
      if (lenis) lenis.scrollTo(top, { duration: 1.12, immediate: quiet.matches });
      else window.scrollTo({ top, behavior: quiet.matches ? 'instant' : 'smooth' });
    }
    function forward() {
      const point = stepFrom();
      go(stops.find((v) => v > point + 0.048) ?? total + 1);
    }
    function back() {
      const point = stepFrom();
      go(stops.findLast((v) => v < point - (current?.kind === 'signature' ? 0.01 : 0.048)) ?? -0.84);
    }
    on(next, 'click', forward);
    on(prev, 'click', back);
    on($('.ps-scroll'), 'click', forward);
    on(extra, 'click', () => {
      const dialog = current.chapter === highlights[0] ? ip : gallery;
      dialog.showModal();
      dialog.scrollTop = 0;
    });
    on(window, 'keydown', (event) => {
      if (
        !active ||
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        document.querySelector('dialog[open]') ||
        event.target.closest('input,textarea,select,.vf-stage,[contenteditable]')
      )
        return;
      if (Math.abs(stage.getBoundingClientRect().top) > 1) return;
      if (current?.kind === 'flight' && !links.inert && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        closing.choose(event.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        forward();
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        back();
      }
    });
    function activate(step) {
      if (current === step) return;
      if (current) {
        current.title?.view.classList.remove('ps-lifting');
        current.view.classList.remove('ps-visible');
        current.view.inert = true;
        current.view.querySelector('video')?.pause();
      }
      current = step;
      const { view, chapter } = step;
      view.inert = false;
      view.classList.add('ps-visible');
      if (!quiet.matches)
        view
          .querySelector('video')
          ?.play()
          .catch(() => {});
      for (const [i, key] of keys.entries()) {
        if (highlights[i] === chapter) key.setAttribute('aria-current', 'step');
        else key.removeAttribute('aria-current');
      }
      highlight(chapter);
      label.firstChild.textContent = chapter.code + '   /   ' + chapter.label;
      extra.hidden = true;
      const outside = step.kind === 'flight' || step.kind === 'signature';
      document.body.classList.toggle('ps-outside', outside);
      controls.inert = outside;
      controls.style.visibility = outside ? 'hidden' : '';
      stage.dataset.kind = step.kind;
      // The character canvas is display:none until its own scene on phones.
      // Give the model and shaders the earlier Work exhibits to load.
      if (chapter.id === 'solutions') $('#vf-stage')?.dispatchEvent(new Event('vf-prepare'));
      if (!prepared && chapter.code >= (compact ? '03' : '04')) {
        prepared = true;
        const prepare = () => {
          if (life.signal.aborted || scene.ready()) return;
          schedule();
        };
        function schedule() {
          if (window.requestIdleCallback) window.requestIdleCallback(prepare, { timeout: 1000 });
          else setTimeout(prepare, 60);
        }
        schedule();
      }
      extra.textContent = step.kind === 'research' ? 'Patents and papers ↗' : 'Project gallery ↗';
      stage.dataset.scene = step.headline;
      stage.dataset.chapter = chapter.code;
    }
    for (const { view } of steps) view.inert = true;
    function start() {
      if (!frame && active && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function paintTitle(title, p, reduce) {
      const show = reduce ? Number(p >= 0.5) : ease(p, 0.47, 0.667);
      const hide = reduce ? 0 : ease(p, 0.843, 1.033);
      title.style.opacity = show * (1 - hide);
      title.style.transform = reduce
        ? 'none'
        : `translateY(${(1 - show) * 28 - hide * 97}px) scale(${0.86 + 0.14 * show + 0.16 * hide})`;
    }
    function draw(stamp) {
      frame = 0;
      if (!active || document.hidden) return;
      const dt = lastFrame ? Math.min((stamp - lastFrame) * 0.001, 0.08) : 1 / 60;
      lastFrame = stamp;
      const reduce = quiet.matches;
      if (!reduce) time += dt;
      const follow = 1 - Math.exp(-6.4 * dt);
      x = reduce ? 0 : x + (mouseX - x) * follow;
      y = reduce ? 0 : y + (mouseY - y) * follow;
      const rect = track.getBoundingClientRect();
      nowAt = clamp(-rect.top / (rect.height - screenH)) * total;
      if (destination !== null && Math.abs(nowAt - destination) < 0.015) destination = null;
      const step = steps.findLast((item) => nowAt >= item.start - (reduce ? 0 : item.lead)) || steps[0];
      activate(step);
      const { view, cover, chapter, kind } = step;
      const p = Math.min(1, (nowAt - step.start) / step.length);
      // Advancing past the links starts a single wall-clock animation. Only
      // going back to an earlier scene arms it for another play-through.
      if (kind !== 'signature') finaleStarted = null;
      else if (finaleStarted === null) finaleStarted = stamp;
      const seconds = finaleStarted === null ? 0 : reduce ? 5 : (stamp - finaleStarted) * 0.001;
      const rotation = orbit.tick(
        dt,
        !reduce && ((kind === 'flight' && p > 0.5) || (kind === 'signature' && seconds < 1.65)),
      );
      const arrival = -step.lead / step.length;
      const stirring =
        (kind === 'flight' || (kind === 'signature' && seconds > 2.65)) && stamp - lastMove < 380;
      power += ((stirring ? 1 : 0) - power) * (1 - Math.exp(-dt * (stirring ? 13 : 4.6)));
      const pin = scene.paint({
        t: time,
        x,
        y,
        travel: nowAt,
        code: chapter.code,
        cover,
        progress: p,
        seconds,
        rotation,
        arrival,
        reduce,
        kind,
        pointer: power,
        pulse: closing.animate(dt, reduce),
      });
      space.style.transform = reduce
        ? 'none'
        : 'translate3d(' +
          -x * 13 +
          'px,' +
          (y * 10 - nowAt * 2) +
          'px,0) scale(' +
          (1.04 + 0.004 * nowAt) +
          ')';
      grid.style.transform = 'translate3d(' + -x * 6 + 'px,' + -y * 6 + 'px,0)';
      label.style.opacity = pin.alpha;
      if (pin.alpha) {
        label.style.transform = 'translate3d(' + pin.x + 'px,' + pin.y + 'px,0)';
      }
      const sceneFade = ease(seconds, 0.28, 2.35);
      space.style.opacity = 1 - 0.65 * sceneFade;
      grid.style.opacity = 1 - sceneFade;
      if (step.title) {
        // Finish lifting the title as the first demonstration rises.
        const fade = (nowAt - step.title.start) / step.title.length;
        const lifting = !reduce && fade < 1.033;
        step.title.view.classList.toggle('ps-lifting', lifting);
        if (lifting) paintTitle(step.title.view, fade, false);
      }
      if (cover) {
        paintTitle(view, p, reduce);
      } else {
        if (kind === 'flight') {
          const visible = reduce ? 1 : ease(p, 0.485, 0.672);
          view.style.opacity = visible;
          view.style.transform = reduce ? 'none' : 'translateY(' + (1 - visible) * 28 + 'px)';
          if (view.inert !== visible < 0.45) view.inert = visible < 0.45;
        } else if (kind === 'mail') {
          const enter = reduce ? 1 : ease(p, arrival, 0.147),
            exit = reduce ? 0 : ease(p, 0.787, 1);
          view.style.opacity = enter * (1 - exit);
          view.firstChild.style.transform = reduce
            ? 'none'
            : 'translateY(' + (1 - enter) * 56 + 'px) scale(' + (1 + exit * 0.23) + ')';
          if (view.inert !== enter - exit < 0.35) view.inert = enter - exit < 0.35;
        } else if (kind !== 'signature') {
          // A single forward throw for every exhibit. Travelling up and
          // towards the viewer keeps the back of a card from reappearing.
          const enter = reduce ? 1 : ease(p, arrival, 0.13);
          const exit = reduce ? 0 : ease(p, 0.698, 0.987);
          const opacity = enter * (1 - ease(exit, 0, 0.72));
          view.style.opacity = 1;
          view.firstChild.style.opacity = opacity;
          view.firstChild.style.transform = reduce
            ? 'none'
            : 'translate3d(0,' + ((1 - enter) * 46 - exit * 132) + 'px,0)';
          if (view.inert !== opacity < 0.4) view.inert = opacity < 0.4;
          const hideExtra = view.inert || (kind !== 'research' && kind !== 'work');
          if (extra.hidden !== hideExtra) extra.hidden = hideExtra;
          const media = view.lastChild;
          media.style.opacity = enter * (1 - ease(exit, 0.79, 1));
          media.style.transform = reduce
            ? 'none'
            : `perspective(1450px) translate3d(${exit * 32}vw,${(1 - enter) * 43 - exit * 108}svh,${exit * 364}px)
             rotateZ(${(1 - enter) * -11 + exit * 29}deg) rotateY(${-x * 3 - 26 * (1 - enter) + exit * 72}deg)
             rotateX(${y * 2 + exit * 26}deg) scale(${0.85 + 0.15 * enter + exit * 0.13})`;
        }
      }
      // On a phone let the project demo own the frame budget while reading.
      // A swipe, resize or tap will repaint the background immediately.
      if (!reduce && (!compact || cover || kind === 'flight' || kind === 'signature')) start();
    }
    function resize() {
      const rotated = screenW && screenW !== stage.clientWidth && matchMedia('(pointer: coarse)').matches;
      screenH = stage.clientHeight;
      screenW = stage.clientWidth;
      if (rotated && active && nowAt > 0) {
        const rect = track.getBoundingClientRect();
        const top = scrollY + rect.top + (nowAt / total) * (rect.height - screenH);
        scrollTo({ top, behavior: 'instant' });
      }
      window.TBX?.lenis?.resize?.();
      scene.resize();
      start();
    }
    on(stage, 'pointermove', (event) => {
      if (
        !event.isPrimary ||
        (event.pointerType === 'touch' && current?.kind !== 'flight' && current?.kind !== 'signature')
      )
        return;
      lastMove = performance.now();
      mouseX = (2 * event.clientX) / screenW - 1;
      mouseY = (2 * event.clientY) / screenH - 1;
      orbit.aim(event, mouseX, mouseY);
      start();
    });
    on(stage, 'pointerleave', () => {
      lastMove = -Infinity;
      mouseX = mouseY = 0;
      start();
    });
    on(quiet, 'change', () => {
      const video = current?.view.querySelector('video');
      if (quiet.matches) video?.pause();
      else if (active) video?.play().catch(() => {});
      start();
    });
    on(window, 'scroll', start);
    on(document, 'visibilitychange', start);
    on(window, 'resize', () => {
      if (screenW !== stage.clientWidth) resize();
    });
    resizeObserver = new ResizeObserver(() => {
      if (screenW !== stage.clientWidth || screenH !== stage.clientHeight) resize();
    });
    resizeObserver.observe(stage);
    observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      if (current) highlight(active ? current.chapter : null);
      if (!active) {
        current?.view.querySelector('video')?.pause();
        lastFrame = 0;
      } else {
        if (!quiet.matches)
          current?.view
            .querySelector('video')
            ?.play()
            .catch(() => {});
        start();
      }
    });
    observer.observe(stage);
    resize();
    cleanup = restore;
    window.TBX?.lenis?.resize?.();
    window.ScrollTrigger?.refresh();
    if (
      location.hash &&
      [...track.querySelectorAll('.ps-anchor')].some((mark) => '#' + mark.id === location.hash)
    ) {
      document.getElementById(location.hash.slice(1)).scrollIntoView({ behavior: 'instant' });
    }
  } catch (error) {
    console.warn('Portfolio will use the inline layout.', error);
    restore();
  }
}
journeyEnabled.addEventListener('change', selectMode);
selectMode();
