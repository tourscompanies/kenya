// Run with Playwright and Chromium installed:
// node scripts/compare-home.cjs https://your-preview.example
// eslint-disable-next-line @typescript-eslint/no-require-imports -- support standalone CommonJS runners
const { chromium } = require("playwright");
const targets = [new URL(process.argv[2]).href, "https://boltsandnuts.com/"];

async function compare() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (let run = 1; run <= 3; run++) {
      for (const url of targets) {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2,
        });
        try {
          await page.addInitScript(() => {
            window.lastPaint = null;
            new PerformanceObserver(list => {
              window.lastPaint = list.getEntries().at(-1).startTime;
            }).observe({ type: "largest-contentful-paint", buffered: true });
          });
          const response = await page.goto(url, { timeout: 20000 });
          if (!response?.ok()) throw Error('HTTP ' + response?.status());
          await page.waitForTimeout(3000);
          const timing = await page.evaluate(() => {
            const nav = performance.getEntriesByType("navigation")[0];
            return { title: document.title, ttfbMs: Math.round(nav.responseStart),
              lcpMs: window.lastPaint === null ? null : Math.round(window.lastPaint) };
          });
          console.log({ run, url, ...timing });
        } catch (error) {
          console.error(url, error.message);
          process.exitCode = 1;
          continue;
        } finally {
          await page.close();
        }
      }
      if (process.exitCode) break;
    }
  } finally {
    await browser.close();
  }
}
compare().catch(error => { console.error(error); process.exitCode = 1; });
