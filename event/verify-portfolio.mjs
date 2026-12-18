import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (/Shader Error|inline layout|ERROR: 0:/.test(m.text())) {
    errors.push(m.text());
    console.log(m.text().slice(0, 600));
  }
});
const $ = (s) => page.locator(s);
const wait = (ms) => page.waitForTimeout(ms);
async function seek(offset, name) {
  await page.evaluate((t) => {
    const track = document.querySelector('.ps-track');
    const y = track.getBoundingClientRect().top + scrollY + t * innerHeight;
    if (window.TBX.lenis) window.TBX.lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
  }, offset);
  await wait(name === 'voidfall' ? 1800 : 540);
  await page.screenshot({ path: 'portfolio-' + name + '.png' });
  const active = await $('.ps-stage').getAttribute('data-scene');
  console.log(offset, name, active);
  if (offset >= 0) {
    expect(Math.abs((await $('.ps-stage').boundingBox()).y)).toBeLessThan(1);
    expect(await $('.ps-visible').count()).toBe(1);
  }
}
try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.ps-stage', { timeout: 10000 });
  await page.waitForSelector('body:not(.is-loading)');
  await wait(1150);
  await page.mouse.move(1060, 435);
  await seek(-0.44, 'intro');
  await seek(0.275, 'wing');
  await seek(0.58, 'close');
  await seek(0.81, 'discard');
  await seek(1.16, 'research');
  await seek(1.48, 'rise');
  await seek(1.67, 'shift');
  await seek(1.76, 'start-cascade');
  await seek(1.81, 'arrive-cascade');
  await seek(1.86, 'unfold');
  await seek(2.11, 'cascade');
  await $('.ps-extra').click({ timeout: 4000 });
  expect(await $('.ps-dialog[open] .ip-list li').count()).toBe(3);
  await page.keyboard.press('Escape');
  await page.mouse.move(61, 455);
  await seek(2.59, 'between');
  await seek(3.2, 'scan');
  await seek(4.34, 'trip');
  await seek(5.44, 'flood');
  await seek(6.32, 'solutions');
  await seek(7.18, 'work');
  await seek(8.1, 'zeta');
  await seek(9.2, 'inspire');
  await seek(10.35, 'voidfall');
  await expect($('#vf-stage')).not.toHaveClass(/is-loading|is-error/);
  await $('[data-vf-next]').click({ timeout: 4000 });
  await expect($('[data-vf-count]')).toContainText('02');
  await $('.ps-extra').click({ timeout: 4000 });
  await $('.ps-gallery [data-f="live"]').click();
  await wait(250);
  await page.screenshot({ path: 'portfolio-gallery.png' });
  await $('#orbit-switch').click();
  await expect($('#exhibition')).toHaveClass(/orbit/);
  await $('#orbit-switch').click();
  await $('.ps-gallery [data-project]').first().click();
  await expect($('#project-story')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.mouse.move(61, 455);
  await seek(11.2, 'merchandise');
  await seek(13.03, 'olive');
  await expect($('.ps-visible .ps-card a')).toHaveAttribute('href', /still-here-olive/);
  await $('.ps-visible .ps-card a').hover();
  await expect($('.ps-visible .ps-card img').last()).toHaveCSS('opacity', '1');
  await page.mouse.move(45, 415);
  await seek(14.14, 'brown');
  await seek(15.16, 'society');
  await seek(16.77, 'community');
  expect(await $('.ps-community video').evaluate((v) => !v.paused)).toBeTruthy();
  await seek(17.99, 'journal');
  await $('.ps-journal .log-choices button').nth(1).click({ timeout: 4000 });
  await expect($('.ps-journal figcaption p')).toContainText('Inspire');
  await expect($('.ps-journal button').nth(1)).toHaveAttribute('aria-pressed', 'true');
  // Every media item must exit upwards and towards the viewer. A reverse
  // flip used to send some projects back to the original wing.
  for (const offset of [1.53, 2.65, 3.77, 4.89, 7.54, 8.66, 9.78, 12.43, 13.55, 16.2, 17.32]) {
    await page.evaluate((t) => {
      const top = document.querySelector('.ps-track').getBoundingClientRect().top + scrollY;
      const y = top + (t + 1.12 * 0.806) * innerHeight;
      if (window.TBX.lenis) window.TBX.lenis.scrollTo(y, { immediate: true, force: true });
      else scrollTo(0, y);
    }, offset);
    await wait(290);
    const motion = await $('.ps-visible .ps-card').evaluate((el) => {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      return [m.m41, m.m42, m.m43];
    });
    expect(motion[0]).toBeGreaterThan(65);
    expect(motion[1]).toBeLessThan(-110);
    expect(motion[2]).toBeGreaterThan(30);
  }
  console.log('PASS: all 11 exhibits discard forward');
  await seek(18.87, 'contact');
  await page.mouse.move(48, 410);
  await seek(19.12, 'email');
  await expect($('.ps-visible .mail-big')).toHaveAttribute('href', 'mailto:ravindarraodevarneni@gmail.com');
  await $('.ps-arrow').last().click({ timeout: 3000 });
  await wait(1600);
  await expect($('.ps-profiles a')).toBeVisible();
  await expect($('.ps-profiles a')).toHaveAttribute('href', 'https://www.linkedin.com/in/varshith-rao');
  await page.keyboard.press('End');
  await expect(page.locator('footer')).toBeInViewport();
  await wait(450);
  await page.screenshot({ path: 'portfolio-footer.png' });
  expect(errors).toEqual([]);
  console.log('PASS: desktop wing sequence, project demos, gallery and journal controls');
} finally {
  await browser.close();
}
