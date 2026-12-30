import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { tehranClock, dateParts, slotsFor, earliest } from "./app/schedule.js";
const before = tehranClock(Date.parse("2025-03-20T20:29Z"));
const after = tehranClock(Date.parse("2025-03-20T20:30Z"));
assert.equal(after.today, before.today + 1);
assert.equal(after.minute, 0);
assert.equal(dateParts(before.today).month, "اسفند");
assert.equal(dateParts(after.today).month, "فروردین");
assert.equal(dateParts(after.today).day, "۱");
for (let seed = 1; seed < 60; seed++) {
  assert.ok(earliest(before, seed).day > before.today);
  const slots = slotsFor(after.today, { ...after, minute: 690 }, seed);
  assert.ok(slots.slice(0, 3).every((s) => s.reason));
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (let width of [1400, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    // Keep the application tests independent of external network availability.
    await page.route("https://www.google.com/maps?**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<main>Map</main>" }),
    );

    await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
    await page.screenshot({ path: "/tmp/s" + width + ".png" });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(".skip:focus").count(), 1);
    await page.keyboard.press("Enter");
    await page.locator("main:focus").waitFor();
    if (width < 930) {
      const toggle = page.locator(".mobile");
      await toggle.click();
      const frame = page.locator(".mapCanvas iframe");
      await frame.waitFor();
      assert.ok((await toggle.boundingBox()).y < (await frame.boundingBox()).y);
      await toggle.click();
    }
    await context.setOffline(true);
    await page.locator(".connection").waitFor();
    await page.locator("input[type=search]").fill("ونک");
    assert.equal(await page.locator("article").count(), 1);
    await page.locator("input[type=search]").fill("");
    await context.setOffline(false);
    await page.locator(".connection").waitFor({ state: "hidden" });
    let cards = page.locator("article");
    assert.equal(await cards.count(), 8);
    await page.locator("input[type=search]").fill("ونک");
    assert.equal(await cards.count(), 1);
    assert.equal(await page.locator(".mapPicker option").count(), 1);
    if (width < 930)
      assert.equal(await page.locator(".mapCanvas iframe").count(), 0);
    await page.locator(".locateCenter").click();
    const map = page.locator(".mapCanvas iframe");
    await map.waitFor();
    const location = new URL(await map.getAttribute("src"));
    assert.equal(location.origin, "https://www.google.com");
    assert.equal(location.searchParams.get("q"), "35.7571,51.4029");
    assert.equal(location.searchParams.get("output"), "embed");
    assert.ok(
      await page.getByRole("button", { name: "مرکز بعدی" }).isDisabled(),
    );
    if (width < 930) await page.locator(".mobile").click();
    await page.locator(".photo button").click();
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("nav button").nth(1).click();
    assert.equal(await cards.count(), 1);
    await page.locator("nav button").first().click();
    await page.locator(".services button").nth(2).click();
    assert.equal(await cards.count(), 2);
    if (width < 930) await page.locator(".mobile").click();
    await page.getByRole("button", { name: "مرکز بعدی" }).click();
    assert.equal(
      await page.locator(".mapPicker select").inputValue(),
      "nilgoon",
    );
    await page.locator(".mapPicker select").selectOption("almas");
    assert.match(await map.getAttribute("src"), /35\.7733,51\.374/);
    assert.equal(
      await page.locator(".mapSummary a.primary").getAttribute("href"),
      "/centers/almas?service=2",
    );
    await page.locator(".mapSummary a.primary").click();
    await page.waitForURL("**/centers/almas?service=2");
    await page.locator(".slots button:enabled").first().waitFor();
    assert.equal(await page.locator(".slots button").count(), 10);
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
      time.includes(
        await page.locator(".slots button:enabled").first().innerText(),
      ),
    );
    const free = page.locator(".slots button:enabled").first();
    await free.click();
    await page.locator(".choice").waitFor();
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
    await page.locator(".dates").waitFor();
    assert.equal(await page.locator(".choice").count(), 0);
    assert.equal(await page.locator(".dates button").count(), 7);
    const next = page.getByRole("button", { name: "هفته بعد" });
    const prev = page.getByRole("button", { name: "هفته قبل" });
    assert.ok(await prev.isDisabled());
    for (let i = 0; i < 3; i++) await next.click();
    assert.ok(await next.isDisabled());
    await prev.click();
    await free.click();
    await page.locator(".choice").waitFor();
    await page
      .locator('.dates button:enabled[aria-pressed="false"]')
      .first()
      .click();
    assert.equal(await page.locator(".choice").count(), 0);
    assert.ok((await page.locator(".slots button:disabled").count()) > 0);
    await free.focus();
    await page.keyboard.press("Enter");
    await page.locator(".choice").waitFor();
    await page.screenshot({
      path: "/tmp/details" + width + ".png",
      fullPage: true,
    });
    const book = page.getByRole("button", { name: "ادامه رزرو" });
    const modal = page.getByRole("dialog");
    const submit = modal.locator("button[type=submit]");
    const selectedTime = await free.innerText();
    await book.click();
    await submit.click();
    assert.equal(await modal.getByRole("alert").count(), 1);
    await modal.locator("#vehicle").fill("پژو ۲۰۶");
    await submit.click();
    await modal.locator("#name").fill("سارا احمدی");
    await modal.locator("#phone").fill("۱۲۳");
    await submit.click();
    assert.equal(await modal.getByRole("alert").count(), 1);
    await modal.locator("#phone").fill("۰۹۱۲۳۴۵۶۷۸۹");
    await submit.click();
    assert.ok((await modal.innerText()).includes("09123456789"));
    const back = modal.getByText("مرحله قبل");
    await back.click();
    await back.click();
    assert.equal(await modal.locator("#vehicle").inputValue(), "پژو ۲۰۶");
    await modal.locator("#vehicle").fill("پژو ۲۰۷");
    await submit.click();
    await submit.click();
    assert.ok((await modal.innerText()).includes("پژو ۲۰۷"));
    assert.ok((await modal.innerText()).includes(selectedTime));
    await page.screenshot({ path: "/tmp/review" + width + ".png" });
    const selectedDate = await page
      .locator(".dates [aria-pressed=true]")
      .getAttribute("aria-label");
    // Lose the mobile response after commit. On desktop fail before the write.
    let intercepted = false;
    await page.route("**/api/bookings", async (route) => {
      if (route.request().method() !== "POST" || intercepted)
        return route.continue();
      intercepted = true;
      if (width === 390) {
        const response = await route.fetch();
        assert.equal(response.status(), 201);
      }
      await route.abort("failed");
    });
    await submit.click();
    if (width === 1400) {
      await modal.getByRole("alert").waitFor();
      assert.ok((await modal.innerText()).includes("پژو ۲۰۷"));
      await modal.getByText("تلاش مجدد", { exact: true }).click();
    }
    const code = await modal.locator("b[dir=ltr]").innerText();
    assert.ok(intercepted);
    assert.equal(
      (
        await (
          await context.request.get("http://localhost:3000/api/bookings")
        ).json()
      ).mine.length,
      1,
    );
    assert.match(code, /^SF-[0-9A-F]{8}$/);
    await page.screenshot({ path: "/tmp/receipt" + width + ".png" });
    assert.ok(await modal.evaluate((d) => d.scrollWidth === d.clientWidth));
    assert.doesNotMatch(
      await page.evaluate(() => JSON.stringify(sessionStorage)),
      /09123456789|سارا|پژو/,
    );
    await modal.getByText("پایان").click();
    await page.reload({ waitUntil: "networkidle" });
    await next.click();
    await next.click();
    await page
      .getByRole("button", { name: selectedDate.trim(), exact: true })
      .click();
    const slot = page.locator(".slots").getByText(selectedTime);
    assert.ok(await slot.isDisabled());
    const history = await page.context().newPage();
    await history.goto("http://localhost:3000/bookings");
    await history.getByText(code).waitFor();
    await history.reload({ waitUntil: "networkidle" });
    await history.getByText(code).waitFor();
    await history.screenshot({ path: "/tmp/history" + width + ".png" });
    await history.getByText("لغو رزرو", { exact: true }).click();
    await history.getByText("تأیید لغو").click();
    await history.getByText("لغو شده").waitFor();
    await history.close();
    await page.bringToFront();
    await page.waitForFunction(
      (label) =>
        Array.from(document.querySelectorAll(".slots button")).some(
          (b) => b.innerText === label && !b.disabled,
        ),
      selectedTime,
      { timeout: 7000 },
    );
    await page.locator(".back").click();
    await page.waitForURL("http://localhost:3000/");
    await context.close();
    console.log(width, "passed");
  }
  const url = "http://localhost:3000/api/bookings";
  const clients = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  await Promise.all(clients.map((c) => c.request.get(url)));
  const clock = tehranClock(Date.now());
  let day = clock.today + 1;
  while (slotsFor(day, clock, 5)[0].reason || slotsFor(day, clock, 1)[1].reason)
    day++;
  const data = { slug: "parsian", service: 5, day, minute: 630 };
  const race = await Promise.all(
    clients.map((c) => c.request.post(url, { data })),
  );
  assert.deepEqual(race.map((r) => r.status()).sort(), [201, 409]);
  const winner = race.findIndex((r) => r.status() === 201);
  const owner = clients[winner].request,
    other = clients[1 - winner].request;
  const { code } = await race[winner].json();
  assert.equal((await (await owner.post(url, { data })).json()).code, code);
  assert.deepEqual((await (await other.get(url)).json()).mine, []);
  assert.equal((await other.delete(url, { data: { code } })).status(), 404);
  const overlap = { ...data, service: 1, minute: 660 };
  assert.equal((await other.post(url, { data: overlap })).status(), 409);
  assert.equal((await owner.delete(url, { data: { code } })).status(), 200);
  const retry = await other.post(url, { data: overlap });
  assert.equal(retry.status(), 201);
  assert.equal(
    (await other.delete(url, { data: await retry.json() })).status(),
    200,
  );
  for (const invalid of [
    { service: 2 },
    { day: clock.today - 1 },
    { day: clock.today + 28 },
    { minute: 631 },
  ])
    assert.equal(
      (await owner.post(url, { data: { ...data, ...invalid } })).status(),
      400,
    );
  console.log(
    "Concurrent booking, overlap, ownership, validation and cancellation passed",
  );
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
