import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const url = "http://localhost:3000";
const runs = [];
try {
  for (const width of [390, 1400])
    for (let run = 1; run <= 3; run++) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 100,
        downloadThroughput: 250000,
        uploadThroughput: 125000,
      });
      await page.addInitScript(() => {
        window.stats = { lcp: 0, cls: 0 };
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) window.stats.lcp = e.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries())
            if (!e.hadRecentInput) window.stats.cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1800);
      const result = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const resources = performance.getEntriesByType("resource");
        return {
          ...window.stats,
          fcp: performance.getEntriesByName("first-contentful-paint")[0]
            .startTime,
          bytes: resources.reduce(
            (sum, r) => sum + r.transferSize,
            nav.transferSize,
          ),
          requests: resources.length + 1,
          images: resources.filter((r) => r.name.endsWith(".webp")).length,
        };
      });
      console.log(width, run, result);
      runs.push({ width, run, ...result });
      await page.close();
    }
  writeFileSync(
    process.argv[2] || "reports/current.json",
    JSON.stringify({ chromium: browser.version(), runs }, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
