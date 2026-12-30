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

import { runSnapshot } from "./app/storage.js";
import { reserve, personal, cancel } from "./app/database.js";

test("Vercel snapshots retry conflicting writes and respect booking ownership", async () => {
  let state = { rows: [] },
    writes = 0;
  const remote = {
    async load() {
      return structuredClone(state);
    },
    async save(rows, etag) {
      if (state.etag !== etag) return false;
      state = { rows, etag: String(++writes) };
      return true;
    },
  };
  const clock = tehranClock(Date.now());
  const { day } = earliest(clock, 1, clock.today + 1);
  const minute = slotsFor(day, clock, 1).find((s) => !s.reason).minute;
  const input = { slug: "parsian", service: 1, day, minute };
  const book = (owner) =>
    runSnapshot((db) => reserve(owner, input, db), remote);
  const result = await Promise.all(["a", "b", "c", "d"].map(book));
  assert.deepEqual(result.map((r) => r.status).sort(), [201, 409, 409, 409]);
  const winner = state.rows[0].owner;
  const { code } = await book(winner);
  assert.equal(writes, 1);
  assert.equal(
    await runSnapshot((db) => cancel("other", code, db), remote),
    false,
  );
  assert.equal(
    await runSnapshot((db) => cancel(winner, code, db), remote),
    true,
  );
  assert.equal((await book("other")).status, 201);
  assert.equal(
    (await runSnapshot((db) => personal(winner, db), remote))[0].cancelled,
    1,
  );
  assert.equal(writes, 3);
});
