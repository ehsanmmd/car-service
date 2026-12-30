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
    await page.waitForURL("**/centers/almas?service=2");
    await page.locator(".slots b").first().waitFor();
    assert.equal(await page.locator(".slots b").count(), 3);
    await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
    await page.locator(".services button").nth(6).click();
    const price = await cards.first().locator("footer b").innerText();
    const time = await cards.first().locator(".time b").innerText();
    await cards.first().locator("a.primary").click();
    await page.waitForURL("**/centers/parsian?service=6");
    await page.locator(".estimate").waitFor();
    assert.equal(
      await page.locator(".estimate strong").innerText(),
      price + " تومان",
    );
    assert.ok(
      time.includes(await page.locator(".slots b").first().innerText()),
    );
    await page.locator(".option").first().click();
    await page.waitForURL("**/centers/parsian?service=1");
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(
      await page.locator(".estimate strong").innerText(),
      "۳۵۰٬۰۰۰ تومان",
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    await page.screenshot({
      path: "/tmp/details" + width + ".png",
      fullPage: true,
    });
    await page.locator(".back").click();
    await page.waitForURL("http://localhost:3000/");
    console.log(width, "passed");
  }
  const noJS = await browser.newPage({ javaScriptEnabled: false });
  await noJS.goto("http://localhost:3000/centers/karen?service=99");
  assert.match(await noJS.title(), /کارن/);
  assert.match(await noJS.locator("h1").innerText(), /کارن/);
  assert.match(
    await noJS.locator(".option[aria-current]").innerText(),
    /لاستیک/,
  );
  const missing = await noJS.goto("http://localhost:3000/centers/unknown");
  assert.equal(missing.status(), 404);
  console.log("Server rendering and missing center passed");
} finally {
  await browser.close();
}
