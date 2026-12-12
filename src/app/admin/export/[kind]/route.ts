import { getAdmin, can } from "@/lib/auth";
import { q } from "@/lib/db";

const csv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return "﻿" + [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
};

export async function GET(_: Request, { params }: RouteContext<"/admin/export/[kind]">) {
  const admin = await getAdmin();
  const { kind } = await params;
  if (!admin) return new Response("Unauthorized", { status: 401 });
  let rows: Record<string, unknown>[] = [];
  if (kind === "customers" && can(admin, "customers")) rows = await q("SELECT name, phone, email, address, total_orders, total_spent, blocked, created_at FROM customers ORDER BY id");
  else if (kind === "orders" && can(admin, "orders"))
    rows = await q(`SELECT o.order_no, o.created_at, o.name, o.phone, o.address, o.status, o.payment_method, o.subtotal, o.shipping, o.discount, o.total, o.paid, o.courier, o.courier_tracking,
      (SELECT GROUP_CONCAT(i.name || ' x' || i.qty SEPARATOR '; ') FROM order_items i WHERE i.order_id=o.id) items FROM orders o ORDER BY o.id DESC LIMIT 20000`);
  else return new Response("Forbidden", { status: 403 });
  return new Response(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${kind}.csv"` } });
}
