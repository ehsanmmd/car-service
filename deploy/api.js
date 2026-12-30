import { centers, offer, durations } from "../app/catalog.js";
import { slotsFor, tehranClock } from "../app/schedule.js";
export async function occupancy(db) {
  const { today } = tehranClock(Date.now());
  return (
    await db
      .prepare(
        "SELECT slug,day,minute,end FROM bookings WHERE cancelled=0 AND day>=?",
      )
      .bind(today)
      .all()
  ).results;
}
export async function api(req, db, owner) {
  const json = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!owner) return json({}, 401);
  if (req.method === "GET") {
    const mine = (
      await db
        .prepare(
          "SELECT code,slug,day,minute,service,price,cancelled FROM bookings WHERE owner=? ORDER BY cancelled,day,minute",
        )
        .bind(owner)
        .all()
    ).results;
    return json({ mine, busy: await occupancy(db) });
  }
  if (
    req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return json({}, 403);
  const input = await req.json().catch(() => null);
  if (!input) return json({}, 400);
  const clock = tehranClock(Date.now());
  if (req.method === "DELETE") {
    if (typeof input.code !== "string") return json({}, 400);
    const result = await db
      .prepare(
        "UPDATE bookings SET cancelled=1 WHERE owner=? AND code=? AND cancelled=0 AND (day>? OR (day=? AND minute>?))",
      )
      .bind(owner, input.code, clock.today, clock.today, clock.minute)
      .run();
    return json({}, result.meta.changes ? 200 : 404);
  }
  if (req.method !== "POST") return json({}, 405);
  const { day, minute, slug, service } = input;
  const center = centers.find((c) => c.slug === slug);
  if (
    !center?.types.includes(service) ||
    !Number.isInteger(day) ||
    day < clock.today ||
    day >= clock.today + 28
  )
    return json({}, 400);
  const { seed, price } = offer(center, service);
  const slot = slotsFor(day, clock, seed).find((s) => s.minute === minute);
  if (!slot) return json({}, 400);
  if (slot.reason) return json({}, 409);
  const end = minute + durations[service],
    code = "SF-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const result = await db
    .prepare(
      `INSERT INTO bookings(code,owner,slug,service,day,minute,end,price)
 SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE cancelled=0 AND slug=? AND day=? AND minute<? AND end>?)`,
    )
    .bind(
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
    )
    .run();
  if (result.meta.changes) return json({ code }, 201);
  const old = await db
    .prepare(
      "SELECT code FROM bookings WHERE owner=? AND day=? AND minute=? AND service=? AND slug=? AND cancelled=0",
    )
    .bind(owner, day, minute, service, slug)
    .first();
  return old ? json(old) : json({}, 409);
}
