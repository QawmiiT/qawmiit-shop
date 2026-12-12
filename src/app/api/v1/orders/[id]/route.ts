import { apiAuth, unauthorized } from "@/lib/api-auth";
import { one } from "@/lib/db";
import { orderPayload } from "@/lib/webhooks";
import { setOrderStatus } from "@/lib/order-status";
import { ORDER_STATUSES } from "@/lib/format";
import { jsonError } from "@/lib/req";

const find = (key: string) => one<{ id: number }>("SELECT id FROM orders WHERE id = $1 OR order_no = $2", [Number(key) || 0, key]);

export async function GET(req: Request, ctx: RouteContext<"/api/v1/orders/[id]">) {
  if (!(await apiAuth(req, "orders:read"))) return unauthorized();
  const o = await find((await ctx.params).id);
  return o ? Response.json({ data: await orderPayload(o.id) }) : jsonError("Not found", 404);
}

/** PATCH { "status": "confirmed" } */
export async function PATCH(req: Request, ctx: RouteContext<"/api/v1/orders/[id]">) {
  if (!(await apiAuth(req, "orders:write"))) return unauthorized();
  const o = await find((await ctx.params).id);
  if (!o) return jsonError("Not found", 404);
  const body = (await req.json().catch(() => ({}))) as { status?: string };
  if (!body.status || !(ORDER_STATUSES as readonly string[]).includes(body.status)) return jsonError(`status must be one of: ${ORDER_STATUSES.join(", ")}`);
  await setOrderStatus([o.id], body.status, null);
  return Response.json({ data: await orderPayload(o.id) });
}
