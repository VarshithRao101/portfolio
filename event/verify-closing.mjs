import { chromium, expect } from '@playwright/test';
import sharp from 'sharp';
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
// Check the rendered mark, including the emblem and the clear space below it.
async function checkMark(buffer) {
  const {
    data,
    info: { width, height },
  } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const area = width * height;
  const ink = { emblem: 0, word: 0, bottom: 0, edges: 0 };
  for (let i = 0; i < area; i++) {
    if (data[3 * i] < 123 || data[3 * i + 1] < 60 || data[3 * i + 2] > data[3 * i + 1]) continue;
    const y = Math.floor(i / width) / height,
      x = (i % width) / width;
    if (y < 0.5 && Math.abs(x - 0.5) < 0.165) ink.emblem++;
    if (y > 0.5 && y < 0.85) ink.word++;
    if (y > 0.91) ink.bottom++;
    if (x < 0.02 || x > 0.98) ink.edges++;
  }
  expect(ink.emblem / area, 'emblem above the name').toBeGreaterThan(0.003);
  expect(ink.word / area, 'gold lettering').toBeGreaterThan(0.033);
  expect(ink.bottom / area, 'open space at the foot').toBeLessThan(0.001);
  expect(ink.edges / area, 'name fits the viewport').toBeLessThan(0.001);
  await expect($('#footer-word')).toBeHidden();
  await expect($('footer.footer')).toHaveAccessibleName('TRNT BEE');
}
try {
  await page.goto('http://127.0.0.1:4173/#contact', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.ps-stage', { timeout: 13000 });
  await page.waitForSelector('body:not(.is-loading)');
  await wait(1350);
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'Contact');
  await shot('notedirect');
  await seek(19.1, 'note');
  await seek(19.605, 'out1');
  await seek(19.75, 'out2');
  await seek(19.89, 'out3');
  await seek(19.99, 'out4');
  await seek(20.06, 'out5');
  await seek(20.53, 'swarm');
  await page.mouse.move(640, 386);
  await wait(240);
  await shot('disturb');
  const selected = $('.ps-profiles a');
  const addresses = await $('.contact-body .socials a').evaluateAll((aa) => aa.map((a) => a.href));
  addresses.splice(2, 0, 'https://www.linkedin.com/in/varshith-rao');
  for (let i = 0; i < 6; i++) {
    await expect(selected).toHaveAttribute('href', addresses[(2 + i) % 6]);
    await $('.ps-side[data-dir="1"]').click({ timeout: 3000 });
  }
  await page.keyboard.press('ArrowLeft');
  await expect(selected).toHaveText('Instagram');
  await $('.ps-profiles button').last().click();
  await expect(selected).toHaveText('LinkedIn');
  await page.mouse.move(40, 415);
  await page.mouse.wheel(0, 115);
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'TRNT BEE');
  const begun = Date.now();
  const frames = [];
  for (const [ms, name] of [
    [360, 'lift'],
    [945, 'wings'],
    [1580, 'trace'],
    [2150, 'forge'],
    [3120, 'mark'],
  ]) {
    await wait(Math.max(0, ms - (Date.now() - begun)));
    frames.push(await shot(name));
  }
  await checkMark(frames.at(-1));
  expect(frames[1].equals(frames.at(-1))).toBeFalsy();
  await expect($('.footer-top')).toBeHidden();
  await expect($('.ps-bottom')).toBeHidden();
  await expect($('#site-hdr')).toBeHidden();
  await page.mouse.move(930, 610);
  await wait(250);
  const hover = await shot('mark-hover');
  expect(hover.equals(frames.at(-1))).toBeFalsy();
  await page.mouse.move(45, 430);
  await seek(20.29, 'ready-links');
  await page.mouse.wheel(0, 32);
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'TRNT BEE');
  await expect($('#footer-word')).toBeHidden();
  await seek(6.3, 'knot');
  await seek(11.19, 'cloth');
  await seek(14.96, 'society2');
  await seek(2.1, 'cascade2');
  await seek(1.48, 'handoff');
  await seek(2.47, 'toss2');
  await seek(2.59, 'toss3');
  await seek(2.74, 'incoming');
  await seek(8.1, 'zeta2');
  await seek(13.05, 'shirt');
  await seek(16.72, 'community2');
  await page.goto('http://127.0.0.1:4173/#connect');
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'Connect');
  await page.goto('http://127.0.0.1:4173/#wordmark');
  await expect($('.ps-stage')).toHaveAttribute('data-scene', 'TRNT BEE');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seek(20.53, 'calm-bee');
  await expect($('.ps-profiles a')).toBeVisible();
  await seek(20.615, 'calm-mark');
  await checkMark(await page.screenshot());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [w, h] of [
    [768, 720],
    [1280, 720],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await wait(580);
    await seek(20.53, 'swarm' + w);
    await expect($('.ps-stage')).toHaveAttribute('data-scene', 'Connect');
    await expect($('#nav')).toBeHidden();
    await seek(20.615, 'reveal' + w);
    await wait(3000);
    await checkMark(await shot('mark' + w));
  }
  expect(errors).toEqual([]);
  console.log(
    'PASS: eye, particle bee, 6 social addresses, one-scroll particle transformation and gold mark',
  );
} finally {
  await browser.close();
}
