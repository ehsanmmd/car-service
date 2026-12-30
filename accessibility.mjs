import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [390, 1400]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
    async function scan(name) {
      const results = await page.evaluate(async () => {
        const { violations } = await axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        });
        return violations.map((v) => [
          v.id,
          v.nodes.length,
          v.nodes[0].target,
          v.nodes[0].failureSummary,
        ]);
      });
      console.log(width, name, JSON.stringify(results));
      if (results.length) process.exitCode = 1;
    }
    const open = (path) =>
      page.goto("http://localhost:3000" + path, { waitUntil: "networkidle" });
    await open("/");
    await scan("finder");
    await page.locator(".tools button").click();
    await scan("filters");
    await page.keyboard.press("Escape");
    if (width === 390) {
      await page.locator(".mobile").click();
      await scan("map");
    }
    await open("/centers/parsian");
    await scan("calendar");
    await page.locator(".slots button:enabled").first().click();
    await page.locator(".calendar button.primary").click();
    await scan("vehicle");
    await page.locator("#vehicle").fill("پژو ۲۰۶");
    await page.locator("form button[type=submit]").click();
    await page.locator("form button[type=submit]").click();
    await scan("contact errors");
    await open("/bookings");
    await scan("history");
    await page.close();
  }
} finally {
  await browser.close();
}
