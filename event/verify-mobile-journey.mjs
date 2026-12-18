import { chromium, expect } from '@playwright/test';
import sharp from 'sharp';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 3,
});
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (msg) => {
  if (/Shader Error|GL_INVALID|inline layout|3D bee unavailable/.test(msg.text())) errors.push(msg.text());
});
const input = await page.context().newCDPSession(page);
const touch = (type, x, y) =>
  input.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
  });
async function drag(x, y, dx, dy) {
  await touch('touchStart', x, y);
  for (let i = 1; i <= 6; i++) {
    await touch('touchMove', x + (dx * i) / 6, y + (dy * i) / 6);
  }
}
async function jump(target) {
  await page.evaluate((target) => {
    if (typeof target === 'number') {
      const track = document.querySelector('.bee-journey');
      scrollTo(0, target * (track.offsetHeight - track.firstElementChild.clientHeight));
    } else document.getElementById(target).scrollIntoView({ behavior: 'instant' });
  }, target);
}
const stage = page.locator('.ps-stage');
const hero = page.locator('.sphere-hero');
const scrollY = () => page.evaluate(() => window.scrollY);
const shot = (name) => page.screenshot({ path: 'phone-' + name + '.png', scale: 'css' });
async function gold(x, y) {
  const pixels = await sharp(await page.screenshot({ scale: 'css' }))
    .extract({ left: x - 16, top: y - 22, width: 32, height: 44 })
    .removeAlpha()
    .raw()
    .toBuffer();
  let count = 0;
  for (let i = 0; i < pixels.length; i += 3)
    if (pixels[i] > 120 && pixels[i + 1] > 50 && pixels[i + 1] > pixels[i + 2]) count++;
  return count;
}
try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('body:not(.is-loading)');
  await expect(hero).toHaveClass(/sh-formed/);
  await expect(stage).toHaveCount(1);
  expect(await page.evaluate(() => !!window.TBX.lenis)).toBe(false);
  for (const name of ['.sh-canvas', '.ps-sky']) {
    expect(await page.locator(name).evaluate((c) => c.width * c.height)).toBeLessThanOrEqual(760000);
  }
  await shot('hive');
  await drag(188, 490, 74, 2);
  await expect(hero).toHaveClass(/sh-grabbing/);
  await shot('swing');
  await touch('touchEnd');
  await expect(hero).not.toHaveClass(/sh-grabbing/);
  expect(await scrollY()).toBe(0);
  await drag(195, 480, 0, -122);
  await page.waitForTimeout(220);
  await touch('touchEnd');
  await expect.poll(scrollY).toBeGreaterThan(50);
  await jump(0.61);
  await expect(hero).toHaveClass(/sh-flight/);
  const position = await scrollY();
  await drag(141, 411, 98, 1);
  await expect(hero).toHaveClass(/sh-grabbing/);
  await shot('rotate');
  await touch('touchEnd');
  expect(await scrollY()).toBe(position);
  await expect(page.locator('body')).not.toHaveClass(/sphere-pointer/);
  console.log('PASS hive, rotation, native scrolling and canvas limits');
  await jump('technologies');
  await expect(stage).toHaveAttribute('data-chapter', '01');
  for (let i = 0; i < 2; i++) await page.locator('[aria-label="Next scene"]').tap();
  await expect(stage).toHaveAttribute('data-scene', 'Cascade');
  await page.locator('.ps-extra').tap();
  await expect(page.getByRole('dialog', { name: 'Patents and papers' })).toBeVisible();
  await page.locator('dialog[open] .ps-close').tap();
  await page.locator('.ps-index button').last().tap();
  await expect(stage).toHaveAttribute('data-kind', 'mail');
  await expect(page.locator('.ps-mail a')).toHaveAttribute('href', /^mailto:/);
  await jump('connect');
  await expect(page.locator('.ps-profiles a')).toBeVisible();
  await page.locator('.ps-side[data-dir="1"]').tap();
  await expect(page.locator('.ps-profiles a')).not.toHaveText('LinkedIn');
  await drag(120, 380, 122, 2);
  await touch('touchEnd');
  await expect(stage).toHaveAttribute('data-kind', 'flight');
  await shot('profiles');
  await drag(171, 556, 1, -376);
  await page.waitForTimeout(220);
  await touch('touchEnd');
  await expect(stage).toHaveAttribute('data-kind', 'signature');
  await page.waitForTimeout(3300);
  await shot('mark');
  const end = await scrollY();
  for (const x of [49, 94, 146, 195, 255, 298, 341]) {
    expect(await gold(x, 458)).toBeGreaterThan(95);
    await drag(x, 458, 0, -170);
    await expect(stage).toHaveAttribute('data-pick', 'grabbing');
    expect(await gold(x, 288)).toBeGreaterThan(95);
    expect(await gold(x, 458)).toBeLessThan(35);
    await touch('touchEnd');
    await expect(stage).not.toHaveAttribute('data-pick', 'grabbing');
    expect(await scrollY()).toBe(end);
  }
  await page.waitForTimeout(1200);
  for (const x of [49, 94, 146, 195, 255, 298, 341]) expect(await gold(x, 458)).toBeGreaterThan(95);
  // The reveal starts before the absolute end. Preserve the remaining
  // fraction of a screen, even when the swipe left some room to scroll.
  const remaining = () =>
    page.evaluate(() => (document.documentElement.scrollHeight - innerHeight - scrollY) / innerHeight);
  const beforeRotate = await remaining();
  for (const [width, height] of [
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => stage.evaluate((el) => el.clientHeight)).toBe(height);
    await expect.poll(async () => Math.abs((await remaining()) - beforeRotate)).toBeLessThan(0.01);
    await expect(stage).toHaveAttribute('data-kind', 'signature');
  }
  await drag(177, 211, 0, 362);
  await page.waitForTimeout(220);
  await touch('touchEnd');
  await expect(stage).not.toHaveAttribute('data-kind', 'signature');
  console.log('PASS chapters, patents, contact, profiles, all seven letter drags and reverse swipe');
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [768, 1024],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => stage.evaluate((el) => el.clientHeight)).toBe(height);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await jump(0);
    await expect(hero).toBeInViewport();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await jump('journey');
    await expect(stage).toHaveAttribute('data-scene', 'Our journey');
    await expect(page.locator('.ps-journal .log-choices button').last()).toBeInViewport();
    await expect(page.locator('.ps-journal figcaption')).toBeInViewport();
    if (height < 700) {
      await page.evaluate(() => {
        const track = document.querySelector('.ps-track');
        scrollTo(0, scrollY + track.getBoundingClientRect().top + 4.3 * innerHeight);
      });
      await expect(stage).toHaveAttribute('data-scene', 'TrekVana');
      await expect
        .poll(() => page.locator('.ps-visible .trip-map').evaluate((el) => el.clientHeight))
        .toBeGreaterThan(95);
      await page.locator('.ps-visible .ps-details').tap();
      await expect(page.locator('dialog[open] .facts')).toBeVisible();
      await page.locator('dialog[open] .ps-close').tap();
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(hero).toHaveClass(/sh-fallback/);
  await expect(stage).toHaveCount(0);
  await expect(page.locator('#contact .mail-big')).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(hero).toHaveClass(/sh-formed/);
  await expect(stage).toHaveCount(1);
  expect(errors).toEqual([]);
  console.log('PASS viewport sizes, rotation, reduced motion and re-entry');
} finally {
  await browser.close();
}
