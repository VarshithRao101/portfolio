import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.text().includes("Shader Error")) errors.push(m.text());
});
try {
  await page.goto("http://localhost:4173/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.trntbeeSphereHero);
  await expect(page.locator(".sh-director,.sh-replay,.sh-cut")).toHaveCount(0);
  const start = await page.locator(".sh-canvas").screenshot();
  await page.waitForSelector(".sh-formed", { timeout: 30000 });
  expect(start.equals(await page.locator(".sh-canvas").screenshot())).toBe(
    false,
  );
  await page.locator(".sh-motion").click();
  await page.mouse.move(900, 450);
  await page.waitForTimeout(900);
  const read = () => page.locator(".sh-canvas").screenshot();
  const before = await read();
  await page.mouse.down();
  await page.mouse.move(1110, 470, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  expect(before.equals(await read())).toBe(false);
  expect(errors).toEqual([]);
  console.log(
    "PASS: WebGL intro, automatic transformation, no playback bar, drag.",
  );
} finally {
  await browser.close();
}
