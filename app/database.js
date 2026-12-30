import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { centers, durations, offer } from "./catalog.js";
import { slotsFor, tehranClock } from "./schedule.js";

let connection;
function database() {
  if (connection) return connection;
  const file = process.env.SERVICEFLOW_DB || ".data/serviceflow.sqlite";
  mkdirSync(dirname(file), { recursive: true });
  connection = openDatabase(file);
  return connection;
}
export function openDatabase(file) {
  const db = new DatabaseSync(file);
  db.exec(`
 PRAGMA busy_timeout=4000;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS bookings(
 code TEXT PRIMARY KEY, owner TEXT NOT NULL, slug TEXT NOT NULL,
 service INTEGER NOT NULL, day INTEGER NOT NULL, minute INTEGER NOT NULL,
 end INTEGER NOT NULL, price INTEGER NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0
 );
 CREATE INDEX IF NOT EXISTS occupied ON bookings(slug,day,minute,end) WHERE cancelled=0;
 CREATE INDEX IF NOT EXISTS personal ON bookings(owner,day);
 `);
  return db;
}
export function occupancy(db = database()) {
  const { today } = tehranClock(Date.now());
  return db
    .prepare(
      "SELECT slug,day,minute,end FROM bookings WHERE cancelled=0 AND day>=? ORDER BY day,minute,slug",
    )
    .all(today)
    .map((row) => ({ ...row }));
}
export function personal(owner, db = database()) {
  return db
    .prepare(
      "SELECT code,slug,day,minute,service,price,cancelled FROM bookings WHERE owner=? ORDER BY cancelled,day,minute",
    )
    .all(owner);
}
export function reserve(owner, input, db = database()) {
  const { slug, service, day, minute } = input || {};
  const center = centers.find((c) => c.slug === slug);
  const clock = tehranClock(Date.now());
  if (
    !center?.types.includes(service) ||
    !Number.isInteger(day) ||
    day < clock.today ||
    day >= clock.today + 28 ||
    !Number.isInteger(minute)
  )
    return { status: 400 };
  const { price, seed } = offer(center, service);
  const slot = slotsFor(day, clock, seed).find((s) => s.minute === minute);
  if (!slot) return { status: 400 };
  if (slot.reason) return { status: 409 };
  const code = "SF-" + randomUUID().slice(0, 8).toUpperCase();
  const end = minute + durations[service];
  // A single SQLite write statement serializes the overlap check with insertion.
  const result = db
    .prepare(
      `INSERT INTO bookings(code,owner,slug,service,day,minute,end,price)
 SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (
 SELECT 1 FROM bookings WHERE cancelled=0 AND slug=? AND day=? AND minute<? AND end>?
 )`,
    )
    .run(
      code,
      owner,
      slug,
      service,
      day,
      minute,
      end,
      price,
      slug,
      day,
      end,
      minute,
    );
  if (result.changes) return { status: 201, code };
  const previous = db
    .prepare(
      "SELECT code FROM bookings WHERE owner=? AND slug=? AND service=? AND day=? AND minute=? AND cancelled=0",
    )
    .get(owner, slug, service, day, minute);
  return previous ? { status: 200, code: previous.code } : { status: 409 };
}
export function cancel(owner, code, db = database()) {
  const { today, minute } = tehranClock(Date.now());
  return (
    typeof code === "string" &&
    db
      .prepare(
        `UPDATE bookings SET cancelled=1 WHERE owner=? AND code=? AND cancelled=0 AND (day>? OR (day=? AND minute>?))`,
      )
      .run(owner, code, today, today, minute).changes === 1
  );
}
