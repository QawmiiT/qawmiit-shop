"use server";
import { redirect } from "next/navigation";
import { unlink } from "fs/promises";
import path from "path";
import { q, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, done, dt, int, str, strOrNull } from "@/lib/admin";
import { SMART_TYPES, type SmartConfig, type SmartType } from "@/lib/offers";
import { normalizePhone } from "@/lib/format";
import { uploadDir } from "@/lib/uploads";

/* ---------- smart offers ---------- */
export async function saveSmartOffer(form: FormData) {
  await requireAdmin("marketing");
  const id = int(form, "id");
  const type = str(form, "type") as SmartType;
  if (!SMART_TYPES.includes(type)) throw new Error("bad type");
  const n = (k: string) => int(form, k) ?? undefined;
  const config: SmartConfig = { badge: str(form, "badge") || undefined };
  if (type === "qty")
    config.tiers = [1, 2, 3]
      .map((i) => ({ min: n(`t${i}_min`) ?? 0, type: (str(form, `t${i}_type`) === "fixed" ? "fixed" : "percent") as "fixed" | "percent", value: n(`t${i}_value`) ?? 0 }))
      .filter((t) => t.min > 0 && t.value > 0);
  if (type === "bxgy") Object.assign(config, { buy: n("buy") ?? 1, get: n("get") ?? 1, getType: str(form, "getType") === "percent" ? "percent" : "free", getValue: n("getValue") });
  if (type === "gift") {
    const gid = n("giftProductId");
    const g = gid ? await one<{ name: string }>("SELECT name FROM products WHERE id = $1", [gid]) : null;
    Object.assign(config, { minTotal: n("minTotal"), giftProductId: gid, giftQty: n("giftQty") ?? 1, giftName: g?.name });
  }
  if (type === "addon") {
    const pid = n("addonProductId");
    const ap = pid ? await one<{ name: string; price: number; sale_price: number | null; images: string[] }>("SELECT name, price, sale_price, images FROM products WHERE id = $1", [pid]) : null;
    if (!ap) throw new Error("প্রোডাক্ট বাছাই করুন");
    Object.assign(config, { addonProductId: pid, addonPrice: n("addonPrice") ?? 0, addonName: ap.name, addonImage: ap.images?.[0] ?? "", addonRegular: ap.sale_price ?? ap.price });
  }
  if (type === "free_delivery") Object.assign(config, { minTotal: n("minTotal"), minItems: n("minItems") });
  if (type === "first_order" || type === "pay_online") Object.assign(config, { type: str(form, "dtype") === "fixed" ? "fixed" : "percent", value: n("value") ?? 0, max: n("max"), minTotal: n("minTotal") });
  const args = [type, str(form, "title") || type, form.getAll("product_ids").map(Number).filter(Boolean), config, dt(form, "starts_at"), dt(form, "ends_at"), bool(form, "active")];
  if (id) await q("UPDATE offers SET type=$1, title=$2, product_ids=$3, config=$4, starts_at=$5, ends_at=$6, active=$7 WHERE id=$8", [...args, id]);
  else await q("INSERT INTO offers(type, title, product_ids, config, starts_at, ends_at, active) VALUES ($1,$2,$3,$4,$5,$6,$7)", args);
  done("offers", "products");
  redirect("/admin/smart-offers");
}

export async function deleteSmartOffer(form: FormData) {
  await requireAdmin("marketing");
  await q(`DELETE FROM offers WHERE id=$1 AND type IN ('qty','bxgy','gift','first_order','free_delivery','pay_online','addon')`, [int(form, "id")]);
  done("offers", "products");
}

export async function toggleSmartOffer(form: FormData) {
  await requireAdmin("marketing");
  await q("UPDATE offers SET active = NOT active WHERE id=$1", [int(form, "id")]);
  done("offers", "products");
}

/* ---------- product questions ---------- */
export async function answerQuestion(form: FormData) {
  const a = await requireAdmin("products");
  const id = int(form, "id");
  const status = str(form, "status") || "approved";
  await q("UPDATE product_questions SET answer=$1, status=$2, answered_by=$3, answered_at=now() WHERE id=$4", [strOrNull(form, "answer"), status, a.id, id]);
  done("products");
}

export async function addQuestion(form: FormData) {
  const a = await requireAdmin("products");
  await q("INSERT INTO product_questions(product_id, name, question, answer, status, source, answered_by, answered_at) VALUES ($1,$2,$3,$4,'approved','admin',$5,now())", [
    int(form, "product_id"), str(form, "name") || "কাস্টমার", str(form, "question"), strOrNull(form, "answer"), a.id,
  ]);
  done("products");
}

export async function deleteQuestion(form: FormData) {
  await requireAdmin("products");
  await q("DELETE FROM product_questions WHERE id=$1", [int(form, "id")]);
  done("products");
}

/* ---------- CRM leads ---------- */
export async function addLead(form: FormData) {
  const a = await requireAdmin("orders");
  const phone = normalizePhone(str(form, "phone"));
  if (!phone) throw new Error("সঠিক মোবাইল নম্বর দিন");
  await q("INSERT INTO crm_leads(name, phone, source, note, assigned_to, next_at, status) VALUES ($1,$2,$3,$4,$5,$6,'new')", [
    strOrNull(form, "name"), phone, str(form, "source") || "manual", strOrNull(form, "note"), int(form, "assigned_to") ?? a.id, dt(form, "next_at"),
  ]);
  done();
}

