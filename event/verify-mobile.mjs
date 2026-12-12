import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.liquidDrawCount = 0;
    const original = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      if (this.canvas.closest('.liquid-art')) window.liquidDrawCount++;
      return original.apply(this, args);
    };
  });
  for (const file of ['index.html','school.html','college.html','programme.html','visit.html']) {
    await page.goto(`http://localhost:4173/event/${file}`, { waitUntil: 'networkidle' });
    for (const width of [320,360,390,480,600,768]) {
      await page.setViewportSize({ width, height: 844 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${file} overflows at ${width}`);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:4173/event/', { waitUntil: 'networkidle' });
  await page.locator('.liquid-art').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  assert(await page.locator('.liquid-art canvas').evaluate(el => el.width / el.clientWidth <= 1.26), 'Liquid mobile DPR cap');
  await page.locator('#register').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => window.liquidDrawCount);
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => window.liquidDrawCount), before, 'Offscreen liquid should issue no draw calls');
  await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.trntbeeSphereHero);
  assert(await page.locator('.sh-canvas').evaluate(el => el.width / el.clientWidth <= 1.26), 'Main mobile DPR cap');
  console.log('PASS: 30 event phone/tablet layout checks, both mobile DPR caps, zero offscreen liquid draws.');
} finally { await browser.close(); }
