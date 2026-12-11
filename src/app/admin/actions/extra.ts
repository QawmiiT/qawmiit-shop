"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { q, one, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, done, int, str, strOrNull, uniqueSlug } from "@/lib/admin";
import { slugify } from "@/lib/format";

/* ---------- suppliers & purchases (stock-in) ---------- */
export async function saveSupplier(form: FormData) {
  await requireAdmin("products");
  const id = int(form, "id");
  const args = [str(form, "name"), strOrNull(form, "phone"), strOrNull(form, "address"), strOrNull(form, "note")];
  if (id) await q("UPDATE suppliers SET name=$1, phone=$2, address=$3, note=$4 WHERE id=$5", [...args, id]);
  else await q("INSERT INTO suppliers(name, phone, address, note) VALUES ($1,$2,$3,$4)", args);
  done();
}

export async function deleteSupplier(form: FormData) {
  await requireAdmin("products");
  await q("DELETE FROM suppliers WHERE id=$1", [int(form, "id")]);
  done();
}

/** Records a purchase, increases stock, updates cost price and books the payment as an expense. */
export async function savePurchase(form: FormData) {
  const admin = await requireAdmin("products");
  const items = (JSON.parse(str(form, "items") || "[]") as { productId: number; variantId: number | null; qty: number; cost: number }[]).filter((i) => i.qty > 0);
  if (!items.length) return;
  const total = items.reduce((a, b) => a + b.qty * b.cost, 0);
  const paid = Math.min(total, int(form, "paid") ?? 0);
  await tx(async (c) => {
    const { rows } = await c.query<{ id: number }>(
      "INSERT INTO purchases(supplier_id, ref, total, paid, note, date, created_by) VALUES ($1,$2,$3,$4,$5,COALESCE($6::date,current_date),$7) RETURNING id",
      [int(form, "supplier_id"), strOrNull(form, "ref"), total, paid, strOrNull(form, "note"), strOrNull(form, "date"), admin.id],
    );
    for (const i of items) {
      await c.query("INSERT INTO purchase_items(purchase_id, product_id, variant_id, qty, cost) VALUES ($1,$2,$3,$4,$5)", [rows[0].id, i.productId, i.variantId, i.qty, i.cost]);
      if (i.variantId) await c.query("UPDATE product_variants SET stock = stock + $1 WHERE id=$2", [i.qty, i.variantId]);
      await c.query("UPDATE products SET stock = stock + $1, cost_price = $2, updated_at = now() WHERE id=$3", [i.qty, i.cost, i.productId]);
    }
    if (paid > 0)
      await c.query("INSERT INTO transactions(type, category, amount, note, created_by) VALUES ('expense', 'পণ্য ক্রয়', $1, $2, $3)", [paid, `Purchase #${rows[0].id}`, admin.id]);
  });
  done("products");
  redirect("/admin/purchases?saved=1");
}

export async function payPurchase(form: FormData) {
  const admin = await requireAdmin("accounts");
  const id = int(form, "id");
  const amt = int(form, "amount") ?? 0;
  if (amt <= 0) return;
  await q("UPDATE purchases SET paid = LEAST(total, paid + $1) WHERE id=$2", [amt, id]);
  await q("INSERT INTO transactions(type, category, amount, note, created_by) VALUES ('expense', 'পণ্য ক্রয়', $1, $2, $3)", [amt, `Purchase #${id} payment`, admin.id]);
  done();
}

/* ---------- blog ---------- */
export async function savePost(form: FormData) {
  await requireAdmin("website");
  const id = int(form, "id");
  const title = str(form, "title");
  const slug = await uniqueSlug("blog_posts", slugify(str(form, "slug") || title), id);
  const args = [title, slug, int(form, "category_id"), strOrNull(form, "cover"), strOrNull(form, "excerpt"), str(form, "content"), strOrNull(form, "seo_title"), strOrNull(form, "seo_desc"), bool(form, "published")];
  let pid = id;
  if (id) await q("UPDATE blog_posts SET title=$1, slug=$2, category_id=$3, cover=$4, excerpt=$5, content=$6, seo_title=$7, seo_desc=$8, published=$9, updated_at=now() WHERE id=$10", [...args, id]);
  else pid = (await one<{ id: number }>("INSERT INTO blog_posts(title, slug, category_id, cover, excerpt, content, seo_title, seo_desc, published) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id", args))!.id;
  done("blog");
  redirect(`/admin/blog/${pid}?saved=1`);
}

export async function deletePost(form: FormData) {
  await requireAdmin("website");
  await q("DELETE FROM blog_posts WHERE id=$1", [int(form, "id")]);
  done("blog");
  redirect("/admin/blog");
}

export async function saveBlogCategory(form: FormData) {
  await requireAdmin("website");
  const id = int(form, "id");
  const name = str(form, "name");
  if (id) await q("UPDATE blog_categories SET name=$1, slug=$2 WHERE id=$3", [name, slugify(str(form, "slug") || name), id]);
  else await q("INSERT INTO blog_categories(name, slug) VALUES ($1,$2)", [name, slugify(str(form, "slug") || name)]);
  done("blog");
}

export async function deleteBlogCategory(form: FormData) {
  await requireAdmin("website");
  await q("DELETE FROM blog_categories WHERE id=$1", [int(form, "id")]);
  done("blog");
}

/* ---------- profile ---------- */
export type ProfileState = { ok?: boolean; error?: string } | null;
export async function updateProfile(_: ProfileState, form: FormData): Promise<ProfileState> {
  const admin = await requireAdmin();
  const cur = await one<{ password_hash: string }>("SELECT password_hash FROM admins WHERE id=$1", [admin.id]);
  const np = str(form, "new_password");
  if (np) {
    if (!(await bcrypt.compare(str(form, "current_password"), cur!.password_hash))) return { error: "বর্তমান পাসওয়ার্ড ভুল" };
    if (np.length < 8) return { error: "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষর" };
    await q("UPDATE admins SET password_hash=$1 WHERE id=$2", [await bcrypt.hash(np, 10), admin.id]);
  }
  await q("UPDATE admins SET name=$1, email=$2 WHERE id=$3", [str(form, "name") || admin.name, strOrNull(form, "email"), admin.id]);
  done();
  return { ok: true };
}
