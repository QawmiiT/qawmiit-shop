"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, done, dt, int, list, saveSectionFromForm, str, strOrNull, uniqueSlug } from "@/lib/admin";
import { loadSettings, saveSettingsSection, type Settings } from "@/lib/settings";
import { normalizePhone, slugify } from "@/lib/format";
import { sendSms } from "@/lib/integrations/messaging";

/* ---------- customers & fraud ---------- */
export async function toggleCustomerBlock(form: FormData) {
  await requireAdmin("customers");
  await q("UPDATE customers SET blocked = NOT blocked WHERE id=$1", [int(form, "id")]);
  done();
}
export async function saveCustomerNote(form: FormData) {
  await requireAdmin("customers");
  await q("UPDATE customers SET note=$1 WHERE id=$2", [strOrNull(form, "note"), int(form, "id")]);
  done();
}
export async function addBlock(form: FormData) {
  await requireAdmin("fraud");
  const type = str(form, "type") === "ip" ? "ip" : "phone";
  const value = type === "phone" ? normalizePhone(str(form, "value")) : str(form, "value");
  if (!value) return;
  await q("INSERT INTO blocklist(type, value, reason) VALUES ($1,$2,$3) ON DUPLICATE KEY UPDATE reason = reason", [type, value, strOrNull(form, "reason")]);
  if (type === "phone") await q("UPDATE customers SET blocked=true WHERE phone=$1", [value]);
  done();
}
export async function removeBlock(form: FormData) {
  await requireAdmin("fraud");
  const r = await q<{ type: string; value: string }>("DELETE FROM blocklist WHERE id=$1 RETURNING type, value", [int(form, "id")]);
  if (r[0]?.type === "phone") await q("UPDATE customers SET blocked=false WHERE phone=$1", [r[0].value]);
  done();
}

/* ---------- coupons ---------- */
export async function saveCoupon(form: FormData) {
  await requireAdmin("marketing");
  const id = int(form, "id");
  const args = [
    str(form, "code").toUpperCase(), str(form, "type") === "percent" ? "percent" : "fixed", int(form, "value") ?? 0, int(form, "min_order") ?? 0,
    int(form, "max_discount"), int(form, "usage_limit"), int(form, "per_phone_limit"), bool(form, "free_shipping"), dt(form, "starts_at"), dt(form, "ends_at"), bool(form, "active"),
  ];
  if (id) await q("UPDATE coupons SET code=$1, type=$2, value=$3, min_order=$4, max_discount=$5, usage_limit=$6, per_phone_limit=$7, free_shipping=$8, starts_at=$9, ends_at=$10, active=$11 WHERE id=$12", [...args, id]);
  else await q("INSERT INTO coupons(code, type, value, min_order, max_discount, usage_limit, per_phone_limit, free_shipping, starts_at, ends_at, active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)", args);
  done();
}
export async function deleteCoupon(form: FormData) {
  await requireAdmin("marketing");
  await q("DELETE FROM coupons WHERE id=$1", [int(form, "id")]);
  done();
}

/* ---------- offers (flash / combo / bulk) ---------- */
export async function saveOffer(form: FormData) {
  await requireAdmin("marketing");
  const id = int(form, "id");
  const title = str(form, "title");
  const args = [
    str(form, "type"), title, str(form, "type") === "combo" ? slugify(title) + "-" + Date.now().toString(36) : null,
    form.getAll("product_ids").map(Number).filter(Boolean), str(form, "discount_type") || "percent", int(form, "discount_value") ?? 0,
    int(form, "combo_price"), dt(form, "starts_at"), dt(form, "ends_at"), bool(form, "active"),
    { banner: list(form, "banner")[0] ?? "", link: str(form, "link"), serial: int(form, "serial") ?? undefined },
  ];
  if (id) await q("UPDATE offers SET type=$1, title=$2, product_ids=$4, discount_type=$5, discount_value=$6, combo_price=$7, starts_at=$8, ends_at=$9, active=$10, config=$11 WHERE id=$12", [...args, id]);
  else await q("INSERT INTO offers(type, title, slug, product_ids, discount_type, discount_value, combo_price, starts_at, ends_at, active, config) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)", args);
  done("offers", "products");
}
export async function deleteOffer(form: FormData) {
  await requireAdmin("marketing");
  await q("DELETE FROM offers WHERE id=$1", [int(form, "id")]);
  done("offers", "products");
}

