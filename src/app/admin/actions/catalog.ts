"use server";
import { redirect } from "next/navigation";
import { q, one, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, done, int, list, str, strOrNull, uniqueSlug } from "@/lib/admin";
import { slugify } from "@/lib/format";

export async function saveProduct(form: FormData) {
  await requireAdmin("products");
  const id = int(form, "id");
  const name = str(form, "name");
  const slug = await uniqueSlug("products", slugify(str(form, "slug") || name), id);
  const vals = [
    name, slug, strOrNull(form, "sku"), int(form, "category_id"), int(form, "brand_id"), strOrNull(form, "short_desc"), strOrNull(form, "description"),
    int(form, "price") ?? 0, int(form, "sale_price"), int(form, "cost_price"), int(form, "stock") ?? 0, int(form, "low_stock_alert") ?? 5,
    list(form, "images"), strOrNull(form, "video_url"), list(form, "tags"), bool(form, "is_digital"), bool(form, "featured"), bool(form, "active"),
    bool(form, "free_shipping"), strOrNull(form, "seo_title"), strOrNull(form, "seo_desc"),
  ];
  const variants = str(form, "variants")
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p[0]);
  const pid = await tx(async (c) => {
    let pid = id;
    if (id) {
      await c.query(
        `UPDATE products SET name=$1, slug=$2, sku=$3, category_id=$4, brand_id=$5, short_desc=$6, description=$7, price=$8, sale_price=$9,
          cost_price=$10, stock=$11, low_stock_alert=$12, images=$13, video_url=$14, tags=$15, is_digital=$16, featured=$17, active=$18,
          free_shipping=$19, seo_title=$20, seo_desc=$21, updated_at=now() WHERE id=$22`,
        [...vals, id],
      );
    } else {
      const r = await c.query<{ id: number }>(
        `INSERT INTO products(name, slug, sku, category_id, brand_id, short_desc, description, price, sale_price, cost_price, stock, low_stock_alert,
          images, video_url, tags, is_digital, featured, active, free_shipping, seo_title, seo_desc)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) RETURNING id`,
        vals,
      );
      pid = r.rows[0].id;
    }
    // Variants: "Name | price | sale price | stock | sku" one per line. Existing ones are matched by name.
    const existing = (await c.query<{ id: number; name: string }>("SELECT id, name FROM product_variants WHERE product_id=$1", [pid])).rows;
    const keep: number[] = [];
    for (const [vname, price, sale, stock, sku] of variants) {
      const ex = existing.find((e) => e.name === vname);
      const args = [price ? Number(price) : null, sale ? Number(sale) : null, Number(stock || 0), sku || null];
      if (ex) {
        await c.query("UPDATE product_variants SET price=$1, sale_price=$2, stock=$3, sku=$4 WHERE id=$5", [...args, ex.id]);
        keep.push(ex.id);
      } else {
        const r = await c.query<{ id: number }>("INSERT INTO product_variants(product_id, name, price, sale_price, stock, sku) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [pid, vname, ...args]);
        keep.push(r.rows[0].id);
      }
    }
    await c.query("DELETE FROM product_variants WHERE product_id=$1 AND NOT (id = ANY($2))", [pid, keep]);
    if (variants.length) await c.query("UPDATE products SET stock = (SELECT COALESCE(sum(stock),0) FROM product_variants WHERE product_id=$1) WHERE id=$1", [pid]);
    return pid;
  });
  done("products", `product-${slug}`);
  redirect(`/admin/products/${pid}?saved=1`);
}

export async function deleteProduct(form: FormData) {
  await requireAdmin("products");
  await q("DELETE FROM products WHERE id=$1", [int(form, "id")]);
  done("products");
  redirect("/admin/products");
}

export async function duplicateProduct(form: FormData) {
  await requireAdmin("products");
  const id = int(form, "id");
  const r = await one<{ id: number }>(
    `INSERT INTO products(name, slug, sku, category_id, brand_id, short_desc, description, price, sale_price, cost_price, stock, images, tags, active)
     SELECT name || ' (copy)', slug || '-' || floor(random()*100000)::int, sku, category_id, brand_id, short_desc, description, price, sale_price, cost_price, stock, images, tags, false
     FROM products WHERE id=$1 RETURNING id`,
    [id],
  );
  done("products");
  redirect(`/admin/products/${r!.id}`);
}

export async function quickStock(form: FormData) {
  await requireAdmin("products");
  const vid = int(form, "variant_id");
  if (vid) {
    await q("UPDATE product_variants SET stock=$1 WHERE id=$2", [int(form, "stock") ?? 0, vid]);
    await q("UPDATE products p SET stock=(SELECT COALESCE(sum(stock),0) FROM product_variants WHERE product_id=p.id) WHERE id=(SELECT product_id FROM product_variants WHERE id=$1)", [vid]);
  } else {
    await q("UPDATE products SET stock=$1, price=COALESCE($3, price), sale_price=$4 WHERE id=$2", [int(form, "stock") ?? 0, int(form, "id"), int(form, "price"), int(form, "sale_price")]);
  }
  done("products");
}

export async function saveCategory(form: FormData) {
  await requireAdmin("products");
  const id = int(form, "id");
  const name = str(form, "name");
  const args = [name, await uniqueSlug("categories", slugify(str(form, "slug") || name), id), int(form, "parent_id"), strOrNull(form, "image"), int(form, "sort") ?? 0, bool(form, "active")];
  if (id) await q("UPDATE categories SET name=$1, slug=$2, parent_id=$3, image=$4, sort=$5, active=$6 WHERE id=$7", [...args, id]);
  else await q("INSERT INTO categories(name, slug, parent_id, image, sort, active) VALUES ($1,$2,$3,$4,$5,$6)", args);
  done("categories", "products");
}

export async function deleteCategory(form: FormData) {
  await requireAdmin("products");
  await q("DELETE FROM categories WHERE id=$1", [int(form, "id")]);
  done("categories", "products");
}

export async function saveBrand(form: FormData) {
  await requireAdmin("products");
  const id = int(form, "id");
  const name = str(form, "name");
  const args = [name, slugify(str(form, "slug") || name), strOrNull(form, "logo")];
  if (id) await q("UPDATE brands SET name=$1, slug=$2, logo=$3 WHERE id=$4", [...args, id]);
  else await q("INSERT INTO brands(name, slug, logo) VALUES ($1,$2,$3)", args);
  done("products");
}

export async function deleteBrand(form: FormData) {
  await requireAdmin("products");
  await q("DELETE FROM brands WHERE id=$1", [int(form, "id")]);
  done("products");
}

export async function moderateReview(form: FormData) {
  await requireAdmin("products");
  const id = int(form, "id");
  if (str(form, "op") === "delete") await q("DELETE FROM reviews WHERE id=$1", [id]);
  else await q("UPDATE reviews SET approved = NOT approved WHERE id=$1", [id]);
  done("products");
}
