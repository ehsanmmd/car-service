import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { earliest, tehranClock, slotsFor } from "./app/schedule.js";

test("Independent processes racing for a single bay leave one persistent booking", async () => {
  const db = join(mkdtempSync(join(tmpdir(), "sf-")), "test.sqlite");
  const run = async (expression) => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        "import {reserve,occupancy} from './app/database.js'; console.log(JSON.stringify(" +
          expression +
          "))",
      ],
      { env: { ...process.env, SERVICEFLOW_DB: db } },
    );
    return JSON.parse(stdout);
  };
  const clock = tehranClock(Date.now());
  const { day } = earliest(clock, 1, clock.today + 1);
  const minute = slotsFor(day, clock, 1).find((s) => !s.reason).minute;
  const input = JSON.stringify({ day, minute, service: 1, slug: "parsian" });
  assert.deepEqual(await run("occupancy()"), []);
  const results = await Promise.all(
    [1, 2, 3, 4].map((id) => run("reserve('owner" + id + "'," + input + ")")),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409, 409]);
  assert.deepEqual(await run("occupancy()"), [
    { slug: "parsian", day, minute, end: minute + 30 },
  ]);
});
