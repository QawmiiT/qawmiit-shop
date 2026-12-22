import { getAdmin, can } from "@/lib/auth";
import { q, one } from "@/lib/db";

/** Latest orders for the admin's new-order alert. ?after=<id> returns only newer ones. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin || !can(admin, "orders")) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const after = Number(new URL(req.url).searchParams.get("after")) || 0;
  const mine = admin.role === "staff" ? "AND (assigned_to = $2 OR assigned_to IS NULL)" : "AND ($2 = $2)";
  if (!after) {
    const last = await one<{ id: number }>("SELECT COALESCE(MAX(id),0) id FROM orders");
    return Response.json({ last: last?.id ?? 0, orders: [] }, { headers: { "cache-control": "no-store" } });
  }
  const orders = await q<{ id: number; order_no: string; name: string; phone: string; total: number; status: string; items: string }>(
    `SELECT o.id, o.order_no, o.name, o.phone, o.total, o.status,
       (SELECT GROUP_CONCAT(CONCAT(i.name, ' x', i.qty) SEPARATOR ', ') FROM order_items i WHERE i.order_id = o.id) items
     FROM orders o WHERE o.id > $1 AND o.status <> 'trash' ${mine} ORDER BY o.id LIMIT 10`,
    [after, admin.id],
  );
  return Response.json({ last: orders.length ? orders[orders.length - 1].id : after, orders }, { headers: { "cache-control": "no-store" } });
}
