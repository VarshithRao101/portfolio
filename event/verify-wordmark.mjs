import { chromium, expect } from '@playwright/test';
import sharp from 'sharp';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (/Shader Error|GL_INVALID/.test(m.text())) errors.push(m.text());
});
const stage = page.locator('.ps-stage');
const shoot = (name) => page.screenshot({ path: 'portfolio-letter-' + name + '.png' });

// Count metal only in the middle of each letter's original cell, so the
// tiny background stars and a neighbouring letter can't satisfy the check.
async function measure(frame, x, y) {
  const pixels = await sharp(frame)
    .extract({ left: x - 53, top: y - 85, width: 106, height: 170 })
    .removeAlpha()
    .raw()
    .toBuffer();
  let n = 0;
  for (let i = 0; i < pixels.length; i += 3) {
    if (pixels[i] > 100 && pixels[i + 1] > 48 && pixels[i + 1] > pixels[i + 2]) n++;
  }
  return n;
}

try {
  await page.goto('http://127.0.0.1:4173/?v=signature-2#wordmark', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.is-loading)');
  await expect(stage).toHaveAttribute('data-kind', 'signature');
  await page.waitForTimeout(3200);
  await page.mouse.move(722, 90);
  await page.waitForTimeout(500);
  const baseline = await shoot('rest');
  const centers = [176, 345, 541, 720, 938, 1102, 1263];
  for (const [i, x] of centers.entries()) {
    const name = 'TRNTBEE'[i] + i;
    const end = x === 720 ? 480 : x;
    await page.mouse.move(x, 588);
    await expect(stage).toHaveAttribute('data-pick', 'grab');
    await page.mouse.down();
    await page.mouse.move(end, 282, { steps: 6 });
    await expect(stage).toHaveAttribute('data-pick', 'grabbing');
    await page.waitForTimeout(220);
    const lifted = await shoot(name);
    await page.mouse.up();
    await expect(stage).not.toHaveAttribute('data-pick', 'grabbing');
    const home = await measure(baseline, x, 588);
    const hole = await measure(lifted, x, 588);
    const held = await measure(lifted, end, 282);
    console.log(name, { home, hole, held });
    expect(held, name + ' follows pointer').toBeGreaterThan(1900);
    expect(hole, name + ' leaves its position').toBeLessThan(home * 0.22);
    for (const other of centers.filter((c) => c !== x))
      expect(await measure(lifted, other, 588), 'other letters stay').toBeGreaterThan(1450);
    await page.waitForTimeout(1200);
    const back = await page.screenshot();
    expect(await measure(back, x, 588), name + ' settles back').toBeGreaterThan(home * 0.55);
    expect(await measure(back, end, 282), name + ' vacates drop position').toBeLessThan(280);
  }
  await page.mouse.move(500, 100);
  await page.mouse.down();
  await expect(stage).not.toHaveAttribute('data-pick', 'grabbing');
  await page.mouse.up();
  await page.mouse.move(720, 588);
  await page.mouse.down();
  await page.mouse.move(385, 260);
  await page.keyboard.press('ArrowLeft');
  await expect(stage).toHaveAttribute('data-kind', 'flight');
  await expect(stage).not.toHaveAttribute('data-pick', 'grabbing');
  await page.mouse.up();
  expect(errors).toEqual([]);
  console.log('PASS: drag, release, independent springs and scroll reset');
} finally {
  console.log(errors);
  await browser.close();
}
