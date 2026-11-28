import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const baseURL = process.env.QA_BASE_URL ?? "http://localhost:3000";
const storageState = process.env.QA_STORAGE_STATE;
const screenshotRoot = process.env.QA_SCREENSHOT_DIR ?? "qa/screenshots";
const routes = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["/design"];
const viewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

async function main() {
  const browser = await chromium.launch({ headless: true });
  let failed = false;

  for (const route of routes) {
    const slug = route === "/" ? "home" : route.replace(/^\//, "").replaceAll("/", "-");
    for (const viewport of viewports) {
      await mkdir(`${screenshotRoot}/${slug}`, { recursive: true });
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        ...(storageState ? { storageState } : {}),
      });
      const page = await context.newPage();
      const consoleErrors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") consoleErrors.push(message.text());
      });

      await page.goto(`${baseURL}${route}`, { waitUntil: "networkidle" });
      await page.addStyleTag({
        content: "nextjs-portal { display: none !important; }",
      });
      await page.screenshot({
        path: `${screenshotRoot}/${slug}/${viewport.name}.png`,
        fullPage: true,
      });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      const axe = await new AxeBuilder({ page }).analyze();
      const serious = axe.violations.filter(
        (violation) => violation.impact === "serious" || violation.impact === "critical",
      );

      if (overflow || consoleErrors.length || serious.length) {
        failed = true;
        console.error(JSON.stringify({
          route,
          viewport: viewport.name,
          overflow,
          consoleErrors,
          seriousViolations: serious.map(({ id, impact, help }) => ({ id, impact, help })),
        }, null, 2));
      } else {
        console.log(`PASS ${route} @ ${viewport.name}`);
      }
      await context.close();
    }
  }

  await mkdir(screenshotRoot, { recursive: true });
  await browser.close();
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
