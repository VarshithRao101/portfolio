import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  for (const file of [
    "index.html",
    "school.html",
    "college.html",
    "programme.html",
    "visit.html",
  ]) {
    await page.goto(`http://localhost:4173/event/${file}`, {
      waitUntil: "networkidle",
    });
    for (const width of [320, 360, 390, 480, 600, 768, 820, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${file} overflows at ${width}`,
      );
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:4173/event/", { waitUntil: "networkidle" });

  // Measure actual WebGLRenderer counts for a fully assembled bee.
  const stats = await page.evaluate(async () => {
    const { models } = await import("./sculptures.js");
    const T = await import("./vendor/three.module.js");
    const r = new T.WebGLRenderer({ antialias: true });
    const c = new T.PerspectiveCamera(32, 1, 0.1, 50);
    c.position.z = 11;
    const scene = new T.Scene(),
      bee = models.bee();
    scene.add(bee.root);
    function sample(p) {
      bee.update(0, 0, p);
      r.render(scene, c);
      const { calls, triangles } = r.info.render;
      return { calls, triangles };
    }
    const poses = { exploded: sample(0.1), assembled: sample(1) };
    r.dispose();
    return poses;
  });
  console.log("Mobile renderer measurements", stats);
  assert(stats.assembled.calls <= 14 && stats.assembled.triangles <= 26000);
  const bee = page.locator(".hero .sculpture canvas");
  await bee.waitFor();
  assert(
    await bee.evaluate(
      (el) =>
        el.width * el.height <= 1060000 && el.width / el.clientWidth < 1.57,
    ),
    "Adaptive 3D pixel budget",
  );
  await page
    .locator("#register .sculpture")
    .evaluate((el) =>
      el.scrollIntoView({ behavior: "instant", block: "center" }),
    );
  await page.waitForSelector("#register .sculpture canvas");
  assert.equal(
    await page.locator(".hero .sculpture canvas").count(),
    0,
    "No offscreen hero canvas",
  );
  assert.equal(
    await page.locator(".sculpture canvas").count(),
    1,
    "Shared renderer",
  );
  await page.goto("http://localhost:4173/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.trntbeeSphereHero);
  assert(
    await page
      .locator(".sh-canvas")
      .evaluate((el) => el.width / el.clientWidth <= 1.26),
    "Main mobile DPR cap",
  );
  console.log(
    "PASS: 40 event phone/tablet layouts, 3D pixel budget, main DPR cap, offscreen renderer released.",
  );
} finally {
  await browser.close();
}
