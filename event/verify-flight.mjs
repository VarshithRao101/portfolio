import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  await page.goto("http://localhost:4173/event/");
  for (const id of [".hero", "#story", "#passes", "#register"]) {
    const slot = page.locator(id + " .sculpture");
    await slot.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await expect(slot.locator("canvas")).toBeVisible();
    await expect(page.locator(".sculpture canvas")).toHaveCount(1);
    await slot.focus();
    const first = await slot.screenshot();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(120);
    expect(first.equals(await slot.screenshot()), id + " rotates").toBe(false);
    await page.keyboard.press("Home");
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const track = page.locator(".track").first();
  await track.evaluate((el) =>
    window.scrollTo({
      top: scrollY + el.getBoundingClientRect().top - innerHeight + 40,
      behavior: "instant",
    }),
  );
  await page.waitForTimeout(220);
  const entry = await track.evaluate((el) =>
    Number(getComputedStyle(el).opacity),
  );
  await track.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await page.waitForTimeout(210);
  expect(
    await track.evaluate((el) => Number(getComputedStyle(el).opacity)),
  ).toBeGreaterThan(entry);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name === "webgl2" ? null : get.call(this, name, ...args);
    };
  });
  await page.reload();
  const poster = page.locator(".hero .sculpture img");
  await poster.evaluate((img) => img.decode());
  await expect(poster).toBeVisible();
  await expect(page.locator(".sculpture canvas")).toHaveCount(0);
  await page.locator(".hero .button").click();
  await expect(page).toHaveURL(/#tracks$/);
  expect(errors).toEqual([]);
  console.log(
    "PASS: four interactive model positions, keyboard rotation, single renderer, scroll reveal, no-WebGL poster and navigation.",
  );
} finally {
  await browser.close();
}
