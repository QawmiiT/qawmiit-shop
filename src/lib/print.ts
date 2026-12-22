import { q } from "./db";
import type { Settings } from "./settings";
import { sfReader } from "./storefront";
import type { InvOrder } from "@/components/common/invoice";
import type { PDoc, PStore, VDoc } from "@/components/print/kit";

/** Store details printed on every template. Logo/company from Storefront › Invoice win over the store profile. */
export function printStore(s: Pick<Settings, "store" | "sf">): PStore {
  const sf = sfReader(s.sf);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return {
    name: sf.str("invoice", "company") || s.store.name,
    phone: s.store.phone,
    address: s.store.address,
    logo: sf.str("invoice", "logo") || s.store.logo,
    website: sf.str("invoice", "website") || site,
    email: s.store.email,
  };
}

type Row = { order_id: number; name: string; variant_name: string | null; price: number; qty: number; total: number; sku: string | null; image: string | null; weight: number | null; regular: number | null };

export async function orderDocs(orders: InvOrder[], s: Pick<Settings, "store" | "sf">): Promise<PDoc[]> {
  if (!orders.length) return [];
  const rows = await q<Row>(
    `SELECT i.order_id, i.name, i.variant_name, i.price, i.qty, i.total, COALESCE(v.sku, p.sku) AS sku, JSON_UNQUOTE(JSON_EXTRACT(p.images, '$[0]')) AS image, p.weight, p.price AS regular
     FROM order_items i LEFT JOIN products p ON p.id = i.product_id LEFT JOIN product_variants v ON v.id = i.variant_id
     WHERE i.order_id IN ($1) ORDER BY i.id`,
    [orders.map((o) => o.id)],
  );
  const store = printStore(s);
  return orders.map((o) => ({
    store,
    no: o.order_no,
    date: String(o.created_at),
    customer: { name: o.name, phone: o.phone, address: [o.address, o.district].filter(Boolean).join(", ") },
    courier: o.courier ? o.courier.charAt(0).toUpperCase() + o.courier.slice(1) : "",
    parcel: o.courier_tracking || "",
    items: rows.filter((r) => r.order_id === o.id).map((r) => ({ name: r.name, variant: r.variant_name, sku: r.sku, qty: r.qty, price: r.price, total: r.total, image: r.image, weight: r.weight != null ? Number(r.weight) : null, regular: r.regular })),
    subtotal: o.subtotal,
    shipping: o.shipping,
    discount: o.discount,
    advance: o.paid,
    due: o.total - o.paid,
    note: o.note || "",
    shipNote: o.admin_note || "",
    payment: o.payment_method,
  }));
}

export async function voucherDoc(id: number, s: Pick<Settings, "store" | "sf">): Promise<VDoc | null> {
  const [p] = await q<{ id: number; ref: string | null; total: number; paid: number; note: string | null; date: string; sname: string | null; sphone: string | null; saddress: string | null }>(
    "SELECT p.id, p.ref, p.total, p.paid, p.note, p.date, s.name sname, s.phone sphone, s.address saddress FROM purchases p LEFT JOIN suppliers s ON s.id = p.supplier_id WHERE p.id = $1",
    [id],
  );
  if (!p) return null;
  const items = await q<{ name: string | null; vname: string | null; sku: string | null; qty: number; cost: number }>(
    "SELECT pr.name, v.name vname, COALESCE(v.sku, pr.sku) sku, i.qty, i.cost FROM purchase_items i LEFT JOIN products pr ON pr.id = i.product_id LEFT JOIN product_variants v ON v.id = i.variant_id WHERE i.purchase_id = $1 ORDER BY i.id",
    [id],
  );
  return {
    store: printStore(s),
    no: p.ref || `PV-${p.id}`,
    date: String(p.date),
    supplier: { name: p.sname || "", phone: p.sphone || "", address: p.saddress || "" },
    items: items.map((i) => ({ name: (i.name || "পণ্য") + (i.vname ? ` - ${i.vname}` : ""), sku: i.sku, qty: i.qty, received: i.qty, returned: 0, cost: i.cost, total: i.qty * i.cost })),
    total: p.total,
    paid: p.paid,
    due: p.total - p.paid,
    note: p.note || "",
    status: "Received",
  };
}
