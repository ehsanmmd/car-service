import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (let width of [1400, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(3500);
    await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
    await page.screenshot({ path: "/tmp/s" + width + ".png" });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    let cards = page.locator("article");
    assert.equal(await cards.count(), 8);
    await page.locator("input[type=search]").fill("ونک");
    assert.equal(await cards.count(), 1);
    assert.equal(await page.locator(".pin").count(), 1);
    await page.locator(".photo button").click();
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("nav button").nth(1).click();
    assert.equal(await cards.count(), 1);
    await page.locator("nav button").first().click();
    await page.locator(".services button").nth(2).click();
    assert.equal(await cards.count(), 2);
    if (width < 930) await page.locator(".mobile").click();
    await page.locator(".pin").first().click();
    assert.equal(await page.locator(".slots b").count(), 3);
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
