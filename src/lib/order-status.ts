import "server-only";
import { after } from "next/server";
import { tx } from "./db";
import { loadSettings } from "./settings";
import { notifyStatus } from "./orders";
import { sendWebhook } from "./webhooks";
import { ORDER_STATUSES, RESTOCK_STATUSES } from "./format";

const RESTOCK = RESTOCK_STATUSES;

export async function setOrderStatus(ids: number[], status: string, adminId: number | null) {
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) throw new Error("Invalid status");
  await tx(async (c) => {
    for (const id of ids) {
      const { rows } = await c.query<{ status: string }>("SELECT status FROM orders WHERE id=$1 FOR UPDATE", [id]);
      const prev = rows[0]?.status;
      if (!prev || prev === status) continue;
      const items = (await c.query<{ product_id: number; variant_id: number | null; qty: number }>("SELECT product_id, variant_id, qty FROM order_items WHERE order_id=$1", [id])).rows;
      const sign = RESTOCK.includes(status) && !RESTOCK.includes(prev) ? 1 : !RESTOCK.includes(status) && RESTOCK.includes(prev) ? -1 : 0;
      if (sign)
        for (const it of items) {
          await c.query("UPDATE products SET stock = stock + IF(track_inventory, $1, 0), sold = sold - $1 WHERE id=$2", [sign * it.qty, it.product_id]);
          if (it.variant_id) await c.query("UPDATE product_variants SET stock = stock + $1 WHERE id=$2", [sign * it.qty, it.variant_id]);
        }
      await c.query(
        `UPDATE orders SET status=$1, updated_at=now(),
           paid = CASE WHEN $1='delivered' AND payment_method='cod' THEN total ELSE paid END,
           payment_status = CASE WHEN $1='delivered' THEN 'paid' ELSE payment_status END
         WHERE id=$2`,
        [status, id],
      );
      await c.query("INSERT INTO order_logs(order_id, admin_id, action, note) VALUES ($1,$2,'status',$3)", [id, adminId, `${prev} → ${status}`]);
    }
  });
  const s = await loadSettings();
  after(async () => {
    for (const id of ids) {
      await notifyStatus(s, id, status);
      await sendWebhook(s, "order.status", { id, status });
    }
  });
}

