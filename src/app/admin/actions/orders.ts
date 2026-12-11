"use server";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { q, one, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { done, int, str } from "@/lib/admin";
import { loadSettings } from "@/lib/settings";
import { bookCourier, courierStatus } from "@/lib/integrations/couriers";
import { createOrder, notifyStatus, OrderError, type OrderInputT } from "@/lib/orders";
import { fraudReport } from "@/lib/fraud";
import { ORDER_STATUSES } from "@/lib/format";

const RESTOCK = ["cancelled", "returned"];

async function setStatus(ids: number[], status: string, adminId: number | null) {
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
          await c.query("UPDATE products SET stock = stock + $1, sold = sold - $1 WHERE id=$2", [sign * it.qty, it.product_id]);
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
    for (const id of ids) await notifyStatus(s, id, status);
  });
}

export async function changeStatus(form: FormData) {
  const admin = await requireAdmin("orders");
  await setStatus([int(form, "id")!], str(form, "status"), admin.id);
  done("products");
}

export async function bulkAction(form: FormData) {
  const admin = await requireAdmin("orders");
  const ids = form.getAll("ids").map(Number).filter(Boolean);
  const action = str(form, "action");
  if (!ids.length) return;
  if (action === "print") redirect(`/admin/invoices?ids=${ids.join(",")}`);
  if (action.startsWith("courier:")) {
    await bookMany(ids, action.slice(8), admin.id);
  } else if (action.startsWith("assign:")) {
    await q("UPDATE orders SET assigned_to=$1 WHERE id = ANY($2)", [Number(action.slice(7)) || null, ids]);
  } else {
    await setStatus(ids, action, admin.id);
  }
  done("products");
}

async function bookMany(ids: number[], courier: string, adminId: number) {
  const s = await loadSettings();
  const errors: string[] = [];
  for (const id of ids) {
    const o = await one<{ order_no: string; name: string; phone: string; address: string; total: number; paid: number; note: string | null; courier_consignment: string | null; n: number }>(
      "SELECT order_no, name, phone, address, total, paid, note, courier_consignment, (SELECT sum(qty)::int FROM order_items WHERE order_id=o.id) n FROM orders o WHERE id=$1",
      [id],
    );
    if (!o || o.courier_consignment) continue;
    const r = await bookCourier(s, courier, { invoice: o.order_no, name: o.name, phone: o.phone, address: o.address, cod: Math.max(0, o.total - o.paid), note: o.note, itemCount: o.n || 1 });
    if (r.ok) {
      await q("UPDATE orders SET courier=$1, courier_consignment=$2, courier_tracking=$3, courier_status=$4, status='shipped', updated_at=now() WHERE id=$5", [courier, r.consignment, r.tracking, r.status, id]);
      await q("INSERT INTO order_logs(order_id, admin_id, action, note) VALUES ($1,$2,'courier',$3)", [id, adminId, `${courier}: ${r.tracking}`]);
      after(() => notifyStatus(s, id, "shipped"));
    } else {
      errors.push(`#${o.order_no}: ${r.error}`);
      await q("INSERT INTO order_logs(order_id, admin_id, action, note) VALUES ($1,$2,'courier_error',$3)", [id, adminId, r.error]);
    }
  }
  return errors;
}

export async function sendToCourier(form: FormData) {
  const admin = await requireAdmin("orders");
  await bookMany([int(form, "id")!], str(form, "courier"), admin.id);
  done();
}

export async function syncCourierStatus() {
  await requireAdmin("orders");
  const s = await loadSettings();
  const rows = await q<{ id: number; courier: string; courier_consignment: string }>(
    "SELECT id, courier, courier_consignment FROM orders WHERE status='shipped' AND courier_consignment IS NOT NULL ORDER BY id DESC LIMIT 100",
  );
  for (const r of rows) {
    const st = await courierStatus(s, r.courier, r.courier_consignment);
    if (!st) continue;
    await q("UPDATE orders SET courier_status=$1 WHERE id=$2", [st, r.id]);
    if (st === "delivered") await setStatus([r.id], "delivered", null);
    if (st === "cancelled") await setStatus([r.id], "returned", null);
  }
  done("products");
}

