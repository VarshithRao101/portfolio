import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (/inline layout|Shader Error/.test(m.text())) errors.push(m.text());
});
const $ = (s) => page.locator(s);
const wait = (ms) => page.waitForTimeout(ms);
const stage = $('.ps-stage');
const shot = async (name) => page.screenshot({ path: 'portfolio-' + name + '.png' });
const at = () =>
  page.evaluate(() => {
    const stage = document.querySelector('.ps-stage');
    return [
      Math.round(stage.getBoundingClientRect().top),
      stage.dataset.scene,
      document.querySelector('.ps-visible').style.opacity,
      Math.round(document.getElementById('technologies').getBoundingClientRect().top),
    ];
  });
async function jump(id) {
  await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id);
  await wait(430);
}
try {
  await page.goto('http://127.0.0.1:4173/#technologies', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.ps-stage');
  await page.waitForSelector('body:not(.is-loading)');
  await wait(1700);
  console.log('Direct URL', await at());
  expect(await at()).toEqual([0, 'Research', '0', 0]);
  await shot('direct');
  const startPin = await $('.ps-label').boundingBox();
  await page.mouse.move(1254, 203);
  await wait(500);
  expect(Math.abs(startPin.x - (await $('.ps-label').boundingBox()).x)).toBeGreaterThan(1);
  await page.mouse.wheel(0, 325);
  await wait(1400);
  expect((await at())[3]).toBeLessThan(-100);
  await page.mouse.wheel(0, -325);
  await wait(1300);
  await page.mouse.move(50, 425);
  await jump('technologies');
  await page.keyboard.press('ArrowRight');
  await wait(1700);
  console.log('Right', await at());
  await expect($('.ps-heading.ps-visible')).toHaveCSS('opacity', '1');
  await shot('right');
  await $('.ps-arrow').last().click({ timeout: 4000 });
  await wait(1550);
  console.log('Next', await at());
  await expect(stage).toHaveAttribute('data-scene', 'Cascade');
  await shot('next');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await at())[3]).toBe(0);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(stage).toHaveAttribute('data-scene', 'Cascade');
  await expect($('.ps-visible .ps-copy')).toHaveCSS('opacity', '1');
  await $('.ps-index button').nth(2).click({ timeout: 4000 });
  await wait(1900);
  console.log('Merch index', await at());
  await expect(stage).toHaveAttribute('data-chapter', '03');
  await shot('indexed');
  await jump('journey');
  await expect(stage).toHaveAttribute('data-scene', 'Our journey');
  await shot('journey');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await jump('technologies');
  await wait(350);
  await shot('calm');
  await page.keyboard.press('ArrowRight');
  await wait(300);
  await shot('calm-title');
  console.log('Reduced', await at());
  for (const [width, height] of [
    [768, 720],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [1024, 600],
  ]) {
    await page.setViewportSize({ width, height });
    await wait(400);
    const check = await page.evaluate(() => {
      const result = [];
      for (const el of document.querySelectorAll('.ps-project')) {
        const copy = el.querySelector('.ps-copy');
        const title = copy.querySelector('h3');
        const card = el.querySelector('.ps-card');
        const bottom = document.querySelector('.ps-bottom').getBoundingClientRect().top;
        const cap = card.querySelector('.rnd-viz figcaption');
        const extra = cap ? cap.offsetHeight + 25 : 0;
        const spare = bottom - (innerHeight + Math.max(copy.offsetHeight, card.offsetHeight + extra * 2)) / 2;
        if (spare < 0 || title.scrollWidth > title.offsetWidth + 2 || copy.scrollWidth > copy.offsetWidth + 2)
          result.push([title.textContent, Math.round(spare), copy.scrollWidth - copy.offsetWidth]);
      }
      return result;
    });
    console.log(width, height, 'potential overlap', check);
    expect(check).toEqual([]);
    if (width === 768 || width === 1280) {
      await jump('solutions');
      await shot('cover-' + width);
      await jump('society');
      await page.keyboard.press('ArrowRight');
      await wait(160);
      await page.keyboard.press('ArrowRight');
      await wait(300);
      await shot('society-' + width);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await wait(500);
  await expect($('.ps-track')).toHaveCount(0);
  await expect($('.divisions')).toBeVisible();
  await expect($('#technologies .rnd-viz')).toHaveCount(4);
  await expect($('#journey .log-choices button')).toHaveCount(3);
  await expect($('#contact .mail-big')).toHaveCount(1);
  await expect($('#exhibition')).toHaveCount(1);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.waitForSelector('.ps-stage');
  await jump('contact');
  await expect(stage).toHaveAttribute('data-scene', 'Contact');
  await expect($('.ps-track')).toHaveCount(1);
  await expect($('.ps-dialog')).toHaveCount(2);
  await expect($('#technologies')).toHaveCount(1);
  expect(errors).toEqual([]);
  console.log('PASS: restoration and re-entry');
} finally {
  await browser.close();
}
