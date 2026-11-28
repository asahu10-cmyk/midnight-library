import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const baseURL = process.env.QA_BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ headless: true });
let failed = false;

async function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function checkPage(page, route, name) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  const axe = await new AxeBuilder({ page }).analyze();
  const serious = axe.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
  if (overflow || serious.length) {
    failed = true;
    console.error(JSON.stringify({ route, name, overflow, violations: serious.map((item) => ({ id: item.id, help: item.help, nodes: item.nodes.map((node) => ({ target: node.target, html: node.html, summary: node.failureSummary })) })) }));
  } else console.log(`PASS axe/overflow ${route} ${name}`);
}

try {
  for (const viewport of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto(`${baseURL}/read/qa-reader-story/1`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "The Drowned Index" }).waitFor();
    await assert(await page.locator("[data-reader-chapter]").count() === 1, "Only the initial chapter should render before scroll.");
    await checkPage(page, "/read/qa-reader-story/1", viewport.name);
    await mkdir("qa/screenshots/reader", { recursive: true });
    await page.screenshot({ path: `qa/screenshots/reader/${viewport.name}-initial.png` });

    if (viewport.name === "mobile") {
      await page.getByRole("button", { name: "Type" }).click();
      await page.getByRole("button", { name: "Sepia", exact: true }).click();
      await page.locator('.reader-settings-form input[type="range"]').first().evaluate((input) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "22");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
      await assert(await page.locator(".reader-shell").getAttribute("data-reader-theme") === "sepia", "Theme should update immediately.");
      await checkPage(page, "/read/qa-reader-story/1 settings", viewport.name);
      await page.getByRole("button", { name: "Close sheet" }).click();

      await page.getByRole("button", { name: "Contents", exact: true }).click();
      await assert(await page.getByRole("dialog").getByText("The Lantern Keeper").count() === 1, "TOC should include the third chapter.");
      await page.getByRole("button", { name: /Chapter 1 The Drowned Index/ }).click();

      for (const number of [2, 3]) {
        await page.evaluate((n) => {
          const article = document.querySelector(`[data-reader-chapter="${n - 1}"]`);
          if (article) window.scrollTo(0, article.offsetTop + article.offsetHeight * 0.78);
        }, number);
        await page.locator(`[data-reader-chapter="${number}"]`).waitFor({ timeout: 10000 });
        await page.evaluate((n) => {
          const article = document.querySelector(`[data-reader-chapter="${n}"]`);
          if (article) window.scrollTo(0, article.offsetTop + 220);
        }, number);
        await page.waitForTimeout(350);
        await assert(new URL(page.url()).pathname === `/read/qa-reader-story/${number}`, `URL should track chapter ${number}.`);
        await assert(await page.title().then((title) => title.includes(["", "The Drowned Index", "A Map of Salt", "The Lantern Keeper"][number])), "Document title should track the visible chapter.");
      }
      await page.screenshot({ path: "qa/screenshots/reader/mobile-chapter-three.png" });

      await page.getByRole("button", { name: "Whispers", exact: true }).click();
      await page.getByText("A thoughtful reader note 4", { exact: false }).waitFor();
      await checkPage(page, "/read/qa-reader-story/3 comments", viewport.name);
      await page.getByRole("button", { name: "Close sheet" }).click();

      await page.getByRole("button", { name: "Type" }).click();
      await page.getByRole("button", { name: "Report this chapter" }).click();
      await page.getByLabel("Reason").selectOption("other");
      await page.getByRole("button", { name: "Send report" }).click();
      await page.getByRole("status").getByText("Sign in to report a chapter.").waitFor();

      await page.reload({ waitUntil: "networkidle" });
      await assert(await page.locator(".reader-shell").getAttribute("data-reader-theme") === "sepia", "Reader theme should survive reload.");
      await assert(await page.locator("[data-reader-text]").first().evaluate((element) => getComputedStyle(element).fontSize) === "22px", "Font size should survive reload.");
      console.log("PASS reader flow: TOC, seamless chapters, URL/title, comments, report gate, preference persistence");
    } else {
      await page.getByRole("button", { name: "Type" }).click();
      await assert(await page.getByRole("dialog").isVisible(), "Desktop settings should open in an accessible dialog.");
      await page.getByRole("button", { name: "Close sheet" }).click();
      await page.getByRole("button", { name: "Contents", exact: true }).click();
      await assert(await page.getByRole("dialog").isVisible(), "Desktop TOC should open.");
      await page.getByRole("button", { name: "Close sheet" }).click();
      console.log("PASS desktop reader controls");
    }

    if (errors.length) {
      failed = true;
      console.error(JSON.stringify({ viewport: viewport.name, consoleErrors: errors }, null, 2));
    }
    await context.close();
  }
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  await browser.close();
}

if (failed) process.exit(1);
