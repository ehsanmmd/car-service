import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "../dist/server/index.js";
import { tehranClock, slotsFor, earliest } from "../app/schedule.js";
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync("dist/drizzle/0000_bookings.sql", "utf8"));
const DB = {
  prepare(sql) {
    const s = sqlite.prepare(sql);
    return {
      bind(...v) {
        return {
          all: () => ({ results: s.all(...v) }),
          first: () => s.get(...v),
          run: () => ({ meta: s.run(...v) }),
        };
      },
    };
  },
};
function call(path, method = "GET", body, user = "tester") {
  return worker.fetch(
    new Request("https://demo.invalid" + path, {
      method,
      headers: {
        "oai-authenticated-user-id": user,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    }),
    { DB },
  );
}
for (const path of [
  "/",
  "/centers/parsian?service=6",
  "/bookings",
  "/app.js",
  "/app.css",
  "/thumb/p2.webp",
  "/font.woff2",
]) {
  const res = await call(path);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(text.length > 400);
  if (path.startsWith("/centers")) assert.match(text, /پارسیان/);
}
assert.equal((await call("/centers/nope")).status, 404);
const api = "/api/bookings";
const clock = tehranClock(Date.now());
const { day } = earliest(clock, 1, clock.today + 1);
const input = {
  day,
  minute: slotsFor(day, clock, 1).find((s) => !s.reason).minute,
  service: 1,
  slug: "parsian",
};
const receipt = await call(api, "POST", input);
assert.equal(receipt.status, 201);
const data = await receipt.json();
assert.equal((await call(api, "POST", input, "second")).status, 409);
assert.deepEqual(await (await call(api, "POST", input)).json(), data);
assert.equal((await (await call(api)).json()).mine.length, 1);
assert.equal((await call(api, "DELETE", data, "second")).status, 404);
assert.equal((await call(api, "DELETE", data)).status, 200);
assert.equal((await (await call(api)).json()).busy.length, 0);
console.log(
  "Worker rendering, assets, session isolation, replay, conflict and cancellation passed",
);
