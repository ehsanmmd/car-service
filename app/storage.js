import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { occupancy, openDatabase } from "./database.js";
const path = "serviceflow/v1/bookings.json";
const store = {
  async load() {
    const blob = await get(path, { access: "private", useCache: false });
    if (!blob) return { rows: [] };
    if (!blob.blob.etag || !blob.stream)
      throw Error("Invalid booking snapshot");
    return {
      etag: blob.blob.etag,
      rows: await new Response(blob.stream).json(),
    };
  },
  async save(rows, etag) {
    try {
      await put(path, JSON.stringify(rows), {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      // A competing writer may have created the first snapshot.
      if (!etag && (await this.load()).etag) return false;
      throw error;
    }
  },
};
// Use the same SQLite rules in each request. A stale writer must recheck
// the interval on the latest snapshot before returning a receipt.
export async function runSnapshot(operation, remote = store) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { rows, etag } = await remote.load();
    const db = openDatabase(":memory:");
    try {
      const insert = db.prepare(
        "INSERT INTO bookings(code,owner,slug,service,day,minute,end,price,cancelled) VALUES(?,?,?,?,?,?,?,?,?)",
      );
      for (const b of rows)
        insert.run(
          b.code,
          b.owner,
          b.slug,
          b.service,
          b.day,
          b.minute,
          b.end,
          b.price,
          b.cancelled,
        );
      const before = db.prepare("SELECT total_changes() AS count").get().count;
      const result = operation(db);
      if (db.prepare("SELECT total_changes() AS count").get().count === before)
        return result;
      if (await remote.save(db.prepare("SELECT * FROM bookings").all(), etag))
        return result;
    } finally {
      db.close();
    }
  }
  throw Error("Booking contention");
}
export async function withBookings(operation) {
  if (
    process.env.VERCEL === "1" ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.BLOB_STORE_ID
  )
    return runSnapshot(operation);
  return operation();
}
export async function getOccupancy() {
  try {
    return await withBookings(occupancy);
  } catch {
    return [];
  } // The client retries and marks stale data. Writes fail closed.
}
