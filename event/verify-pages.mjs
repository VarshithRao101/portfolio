import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
try {
  for (const file of ['school.html', 'college.html', 'programme.html', 'visit.html']) {
    await page.setViewportSize({ width: 1440, height: 960 });
    const response = await page.goto(`http://localhost:4173/event/${file}`, { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('.planning-status').count(), 1);
    for (const href of await page.locator('a[href]').evaluateAll(links => [...new Set(links.map(a => a.href))])) {
      const url = new URL(href);
      if (url.origin !== 'http://localhost:4173') continue;
      assert((await page.request.get(url.href)).ok(), `Broken link: ${url.href}`);
    }
    await page.locator('.motion-toggle').click();
    assert.equal(await page.locator('.motion-toggle').getAttribute('aria-pressed'), 'true');
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Overflow: ${file}`);
    await page.locator('.mobile-nav summary').click();
    assert(await page.locator('.mobile-nav nav').isVisible());
    await page.locator('.mobile-nav summary').click();
    await page.screenshot({ path: `preview-${file.replace('.html','')}.png`, fullPage: true });
  }
  for (const track of ['school', 'college']) {
    await page.goto(`http://localhost:4173/event/${track}.html`);
    await page.locator(`a[href="index.html?track=${track}#register"]`).click();
    await page.waitForURL('**/index.html?track='+track+'#register',{waitUntil:'load'});
    assert.equal(await page.locator('#track').inputValue(), track);
    assert(await page.locator(track === 'school' ? '#grade' : '#year').isVisible());
    assert(await page.locator(track === 'school' ? '#year' : '#grade').isDisabled());
  }
  assert.deepEqual(errors, []);
  console.log('PASS: 4 pages, local links, mobile layout/menu, motion toggles, both registration handoffs, no runtime errors.');
} finally { await browser.close(); }
