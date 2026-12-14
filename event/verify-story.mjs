import { chromium, expect } from "@playwright/test";

const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
const home = "http://localhost:4173/event/";
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 0.75,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  await page.goto(home, { waitUntil: "domcontentloaded" });
  const hero = page.locator(".hero .sculpture");
  await expect(hero.locator("canvas")).toBeVisible();
  await expect(page.locator(".hero")).toHaveClass(/opening/);
  const centre = await hero.boundingBox();
  expect(Math.abs(centre.x + centre.width / 2 - 720)).toBeLessThan(125);
  await expect(hero).toHaveClass(/formed/, { timeout: 14000 });
  const right = await hero.boundingBox();
  expect(right.x - centre.x).toBeGreaterThan(120);
  await expect(page.locator(".hero .actions")).toHaveCSS("opacity", "1");

  // Compare component matrices at identical camera, pose and wing time.
  const result = await page.evaluate(async () => {
    const { models } = await import("./sculptures.js");
    const bee = models.bee();
    const capture = (progress) => {
      bee.update(0, 0, progress, 0);
      bee.root.updateMatrixWorld();
      const transforms = [];
      bee.root.traverse((m) => {
        if (m.isGroup && m !== bee.root)
          transforms.push(m.matrix.elements.slice());
      });
      return transforms;
    };
    const poses = [0, 0.3, 0.58, 0.82, 1].map(capture);
    const differs = (a, b) =>
      a.filter((m, i) =>
        m.some((value, j) => Math.abs(value - b[i][j]) > 0.0001),
      ).length;
    const changes = poses.slice(1).map((pose, i) => differs(pose, poses[i]));
    capture(0.48);
    return {
      parts: poses[0].length,
      changes,
      drift: differs(poses[4], capture(1)),
    };
  });
  expect(result.parts).toBeGreaterThan(15);
  expect(Math.min(...result.changes)).toBeGreaterThan(0);
  expect(result.drift).toBe(0);
  console.log("Bee pose measurements", result);
  await page.locator(".motion-toggle").click();
  const canvas = hero.locator("canvas");
  await expect(page.locator("body")).toHaveClass(/motion-paused/);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const still = await canvas.screenshot();
  await page.waitForTimeout(300);
  expect(still.equals(await canvas.screenshot())).toBe(true);
  await page.mouse.move(right.x + right.width / 2, right.y + right.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    right.x + right.width * 0.7,
    right.y + right.height / 2,
    { steps: 8 },
  );
  await page.mouse.up();
  expect(still.equals(await canvas.screenshot())).toBe(false);

  // On a new visit, test scrolling before the preview has finished.
  await page.goto(home, { waitUntil: "domcontentloaded" });
  await page.evaluate(() =>
    window.scrollTo({ top: innerHeight * 0.49, behavior: "instant" }),
  );
  await expect(page.locator(".hero")).not.toHaveClass(/opening/);
  await expect(hero).toHaveClass(/formed/);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(hero).toHaveClass(/formed/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(hero).toHaveClass(/formed/);
  await expect(page.locator(".hero")).not.toHaveClass(/opening/);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name === "webgl2" ? null : get.call(this, name, ...args);
    };
  });
  await page.reload();
  await expect(page.locator(".sculpture canvas")).toHaveCount(0);
  for (const [i, name] of ["cells", "engine", "bee"].entries()) {
    const chapter = page.locator(".story-moments article").nth(i);
    await chapter.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await expect(page.locator(".story-stage img")).toHaveAttribute(
      "src",
      "assets/editorial/" + name + "-model.webp",
    );
    await page.locator(".story-stage img").evaluate((img) => img.decode());
  }
  const touch = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const mobile = await touch.newPage();
  mobile.on("pageerror", (e) => errors.push(e.message));
  await mobile.goto(home);
  const touchCanvas = mobile.locator(".hero canvas");
  await expect(touchCanvas).toBeVisible();
  const cdp = await touch.newCDPSession(mobile);
  async function swipe(el, dx, dy) {
    const rect = await el.boundingBox();
    const x = rect.x + rect.width * 0.47,
      y = rect.y + rect.height * 0.62;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 6; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }],
      });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  const touchBefore = await touchCanvas.screenshot();
  await swipe(touchCanvas, 102, 0);
  expect(touchBefore.equals(await touchCanvas.screenshot())).toBe(false);
  // Drive separate native gestures. A synthetic high-speed flick can suppress
  // the next tap in Chromium until the system's fling timeout.
  await mobile.waitForTimeout(1300);
  await mobile.locator(".hero .text-link").tap();
  await expect(mobile).toHaveURL(/#story$/);
  await expect(mobile.locator(".story-stage canvas")).toBeVisible();
  const y = await mobile.evaluate(() => scrollY);
  await swipe(mobile.locator(".story-stage canvas"), 0, -145);
  await expect
    .poll(() => mobile.evaluate(() => scrollY))
    .toBeGreaterThan(y + 30);
  console.log(
    "PASS mobile horizontal rotation and native vertical scroll on the 3D canvas.",
  );
  await mobile.goto(home + "#gallery");
  await mobile
    .locator("#gallery")
    .evaluate((el) =>
      el.scrollIntoView({ behavior: "instant", block: "center" }),
    );
  const gallery = mobile.locator("#gallery .gallery-grid");
  await expect(mobile.locator(".gallery-turn span")).toHaveText("01 / 06");
  await swipe(gallery, -98, 0);
  await expect(mobile.locator(".gallery-turn span")).toHaveText("02 / 06");
  await expect(gallery).not.toHaveClass(/tracking/);
  console.log("PASS gallery touch drag.");
  await swipe(gallery, 50, -120);
  await expect(mobile.locator(".gallery-turn span")).toHaveText("02 / 06");
  for (const [width, height] of [
    [667, 375],
    [360, 540],
  ]) {
    await page.setViewportSize({ width, height });
    for (const i of [0, 1, 2]) {
      const moment = page.locator(".story-moments article").nth(i);
      await moment.evaluate((el) =>
        window.scrollTo({
          top:
            scrollY +
            el.getBoundingClientRect().top +
            el.offsetHeight * 0.5 -
            innerHeight * (innerWidth < 520 ? 0.69 : 0.55),
          behavior: "instant",
        }),
      );
      await expect(page.locator(".story-stage")).toHaveAttribute(
        "data-chapter",
        String(i),
      );
      await expect(page.locator(".story-stage")).toBeInViewport({
        ratio: 0.75,
      });
      await expect(moment.locator("h2")).toBeInViewport({ ratio: 0.65 });
    }
  }
  console.log("PASS vertical gesture isolation and short-screen chapter art.");

  expect(errors).toEqual([]);
  console.log(
    "PASS opening, assembly, reversible poses, drag, motion pause, early scroll, reduced motion and fallback story artwork.",
  );
} finally {
  await browser.close();
}