export async function saveOrderInfo(form: FormData) {
  const admin = await requireAdmin("orders");
  const id = int(form, "id");
  await q(
    "UPDATE orders SET name=$1, phone=$2, address=$3, admin_note=$4, assigned_to=$5, shipping=$6, discount=$7, paid=$8, total=subtotal+$6-$7, updated_at=now() WHERE id=$9",
    [str(form, "name"), str(form, "phone"), str(form, "address"), str(form, "admin_note") || null, int(form, "assigned_to"), int(form, "shipping") ?? 0, int(form, "discount") ?? 0, int(form, "paid") ?? 0, id],
  );
  await q("INSERT INTO order_logs(order_id, admin_id, action) VALUES ($1,$2,'edited')", [id, admin.id]);
  done();
}

export async function checkFraud(phone: string) {
  await requireAdmin("orders");
  const s = await loadSettings();
  return fraudReport(phone, s.fraud.minSuccessRate);
}

export type ManualOrderState = { error?: string; orderNo?: string } | null;

/** Used by both "new manual order" and POS. */
export async function adminCreateOrder(_: ManualOrderState, form: FormData): Promise<ManualOrderState> {
  const source = str(form, "source") === "pos" ? "pos" : "manual";
  const admin = await requireAdmin(source === "pos" ? "pos" : "orders");
  try {
    const items = JSON.parse(str(form, "items") || "[]") as OrderInputT["items"];
    const r = await createOrder(
      {
        name: str(form, "name") || "Walk-in Customer",
        phone: str(form, "phone"),
        address: str(form, "address") || (source === "pos" ? "Shop" : ""),
        note: str(form, "note"),
        trx: "",
        email: "",
        zoneId: int(form, "zoneId"),
        paymentMethod: (str(form, "paymentMethod") || "cod") as OrderInputT["paymentMethod"],
        coupon: str(form, "coupon") || undefined,
        items,
      },
      { source, adminId: admin.id, skipFraud: true, status: source === "pos" ? "delivered" : "confirmed" },
    );
    done("products");
    return { orderNo: r.orderNo };
  } catch (e) {
    return { error: e instanceof OrderError ? e.message : (e as Error).message };
  }
}

export async function incompleteAction(form: FormData) {
  await requireAdmin("incomplete");
  const id = int(form, "id");
  const op = str(form, "op");
  if (op === "delete") await q("DELETE FROM incomplete_orders WHERE id=$1", [id]);
  else await q("UPDATE incomplete_orders SET status=$1, note=COALESCE(NULLIF($2,''), note), updated_at=now() WHERE id=$3", [op, str(form, "note"), id]);
  done();
}

export async function convertIncomplete(form: FormData) {
  const admin = await requireAdmin("incomplete");
  const inc = await one<{ id: number; name: string; phone: string; address: string; cart: { productId: number; variantId?: number | null; qty: number }[] }>(
    "SELECT * FROM incomplete_orders WHERE id=$1",
    [int(form, "id")],
  );
  if (!inc) return;
  const r = await createOrder(
    {
      name: inc.name || "Customer",
      phone: inc.phone,
      address: str(form, "address") || inc.address || "N/A",
      note: "",
      trx: "",
      email: "",
      zoneId: int(form, "zoneId"),
      paymentMethod: "cod",
      items: inc.cart.map((c) => ({ productId: c.productId, variantId: c.variantId ?? null, qty: c.qty })),
    },
    { source: "manual", adminId: admin.id, skipFraud: true, status: "confirmed" },
  );
  await q("UPDATE incomplete_orders SET status='converted', note=$1 WHERE id=$2", [`Order #${r.orderNo}`, inc.id]);
  done("products");
}
