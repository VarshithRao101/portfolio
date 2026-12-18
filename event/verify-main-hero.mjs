import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.text().includes('Shader Error')) errors.push(m.text());
});
try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.sh-formed');
  await page.waitForSelector('body:not(.is-loading)');
  assert.equal(await page.locator('.sh-outline').textContent(), 'TRNT BEE');
  for (const [width, height] of [
    [768, 720],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1600, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(240);
    const checks = await page.locator('.sphere-hero').evaluate((root) => {
      const r = root.getBoundingClientRect();
      return [...root.querySelectorAll('.sh-top,.sh-copy,.sh-pitch,.sh-sections,.sh-canvas,.sh-scroll')].map(
        (el) => {
          const b = el.getBoundingClientRect();
          return {
            name: el.className,
            ok: b.width === 0 || (b.left >= r.left - 1 && b.right <= r.right + 1 && b.bottom <= r.bottom + 1),
            overflow: el.scrollWidth > el.clientWidth + 2,
          };
        },
      );
    });
    assert(
      checks.every((c) => c.ok && !c.overflow),
      width + ' ' + JSON.stringify(checks.filter((c) => !c.ok || c.overflow)),
    );
    if ([1024, 1440, 1920].includes(width)) await page.screenshot({ path: 'main-hero-' + width + '.png' });
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(300);
  await page.mouse.move(865, 380);
  await page.mouse.down();
  await page.mouse.move(725, 395, { steps: 5 });
  assert(await page.locator('.sh-grabbing').count(), 'The hive should capture a drag');
  await page.waitForTimeout(180);
  await page.mouse.up();
  await page.waitForTimeout(550);
  assert.equal(await page.locator('.sh-grabbing').count(), 0);
  await page.screenshot({ path: 'desktop-recoil.png' });
  await page.mouse.move(20, 340);
  assert(await page.locator('.sphere-hero').evaluate((el) => el.classList.contains('sh-pointer')));
  await page.mouse.wheel(0, 260);
  await page.waitForFunction(() => window.scrollY > 75);
  await page.locator('.sh-scroll').click();
  await page.waitForFunction(() => window.scrollY > innerHeight * 1.15);
  await page.waitForTimeout(1500);
  await page.locator('.sh-scroll').click();
  await page.waitForSelector('.sh-flight');
  await page.waitForTimeout(1800);
  await page.locator('.sh-motion').click();
  await page.waitForTimeout(600);
  const cut = { x: 431, y: 195, width: 560, height: 358 };
  const frozen = await page.screenshot({ clip: cut });
  await page.waitForTimeout(320);
  assert(frozen.equals(await page.screenshot({ clip: cut })), 'Pause should freeze the wings');
  await page.locator('.sh-motion').click();
  await page.waitForTimeout(500);
  assert(!frozen.equals(await page.screenshot({ clip: cut })), 'Resume should restart flight');
  for (const [name, p] of [
    ['impact', 0.235],
    ['flight', 0.638],
    ['eye', 0.876],
  ]) {
    await page.evaluate(
      (v) => scrollTo(0, (document.querySelector('.bee-journey').offsetHeight - innerHeight) * v),
      p,
    );
    await page.waitForTimeout(520);
    await page.screenshot({ path: 'desktop-' + name + '.png' });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(700);
  const first = await page.locator('.sh-canvas').screenshot();
  await page.waitForTimeout(200);
  const second = await page.locator('.sh-canvas').screenshot();
  assert(first.equals(second), 'Reduced motion should be still after pointer settles');
  await page.setViewportSize({ width: 710, height: 800 });
  await page.waitForSelector('.sh-fallback');
  assert.equal(await page.locator('.bee-journey.sh-enabled').count(), 0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForSelector('.sh-formed');
  await page.evaluate(() => window.trntbeeSphereHero.destroy());
  assert(!(await page.locator('body').evaluate((el) => el.classList.contains('sphere-pointer'))));
  assert.deepEqual(errors, []);
  console.log(
    'PASS: 7 desktop viewports, wheel, stage controls, pause, pointer, desktop stages, reduced motion, destroy, no browser runtime errors.',
  );
} finally {
  await browser.close();
}