export async function logLeadCall(form: FormData) {
  const a = await requireAdmin("orders");
  const id = int(form, "id");
  const outcome = str(form, "outcome");
  const status = outcome === "ordered" ? "won" : outcome === "not_interested" || outcome === "wrong_number" ? "lost" : outcome === "callback" ? "follow_up" : "called";
  await q("UPDATE crm_leads SET status=$1, last_outcome=$2, calls=calls+1, last_called_at=now(), next_at=$3, note=COALESCE($4, note) WHERE id=$5", [
    status, outcome, outcome === "callback" ? dt(form, "next_at") : null, strOrNull(form, "note"), id,
  ]);
  await q("INSERT INTO crm_activity(lead_id, admin_id, outcome, note) VALUES ($1,$2,$3,$4)", [id, a.id, outcome, strOrNull(form, "note")]);
  done();
}

export async function assignLead(form: FormData) {
  await requireAdmin("orders");
  await q("UPDATE crm_leads SET assigned_to=$1 WHERE id=$2", [int(form, "assigned_to"), int(form, "id")]);
  done();
}

/** Pull unconverted incomplete checkouts (last 7 days) into the CRM, split round-robin among active staff. */
export async function importIncompleteLeads() {
  await requireAdmin("orders");
  const staff = await q<{ id: number }>("SELECT id FROM admins WHERE active ORDER BY id");
  const rows = await q<{ name: string | null; phone: string; total: number }>(
    `SELECT name, phone, max(total) total FROM incomplete_orders
     WHERE status <> 'converted' AND created_at > now() - INTERVAL 7 DAY AND phone IS NOT NULL
       AND phone NOT IN (SELECT phone FROM crm_leads) AND phone NOT IN (SELECT phone FROM orders WHERE created_at > now() - INTERVAL 7 DAY)
     GROUP BY phone, name LIMIT 500`,
  );
  let i = 0;
  for (const r of rows) {
    await q("INSERT INTO crm_leads(name, phone, source, note, assigned_to, status) VALUES ($1,$2,'incomplete',$3,$4,'new')", [
      r.name, r.phone, `অসম্পূর্ণ অর্ডার ৳${r.total}`, staff.length ? staff[i++ % staff.length].id : null,
    ]);
  }
  done();
  redirect(`/admin/crm?imported=${rows.length}`);
}

/* ---------- form messages ---------- */
export async function setMessageStatus(form: FormData) {
  await requireAdmin("customers");
  await q("UPDATE form_messages SET status=$1 WHERE id=$2", [str(form, "status"), int(form, "id")]);
  done();
}

/* ---------- media library ---------- */
export async function deleteMedia(form: FormData) {
  await requireAdmin("products");
  const name = path.basename(str(form, "name"));
  if (!name || name.startsWith(".")) return;
  await unlink(path.join(uploadDir(), name)).catch(() => {});
  done();
}

/* ---------- bulk price / stock ---------- */
export async function bulkSaveProducts(form: FormData) {
  await requireAdmin("products");
  const ids = form.getAll("id").map(Number).filter(Boolean);
  for (const id of ids) {
    const price = int(form, `price_${id}`);
    if (price == null) continue;
    await q("UPDATE products SET price=$1, sale_price=$2, stock=$3, active=$4, updated_at=now() WHERE id=$5", [
      price, int(form, `sale_${id}`), int(form, `stock_${id}`) ?? 0, bool(form, `active_${id}`), id,
    ]);
  }
  done("products");
}

/** Percent change on the selected products' prices (e.g. -10 for 10% off sale price). */
export async function bulkAdjustPrices(form: FormData) {
  await requireAdmin("products");
  const ids = form.getAll("pick").map(Number).filter(Boolean);
  const pct = Number(str(form, "pct")) || 0;
  const field = str(form, "field") === "sale" ? "sale" : "price";
  if (!ids.length || !pct) return;
  if (field === "price") await q("UPDATE products SET price = GREATEST(0, ROUND(price * (100 + $1) / 100)), updated_at=now() WHERE id IN ($2)", [pct, ids]);
  else await q("UPDATE products SET sale_price = GREATEST(0, ROUND(price * (100 + $1) / 100)), updated_at=now() WHERE id IN ($2)", [pct, ids]);
  done("products");
}

/* ---------- bulk descriptions ---------- */
export async function bulkApplyDescription(form: FormData) {
  await requireAdmin("products");
  const field = str(form, "field") === "short_desc" ? "short_desc" : "description";
  const text = str(form, "text");
  const mode = str(form, "mode"); // replace | append | prepend
  const cat = int(form, "category_id");
  const ids = form.getAll("pick").map(Number).filter(Boolean);
  const where = ids.length ? "id IN ($2)" : cat ? "category_id = $2" : "1=1";
  const arg = ids.length ? ids : cat ?? 0;
  const expr = mode === "append" ? `CONCAT(COALESCE(${field},''), '\\n\\n', $1)` : mode === "prepend" ? `CONCAT($1, '\\n\\n', COALESCE(${field},''))` : "$1";
  // {name} and {price} fill per product
  await q(`UPDATE products SET ${field} = REPLACE(REPLACE(${expr}, '{name}', name), '{price}', COALESCE(sale_price, price)), updated_at=now() WHERE ${where}`, [text, arg]);
  const n = await one<{ n: number }>(`SELECT count(*) n FROM products WHERE ${where}`, [text, arg]);
  done("products");
  redirect(`/admin/bulk-descriptions?applied=${n?.n ?? 0}`);
}
