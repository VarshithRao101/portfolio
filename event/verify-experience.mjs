import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: 860 },
      reducedMotion: width === 390 ? "reduce" : "no-preference",
      deviceScaleFactor: 0.65,
    });
    page.setDefaultTimeout(8000);
    page.on("pageerror", (e) => errors.push(e.message));
    const el = (s) => page.locator(s);
    await page.goto("http://localhost:4173/event/", {
      waitUntil: "domcontentloaded",
    });
    await el(".hero .text-link").click();
    await expect(page).toHaveURL(/#story$/);
    await expect(el("#story .sculpture canvas")).toBeVisible();
    for (const i of [0, 1, 2, 1, 0]) {
      const moment = el(".story-moments article").nth(i);
      await moment.evaluate((article) =>
        window.scrollTo({
          top:
            article.getBoundingClientRect().top +
            scrollY +
            article.offsetHeight / 2 -
            innerHeight * (innerWidth < 760 ? 0.69 : 0.55),
          behavior: "instant",
        }),
      );
      await expect(el(".story-stage")).toHaveAttribute(
        "data-chapter",
        String(i),
      );
      await expect(el(".story-stage img")).toHaveAttribute(
        "src",
        new RegExp(["cells", "engine", "bee"][i] + "-model"),
      );
      await expect(moment.locator("h2")).toBeInViewport();
      await expect(el(".story-stage canvas")).toBeInViewport();
      if (width === 390) {
        expect((await moment.locator("h2").boundingBox()).y).toBeGreaterThan(
          await el(".story-stage").evaluate(
            (e) => e.getBoundingClientRect().bottom,
          ),
        );
      }
    }
    await el("#passport-name").fill("Varshith");
    await el("#passport-track").selectOption("college");
    await expect(el("#passport-display-name")).toHaveText("Varshith");
    await el("#passport").screenshot({
      path: "preview-passport" + width + ".png",
    });
    await el("#passport-register").click();
    await expect(el("#track")).toHaveValue("college");
    await expect(el("#year")).toBeEnabled();
    await page.goto("http://localhost:4173/" + (width === 1366 ? "#solutions" : ""), {
      waitUntil: "domcontentloaded",
    });
    await expect(el(".project-cover")).toHaveCount(9);
    if (width === 1366) {
      await expect(el(".ps-stage")).toHaveAttribute("data-chapter", "02");
      await expect(el("body")).not.toHaveClass(/is-loading/);
      await page.keyboard.press("ArrowRight");
      await expect(el(".ps-heading.ps-visible")).toHaveCSS("opacity", "1");
      await page.keyboard.press("ArrowRight");
      await el(".ps-extra").click();
    }
    await el("[data-f=live]").click();
    await expect(el(".project-cover:visible")).toHaveCount(2);
    await el(".project-cover").first().click();
    await expect(el("#story-title")).toHaveText("BeePrepare");
    await expect(el("#project-story a")).toBeVisible();
    await page.keyboard.press("Escape");
    await el("[data-f=dev]").click();
    await expect(el(".project-cover:visible")).toHaveCount(7);
    await el(".project-cover:visible").first().click();
    await expect(el("#project-story a")).toBeHidden();
    await el("#project-story button").click();
    await el("[data-f=all]").click();
    await el(".project-cover").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "preview-projects" + width + ".png" });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    console.log("Passed", width);
    await page.close();
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