/* ---------- landing pages ---------- */
export async function saveLanding(form: FormData) {
  await requireAdmin("marketing");
  const id = int(form, "id");
  const title = str(form, "title");
  const slug = await uniqueSlug("landing_pages", slugify(str(form, "slug") || title), id);
  let blocks: unknown[] = [];
  try {
    blocks = JSON.parse(str(form, "blocks") || "[]");
  } catch {}
  const args = [title, slug, int(form, "product_id"), JSON.stringify(blocks), strOrNull(form, "theme_color"), bool(form, "active")];
  let lid = id;
  if (id) await q("UPDATE landing_pages SET title=$1, slug=$2, product_id=$3, blocks=$4, theme_color=$5, active=$6, footer_products=$7 WHERE id=$8", [...args, bool(form, "footer_products"), id]);
  else lid = (await q<{ id: number }>("INSERT INTO landing_pages(title, slug, product_id, blocks, theme_color, active, footer_products) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id", [...args, bool(form, "footer_products")]))[0].id;
  done("landing", `landing-${slug}`);
  redirect(`/admin/landing/${lid}?saved=1`);
}
export async function deleteLanding(form: FormData) {
  await requireAdmin("marketing");
  await q("DELETE FROM landing_pages WHERE id=$1", [int(form, "id")]);
  done("landing");
  redirect("/admin/landing");
}

/* ---------- website ---------- */
export async function saveBanner(form: FormData) {
  await requireAdmin("website");
  const id = int(form, "id");
  const args = [strOrNull(form, "title"), strOrNull(form, "subtitle"), str(form, "image"), strOrNull(form, "link"), str(form, "position") || "hero", int(form, "sort") ?? 0, bool(form, "active")];
  if (id) await q("UPDATE banners SET title=$1, subtitle=$2, image=$3, link=$4, position=$5, sort=$6, active=$7 WHERE id=$8", [...args, id]);
  else await q("INSERT INTO banners(title, subtitle, image, link, position, sort, active) VALUES ($1,$2,$3,$4,$5,$6,$7)", args);
  done("banners");
}
export async function deleteBanner(form: FormData) {
  await requireAdmin("website");
  await q("DELETE FROM banners WHERE id=$1", [int(form, "id")]);
  done("banners");
}
export async function savePage(form: FormData) {
  await requireAdmin("website");
  const id = int(form, "id");
  const title = str(form, "title");
  const args = [title, await uniqueSlug("pages", slugify(str(form, "slug") || title), id), str(form, "content"), bool(form, "show_in_footer"), bool(form, "active")];
  if (id) await q("UPDATE pages SET title=$1, slug=$2, content=$3, show_in_footer=$4, active=$5 WHERE id=$6", [...args, id]);
  else await q("INSERT INTO pages(title, slug, content, show_in_footer, active) VALUES ($1,$2,$3,$4,$5)", args);
  done("pages");
}
export async function deletePage(form: FormData) {
  await requireAdmin("website");
  await q("DELETE FROM pages WHERE id=$1", [int(form, "id")]);
  done("pages");
}
export async function saveZone(form: FormData) {
  await requireAdmin("settings");
  const id = int(form, "id");
  const args = [str(form, "name"), int(form, "charge") ?? 0, int(form, "sort") ?? 0, bool(form, "active"), int(form, "w_half"), int(form, "w_one"), int(form, "w_two"), int(form, "w_extra")];
  if (id) await q("UPDATE shipping_zones SET name=$1, charge=$2, sort=$3, active=$4, w_half=$5, w_one=$6, w_two=$7, w_extra=$8 WHERE id=$9", [...args, id]);
  else await q("INSERT INTO shipping_zones(name, charge, sort, active, w_half, w_one, w_two, w_extra) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", args);
  done("shipping");
}
export async function deleteZone(form: FormData) {
  await requireAdmin("settings");
  await q("DELETE FROM shipping_zones WHERE id=$1", [int(form, "id")]);
  done("shipping");
}

/** Saves one or more settings sections. Hidden input "sections" lists them; "perm" picks the permission. */
export async function saveSettings(form: FormData) {
  const perm = str(form, "perm") || "settings";
  await requireAdmin(perm);
  // A non-settings permission may only save the sections its own pages use.
  const allowed: Record<string, string[]> = {
    orders: ["autocall"], employees: ["backend"], accounts: ["vat"], marketing: ["discounts", "marketing", "seo", "sms"], website: ["sf", "store", "theme", "seo", "popup"],
  };
  for (const s of list(form, "sections")) {
    if (perm !== "settings" && !allowed[perm]?.includes(s)) await requireAdmin("settings");
    await saveSectionFromForm(s as keyof Settings, form);
  }
}

