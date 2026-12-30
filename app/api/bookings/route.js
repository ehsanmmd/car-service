import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { occupancy, personal, reserve, cancel } from "../../database";

function reply(req, fn) {
  const session = req.cookies.get("sf_session")?.value;
  const owner = session || randomUUID();
  const { status = 200, ...body } = fn(owner);
  const res = NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
  if (!session)
    res.cookies.set("sf_session", owner, {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 60,
    });
  return res;
}
export function GET(req) {
  return reply(req, (owner) => ({ busy: occupancy(), mine: personal(owner) }));
}
async function mutate(req, fn) {
  if (
    req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const input = await req.json().catch(() => null);
  return reply(req, (owner) => fn(owner, input));
}
export function POST(req) {
  return mutate(req, reserve);
}
export function DELETE(req) {
  return mutate(req, (owner, input) => ({
    status: cancel(owner, input?.code) ? 200 : 404,
  }));
}
