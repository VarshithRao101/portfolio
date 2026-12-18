import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(9000);
    page.setDefaultNavigationTimeout(30000);
    const el = (s) => page.locator(s);
    await page.goto("http://localhost:4173/event/");
    await el(".gallery-turn button").last().click();
    await expect(el(".gallery-turn span")).toHaveText("02 / 06");
    await el(".film-play").click();
    await el(".film-next").click();
    await expect(el("#film h2")).toHaveText("Find your hive.");
    await page.keyboard.press("Escape");
    await expect(el(".story-moments article")).toHaveCount(3);
    await expect(
      el("#playground,#workshop-lab,[data-hive],#run-agent"),
    ).toHaveCount(0);
    await el("#lab-next").click();
    await expect(el(".lab-step")).toContainText("Your track");
    const school = width === 390;
    await el("#track").selectOption(school ? "school" : "college");
    await el("#institution").fill("Sample School");
    if (school) await el("#grade").selectOption({ index: 1 });
    else {
      await el("#year").fill("Year 2");
      for (const s of ["#team", "#laptop"])
        await el(s).selectOption({ index: 1 });
    }
    await el("#lab-next").click();
    await el("#name").fill("Test Student");
    await el("#phone").fill("123");
    await el("#lab-next").click();
    await expect(el(".lab-step")).toContainText("Contact");
    await el("#phone").fill("1234567890");
    await el("#location").selectOption({ index: 1 });
    await el("#lab-next").click();
    if (school) await el("#guardian").check();
    await el("#privacy").check();
    await el(".submit").click();
    await expect(el(".form-status a")).toHaveAttribute("href", /^mailto:/);
    console.log(
      "PASS workshop: gallery, story, school/college registration draft",
      width,
    );
    await page.goto("http://localhost:4173/" + (width === 1366 ? "#solutions" : ""), {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    if (width === 1366) {
      await expect(el(".ps-stage")).toHaveAttribute("data-chapter", "02");
      await page.keyboard.press("ArrowRight");
      await expect(el(".ps-heading.ps-visible")).toHaveCSS("opacity", "1");
      await page.keyboard.press("ArrowRight");
      await el(".ps-extra").click();
    }
    await el("#orbit-switch").click();
    await el(".orbit-controls button").last().click();
    await expect(el(".orbit-controls span")).toContainText("5IndShow");
    await el(".cat-row:not([inert]) .project-cover").click();
    await el(".story-plates input").check();
    await page.keyboard.press("Escape");
    if (width === 1366) {
      await page.keyboard.press("Escape");
      await el("#journey").evaluate((anchor) => anchor.scrollIntoView());
    }
    await el(".log-choices button").last().click();
    await expect(el(".studio-log a, .ps-journal a")).toHaveAttribute("href", "event/");
    await page.keyboard.press("Shift+d");
    await expect(el(".wire-readout")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    console.log("PASS main: orbit, layers, journal and wireframe", width);
    await page.close();
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
