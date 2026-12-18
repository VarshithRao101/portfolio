import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => {
  console.log(e.message);
  errors.push(e.message);
});
page.on('console', (m) => {
  if (m.type() === 'error' || /Shader Error|inline layout/.test(m.text())) {
    console.log(m.text().slice(0, 480));
    if (/Shader Error|inline layout|GL_INVALID/.test(m.text())) errors.push(m.text());
  }
});
const $ = (s) => page.locator(s);
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => page.screenshot({ path: 'portfolio-' + name + '.png' });
async function seek(offset, name) {
  await page.evaluate((t) => {
    const track = document.querySelector('.ps-track');
    const y = track.getBoundingClientRect().top + scrollY + t * innerHeight;
    if (window.TBX.lenis) window.TBX.lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
  }, offset);
  await wait(460);
  await shot(name);
  console.log(offset, name, await $('.ps-stage').getAttribute('data-scene'));
}
try {
  await page.goto('http://127.0.0.1:4173/#connect', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('body:not(.is-loading)');
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'Connect');
  await wait(1300);
  await shot('finer');
  await page.mouse.move(660, 383);
  await wait(160);
  await shot('fine-move');
  for (const [x, name] of [
    [197, 'right-profile'],
    [457, 'front-view'],
    [720, 'left-profile'],
    [983, 'tail-view'],
    [1243, 'full-turn'],
  ]) {
    await page.mouse.move(x, 390, { steps: 4 });
    await wait(800);
    await shot(name);
  }
  await page.mouse.move(397, 87, { steps: 3 });
  await wait(710);
  await shot('wings-high');
  await page.mouse.move(350, 390);
  await page.mouse.down();
  await page.mouse.move(910, 325, { steps: 8 });
  await page.mouse.up();
  await wait(500);
  await shot('held');
  await seek(19.82, 'eye-short');
  await seek(20.0, 'eye-half');
  await seek(20.18, 'eye-ready');
  await expect($('.ps-profiles a')).toBeVisible();
  await seek(20.53, 'profiles');
  await page.mouse.move(940, 375, { steps: 6 });
  await wait(650);
  await page.mouse.wheel(0, 115);
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'TRNT BEE');
  await wait(3800);
  await shot('mark-after-turn');
  await expect($('footer.footer')).toHaveAccessibleName('TRNT BEE');
  await page.keyboard.press('ArrowLeft');
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'Connect');
  expect(errors).toEqual([]);
  console.log('PASS: cursor, drag, shorter exit');
} finally {
  await browser.close();
}
