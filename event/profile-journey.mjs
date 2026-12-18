// Serve the site on 4173, then run node event/profile-journey.mjs.
// PREVIEW=1 measures the phone-size iframe on 4174 with a desktop pointer.
// Use a fresh browser per run to include first-use raster and shader costs.
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge' });
const preview = !!process.env.PREVIEW;
const page = await browser.newPage(
  preview
    ? { viewport: { width: 1280, height: 800 } }
    : {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (/Shader Error|GL_INVALID|inline layout|3D bee unavailable/.test(m.text())) errors.push(m.text());
});
try {
  await page.goto(preview ? 'http://127.0.0.1:4174/' : 'http://127.0.0.1:4173/', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  const frame = preview ? page.frames().find((f) => f.parentFrame()) : page.mainFrame();
  await frame.waitForSelector('body:not(.is-loading) .sh-formed');
  await frame.waitForSelector('.ps-stage');
  await page.waitForTimeout(450);
  const result = await frame.evaluate(async () => {
    const hero = document.querySelector('.bee-journey');
    const stage = document.querySelector('.ps-stage');
    const track = stage.parentElement;
    const distance = hero.offsetHeight - hero.firstElementChild.clientHeight;
    const portfolioTop = track.getBoundingClientRect().top + scrollY;
    const last = document.documentElement.scrollHeight - innerHeight;
    const h = stage.clientHeight;
    const scenes = new Set();
    const longFrames = [];
    const observer = new PerformanceObserver((entries) => {
      for (const entry of entries.getEntries())
        longFrames.push({
          ms: Math.round(entry.duration),
          at: Math.round(entry.startTime),
          scripts: entry.scripts.map((s) => [
            s.sourceURL.split('/').pop(),
            s.sourceFunctionName || s.invoker,
            Math.round(s.duration),
          ]),
        });
    });
    observer.observe({ type: 'long-animation-frame' });
    const start = await new Promise(requestAnimationFrame);
    const gaps = [];
    let lastTime = start;
    for (const [name, target, duration] of [
      ['hive', distance * 0.42, 2150],
      ['bee', distance * 0.79, 2400],
      ['eye', distance, 1450],
      ['studio', portfolioTop - 0.8 * h, 1550],
      ['research', portfolioTop + 5.95 * h, 4450],
      ['work', portfolioTop + 10.9 * h, 4000],
      ['merch', portfolioTop + 14.66 * h, 2650],
      ['society', portfolioTop + 18.6 * h, 3300],
      ['profiles', last - 0.46 * h, 2250],
      ['letters', last, 480],
      ['reveal', last, 3700],
    ]) {
      const begin = lastTime,
        from = scrollY;
      while (lastTime - begin < duration) {
        const stamp = await new Promise(requestAnimationFrame);
        const p = Math.min(1, (stamp - begin) / duration);
        const y = from + (target - from) * p;
        if (window.TBX.lenis) window.TBX.lenis.scrollTo(y, { immediate: true, force: true });
        else scrollTo(0, y);
        const scene = stage.dataset.scene || name;
        scenes.add(scene);
        gaps.push({ scene, at: Math.round(lastTime), ms: stamp - lastTime, y: Math.round(y) });
        lastTime = stamp;
      }
    }
    observer.disconnect();
    gaps.sort((a, b) => b.ms - a.ms);
    const count = (threshold) => gaps.filter((g) => g.ms > threshold).length;
    return {
      scenes: [...scenes],
      frames: gaps.length,
      over25: count(25),
      over50: count(50),
      p95: +gaps[Math.floor(gaps.length * 0.05)].ms.toFixed(1),
      slowest: gaps.slice(0, 10).map((g) => ({ ...g, ms: +g.ms.toFixed(1) })),
      longFrames: longFrames.slice(0, 18),
    };
  });
  for (const scene of ['hive', 'bee', 'eye', 'studio', 'VoidFall', 'Bee Society', 'Connect', 'TRNT BEE'])
    if (!result.scenes.includes(scene)) errors.push('Missed scene ' + scene);
  console.log(JSON.stringify({ preview, ...result, errors }));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
