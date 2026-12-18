import { chromium, expect } from '@playwright/test';
import sharp from 'sharp';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.text().includes('Shader Error')) errors.push(m.text());
});
async function seek(progress, name) {
  await page.evaluate((p) => {
    const track = document.querySelector('.bee-journey');
    const hero = document.querySelector('#hero');
    const y = scrollY + track.getBoundingClientRect().top + p * (track.offsetHeight - hero.offsetHeight);
    if (window.TBX?.lenis) window.TBX.lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
  }, progress);
  await page.waitForTimeout(350);
  const position = await page.locator('#hero').boundingBox();
  expect(Math.abs(position.y), 'sticky stage').toBeLessThan(1);
  const capture = await page.screenshot({ path: 'journey-' + name + '.png' });
  console.log(name, position.y, await page.locator('.sh-hint').textContent());
  return capture;
}

// Measure the lit bee against the dark comb, excluding the fixed header
// and scroll hint. Hover alone should steer it in both axes.
async function fly(x, y, name) {
  await page.mouse.move(x, y, { steps: 5 });
  await page.waitForTimeout(630);
  const shot = await page.screenshot({ path: 'journey-' + name + '.png' });
  const pixels = await sharp(shot).removeAlpha().raw().toBuffer();
  let count = 0,
    sumX = 0,
    sumY = 0;
  for (let row = 100; row < 805; row++) {
    for (let col = 0; col < 1366; col++) {
      const i = (row * 1366 + col) * 3;
      if (pixels[i] < 192 || pixels[i + 1] < 100 || pixels[i + 2] > 150) continue;
      sumX += col;
      sumY += row;
      count++;
    }
  }
  expect(count).toBeGreaterThan(1200);
  const center = { x: Math.round(sumX / count), y: Math.round(sumY / count) };
  console.log(name, center);
  return center;
}
try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.sh-formed');
  await page.waitForSelector('body:not(.is-loading)');
  await expect(page.locator('.sh-fallback')).toHaveCount(0);
  await page.mouse.move(48, 76);

  const stills = [];
  for (const p of [431, 448, 469, 488, 510, 530, 550, 580]) {
    stills.push(await seek(p / 1000, 'form-' + p));
  }
  for (let i = 1; i < stills.length; i++) {
    expect(stills[i].equals(stills[i - 1]), 'The hive entry advances').toBeFalsy();
  }
  const left = await fly(86, 450, 'fly-left');
  const right = await fly(1280, 450, 'fly-right');
  const up = await fly(683, 115, 'fly-up');
  const down = await fly(683, 781, 'fly-down');
  expect(right.x - left.x, 'Fly horizontally').toBeGreaterThan(65);
  expect(down.y - up.y, 'Fly vertically').toBeGreaterThan(40);
  for (const p of [0.51, 0.72, 0.793]) {
    await seek(p, 'inspect-' + p);
    await page.mouse.move(685, 435);
    await page.mouse.down();
    await expect(page.locator('#hero')).toHaveClass(/sh-grabbing/);
    await page.mouse.move(860, 560, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('#hero')).not.toHaveClass(/sh-grabbing/);
    await page.screenshot({ path: 'journey-drag-' + p + '.png' });
  }
  await seek(0.882, 'eye-from-drag');
  await page.setViewportSize({ width: 768, height: 720 });
  await page.waitForTimeout(350);
  await seek(0.4, 'small-tunnel');
  await seek(0.58, 'small-bee');
  for (const [name, x, y] of [
    ['left', 14, 365],
    ['right', 752, 365],
    ['up', 385, 98],
    ['corner', 45, 110],
  ]) {
    await page.mouse.move(x, y, { steps: 4 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'journey-small-' + name + '.png' });
  }
  expect(errors).toEqual([]);
} finally {
  console.log(errors);
  await browser.close();
}
