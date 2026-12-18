import { chromium, expect } from '@playwright/test';
import sharp from 'sharp';

const browser = await chromium.launch({ channel: 'msedge' });
// Disable idle movement so two captures differ only by the user's actions.
const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.text().includes('Shader Error')) errors.push(m.text());
});
async function seek(progress, name) {
  await page.evaluate((p) => {
    const track = document.querySelector('.bee-journey');
    const hero = document.querySelector('#hero');
    scrollTo(0, scrollY + track.getBoundingClientRect().top + p * (track.offsetHeight - hero.offsetHeight));
  }, progress);
  await page.waitForTimeout(350);
  const position = await page.locator('#hero').boundingBox();
  expect(Math.abs(position.y), 'sticky stage').toBeLessThan(1);
  const capture = await page.screenshot({ path: 'journey-' + name + '.png' });
  console.log(name, position.y, await page.locator('.sh-hint').textContent());
  return capture;
}
async function changes(a, b, region) {
  const read = (img) => sharp(img).extract(region).removeAlpha().raw().toBuffer();
  const [before, after] = await Promise.all([read(a), read(b)]);
  return before.reduce((n, c, i) => n + (Math.abs(c - after[i]) > 4 ? 1 : 0), 0);
}
try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.sh-formed');
  await page.waitForSelector('body:not(.is-loading)');
  await expect(page.locator('.sh-fallback')).toHaveCount(0);
  await page.mouse.move(48, 76);
  const hive = await seek(0, 'hive');
  await page.mouse.move(908, 424);
  await page.mouse.down();
  await page.mouse.move(750, 452, { steps: 4 });
  await page.waitForTimeout(220);
  const pulled = await page.screenshot({ path: 'journey-pulled.png' });
  await page.mouse.up();
  await page.mouse.move(48, 76);
  await seek(0.221, 'landing');
  await seek(0.339, 'approach');
  await seek(0.395, 'rim');
  await seek(0.412, 'tunnel');
  await seek(0.448, 'inside');
  const flight = await seek(0.58, 'flight');
  await page.mouse.move(734, 390);
  await page.waitForTimeout(320);
  const scatter = await page.screenshot({ path: 'journey-scatter.png' });
  await page.mouse.move(399, 205);
  await page.waitForTimeout(350);
  const wing = await page.screenshot({ path: 'journey-wing.png' });
  await page.mouse.move(48, 76);
  await seek(0.721, 'front');
  const left = await seek(0.791, 'left');
  const eye = await seek(0.882, 'eye');
  await seek(0.93, 'macro');
  await seek(0.96, 'iris');
  await seek(1, 'studio');
  expect((await page.locator('#studio').boundingBox()).y).toBeCloseTo(0, 0);
  const back = await seek(0.58, 'return');
  await page.mouse.move(749, 447);
  await page.mouse.down();
  await page.mouse.move(535, 557, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(320);
  const rotated = await page.screenshot({ path: 'journey-rotated.png' });
  await page.mouse.move(48, 76);
  const finalEye = await seek(0.882, 'left-after-drag');
  expect(errors).toEqual([]);
  const thorax = { left: 642, top: 296, width: 180, height: 154 };
  const abdomen = { left: 378, top: 559, width: 120, height: 50 };
  const tip = { left: 208, top: 186, width: 140, height: 90 };
  const lens = { left: 460, top: 250, width: 380, height: 350 };
  expect(
    await changes(hive, pulled, { left: 700, top: 186, width: 491, height: 400 }),
    'Hive swings on drag',
  ).toBeGreaterThan(75000);
  expect(await changes(flight, scatter, thorax), 'Body separates').toBeGreaterThan(2000);
  expect(await changes(flight, scatter, abdomen), 'Belly stays attached').toBeLessThan(20);
  expect(await changes(flight, wing, tip), 'Wing stays intact').toBeLessThan(20);
  expect(await changes(flight, back, thorax), 'Rewind to same profile').toBeLessThan(20);
  expect(await changes(flight, left, lens), 'Scroll turns bee').toBeGreaterThan(35000);
  expect(await changes(flight, rotated, lens), 'Drag turns bee').toBeGreaterThan(35000);
  expect(await changes(eye, finalEye, lens), 'Left eye stays on axis after dragging').toBeLessThan(20);
  console.log(
    'PASS: swing, hive entry, body scatter, intact wing, right-to-left turn, drag rotation and left eye.',
  );
} finally {
  console.log(errors);
  await browser.close();
}