/* ---------- SMS campaign ---------- */
export async function sendCampaign(form: FormData) {
  await requireAdmin("marketing");
  const s = await loadSettings();
  const msg = str(form, "message");
  const audience = str(form, "audience");
  const extra = list(form, "phones").map((p) => normalizePhone(p)).filter(Boolean) as string[];
  const rows =
    audience === "all" ? await q<{ phone: string }>("SELECT phone FROM customers WHERE NOT blocked") :
    audience === "delivered" ? await q<{ phone: string }>("SELECT DISTINCT phone FROM orders WHERE status='delivered'") :
    audience === "incomplete" ? await q<{ phone: string }>("SELECT DISTINCT phone FROM incomplete_orders WHERE status IN ('new','called')") : [];
  const phones = [...new Set([...rows.map((r) => r.phone), ...extra])].slice(0, 5000);
  for (const p of phones) await sendSms(s, p, msg);
  done();
}

/* ---------- accounts & targets ---------- */
export async function addTransaction(form: FormData) {
  const admin = await requireAdmin("accounts");
  await q("INSERT INTO transactions(type, category, amount, note, date, created_by) VALUES ($1,$2,$3,$4,COALESCE($5, current_date),$6)", [
    str(form, "type") === "income" ? "income" : "expense", str(form, "category") || "Other", int(form, "amount") ?? 0, strOrNull(form, "note"), strOrNull(form, "date"), admin.id,
  ]);
  done();
}
export async function deleteTransaction(form: FormData) {
  await requireAdmin("accounts");
  await q("DELETE FROM transactions WHERE id=$1", [int(form, "id")]);
  done();
}
export async function saveTarget(form: FormData) {
  await requireAdmin("reports");
  await q("INSERT INTO targets(month, sales_target, order_target) VALUES ($1,$2,$3) ON DUPLICATE KEY UPDATE sales_target=VALUES(sales_target), order_target=VALUES(order_target)", [
    str(form, "month"), int(form, "sales_target") ?? 0, int(form, "order_target") ?? 0,
  ]);
  done();
}

/* ---------- employees ---------- */
export async function saveEmployee(form: FormData) {
  const me = await requireAdmin("employees");
  const id = int(form, "id");
  const role = ["owner", "manager", "staff"].includes(str(form, "role")) ? str(form, "role") : "staff";
  if (role === "owner" && me.role !== "owner") throw new Error("শুধু Owner আরেকজন Owner বানাতে পারবে");
  const phone = normalizePhone(str(form, "phone")) || str(form, "phone");
  const perms = form.getAll("permissions").map(String);
  const pw = str(form, "password");
  const extra = [strOrNull(form, "designation"), list(form, "photo")[0] ?? null, Math.max(0, int(form, "commission") ?? 0)];
  if (id) {
    await q("UPDATE admins SET name=$1, phone=$2, email=$3, role=$4, permissions=$5, active=$6, designation=$7, photo=$8, commission=$9 WHERE id=$10", [str(form, "name"), phone, strOrNull(form, "email"), role, perms, bool(form, "active"), ...extra, id]);
    if (pw) await q("UPDATE admins SET password_hash=$1 WHERE id=$2", [await bcrypt.hash(pw, 10), id]);
  } else {
    if (pw.length < 6) throw new Error("পাসওয়ার্ড কমপক্ষে ৬ অক্ষর");
    await q("INSERT INTO admins(name, phone, email, password_hash, role, permissions, active, designation, photo, commission) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [str(form, "name"), phone, strOrNull(form, "email"), await bcrypt.hash(pw, 10), role, perms, bool(form, "active"), ...extra]);
  }
  done();
}
export async function deleteEmployee(form: FormData) {
  const me = await requireAdmin("employees");
  if (int(form, "id") === me.id) return;
  await q("UPDATE admins SET active=false WHERE id=$1 AND role <> 'owner'", [int(form, "id")]);
  done();
}

/** Landing page list: use a landing page as the site's home page (slug), or "" for the normal home page. */
export async function setLandingHome(slug: string) {
  await requireAdmin("marketing");
  const sf = (await loadSettings()).sf as Record<string, Record<string, unknown>>;
  await saveSettingsSection("sf", { ...sf, home: { ...sf.home, landingHome: slug } });
  done("settings", "landing");
}
