import { apiAuth, unauthorized } from "@/lib/api-auth";
import { q } from "@/lib/db";
import { createOrder, OrderError, OrderInput } from "@/lib/orders";
import { orderPayload } from "@/lib/webhooks";
import { clientIp, jsonError } from "@/lib/req";

/** GET /api/v1/orders?status=&since=ISO&limit=50 — newest first. */
export async function GET(req: Request) {
  if (!(await apiAuth(req, "orders:read"))) return unauthorized();
  const u = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Number(u.searchParams.get("limit")) || 50));
  const status = u.searchParams.get("status");
  const since = u.searchParams.get("since");
  const ids = await q<{ id: number }>(
    `SELECT id FROM orders WHERE ($1 IS NULL OR status = $1) AND ($2 IS NULL OR created_at >= $2) ORDER BY id DESC LIMIT ${limit}`,
    [status, since],
  );
  return Response.json({ data: await Promise.all(ids.map((r) => orderPayload(r.id))) });
}

/** POST /api/v1/orders — same body as the storefront checkout. */
export async function POST(req: Request) {
  if (!(await apiAuth(req, "orders:write"))) return unauthorized();
  const parsed = OrderInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid body");
  try {
    const r = await createOrder(parsed.data, { ip: clientIp(req), ua: "api", source: "manual" });
    return Response.json({ data: await orderPayload(r.id) }, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError) return jsonError(e.message);
    console.error(e);
    return jsonError("Server error", 500);
  }
}
