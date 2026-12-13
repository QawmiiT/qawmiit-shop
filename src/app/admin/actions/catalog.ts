"use server";
import { redirect } from "next/navigation";
import { q, one, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, done, int, list, str, strOrNull, uniqueSlug } from "@/lib/admin";
import { slugify } from "@/lib/format";

/** Sale price from a Flat / % discount, else the typed offer price. */
function salePrice(form: FormData, price: number) {
  const type = str(form, "discount_type");
  const val = int(form, "discount_value");
  if (type && val && val > 0) return Math.max(0, type === "percent" ? Math.round(price * (1 - Math.min(val, 100) / 100)) : price - val);
  return int(form, "sale_price");
}

const PRODUCT_COLS = [
  "name", "slug", "sku", "category_id", "brand_id", "short_desc", "description", "price", "sale_price", "cost_price", "stock", "low_stock_alert",
  "images", "video_url", "tags", "is_digital", "featured", "active", "free_shipping", "seo_title", "seo_desc",
  "unit", "weight", "item_condition", "availability", "preorder_note", "extra_categories", "video_position", "discount_type", "discount_value",
  "delivery_type", "offers", "hot_deal", "special_deal", "is_latest", "track_inventory", "advance_type", "advance_value",
];

const pick = (v: string, ok: string[], d: string) => (ok.includes(v) ? v : d);

export async function saveProduct(form: FormData) {
  const id = int(form, "id");
  await requireAdmin(id ? "products:edit" : "products:add");
  const name = str(form, "name");
  const slug = await uniqueSlug("products", slugify(str(form, "slug") || name), id);
  const price = int(form, "price") ?? 0;
  const catId = int(form, "category_id");
  const delivery = pick(str(form, "delivery_type"), ["zone", "free", "weight"], "zone");
  const extraCats = form.getAll("extra_categories").map(Number).filter((n) => n && n !== catId);
  const vals = [
    name, slug, strOrNull(form, "sku"), catId, int(form, "brand_id"), strOrNull(form, "short_desc"), strOrNull(form, "description"),
    price, salePrice(form, price), int(form, "cost_price"), int(form, "stock") ?? 0, int(form, "low_stock_alert") ?? 5,
    list(form, "images"), strOrNull(form, "video_url"), list(form, "tags"), bool(form, "is_digital"), bool(form, "featured"), bool(form, "active"),
    delivery === "free", strOrNull(form, "seo_title"), strOrNull(form, "seo_desc"),
    strOrNull(form, "unit"), Number(str(form, "weight")) || null, pick(str(form, "item_condition"), ["new", "used", "refurbished"], "new"),
    pick(str(form, "availability"), ["auto", "in_stock", "out_of_stock", "pre_order"], "auto"),
    strOrNull(form, "preorder_note"), extraCats, pick(str(form, "video_position"), ["gallery", "first", "last"], "last"),
    pick(str(form, "discount_type"), ["flat", "percent"], "") || null, int(form, "discount_value"),
    delivery, [1, 2, 3].map((n) => str(form, `offer${n}`)).filter(Boolean), bool(form, "hot_deal"), bool(form, "special_deal"), bool(form, "is_latest"),
    !form.has("track_inventory:present") || bool(form, "track_inventory"),
    pick(str(form, "advance_type"), ["flat", "percent"], "") || null, int(form, "advance_value"),
  ];
  const variants = str(form, "variants")
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p[0]);
  const pid = await tx(async (c) => {
    let pid = id;
    if (id) {
      await c.query(`UPDATE products SET ${PRODUCT_COLS.map((k, i) => `${k}=$${i + 1}`).join(", ")}, updated_at=now() WHERE id=$${PRODUCT_COLS.length + 1}`, [...vals, id]);
    } else {
      const r = await c.query<{ id: number }>(
        `INSERT INTO products(${PRODUCT_COLS.join(", ")}) VALUES (${PRODUCT_COLS.map((_, i) => `$${i + 1}`).join(",")}) RETURNING id`,
        vals,
      );
      pid = r.rows[0].id;
    }
    // Variants: "Name | price | sale price | stock | sku" one per line. Existing ones are matched by name.
    const existing = (await c.query<{ id: number; name: string }>("SELECT id, name FROM product_variants WHERE product_id=$1", [pid])).rows;
    const keep: number[] = [];
    for (const [vname, vprice, sale, stock, sku] of variants) {
      const ex = existing.find((e) => e.name === vname);
      const args = [vprice ? Number(vprice) : null, sale ? Number(sale) : null, Number(stock || 0), sku || null];
      if (ex) {
        await c.query("UPDATE product_variants SET price=$1, sale_price=$2, stock=$3, sku=$4 WHERE id=$5", [...args, ex.id]);
        keep.push(ex.id);
      } else {
        const r = await c.query<{ id: number }>("INSERT INTO product_variants(product_id, name, price, sale_price, stock, sku) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [pid, vname, ...args]);
        keep.push(r.rows[0].id);
      }
    }
    await c.query("DELETE FROM product_variants WHERE product_id=$1 AND NOT (id IN ($2))", [pid, keep]);
    if (variants.length) await c.query("UPDATE products SET stock = (SELECT COALESCE(sum(stock),0) FROM product_variants WHERE product_id=$1) WHERE id=$1", [pid]);
    return pid;
  });
  done("products", `product-${slug}`);
  redirect(`/admin/products/${pid}?saved=1`);
}

export async function deleteProduct(form: FormData) {
  await requireAdmin("products:delete");
  await q("DELETE FROM products WHERE id=$1", [int(form, "id")]);
  done("products");
  redirect("/admin/products");
}

/** Copies a product (all fields and variants) as a hidden draft. */
export async function duplicateProduct(form: FormData) {
  const id = await copyProduct(int(form, "id"));
  redirect(`/admin/products/${id}`);
}

async function copyProduct(id: number | null) {
  await requireAdmin("products:add");
  const cols = PRODUCT_COLS.filter((c) => !["name", "slug", "active"].includes(c)).join(", ");
  const newId = await tx(async (c) => {
    const r = await c.query<{ id: number }>(
      `INSERT INTO products(name, slug, active, ${cols})
       SELECT CONCAT(name, ' (copy)'), CONCAT(slug, '-', FLOOR(RAND()*1000000)), false, ${cols} FROM products WHERE id=$1 RETURNING id`,
      [id],
    );
    const nid = r.rows[0].id;
    await c.query("INSERT INTO product_variants(product_id, name, price, sale_price, stock, sku) SELECT $1, name, price, sale_price, stock, sku FROM product_variants WHERE product_id=$2", [nid, id]);
    return nid;
  });
  done("products");
  return newId;
}

/** Product list: copy a row and stay on the list. */
export async function duplicateFromList(id: number) {
  await copyProduct(id);
}

/** Product list: inline price / offer price edit. */
export async function quickPrice(id: number, form: FormData) {
  await requireAdmin("products:edit");
  const price = int(form, "price");
  if (price == null) return;
  const sale = int(form, "sale_price");
  await q("UPDATE products SET price=$1, sale_price=$2, discount_type=NULL, discount_value=NULL, updated_at=now() WHERE id=$3", [price, sale && sale < price ? sale : null, id]);
  done("products");
}

const FLAGS = ["hot_deal", "special_deal", "is_latest", "track_inventory", "active", "featured"];
/** Product list: toggle a tag / switch. */
export async function toggleProductFlag(id: number, flag: string) {
  await requireAdmin("products:edit");
  if (!FLAGS.includes(flag)) return;
  await q(`UPDATE products SET ${flag} = NOT ${flag}, updated_at=now() WHERE id=$1`, [id]);
  done("products");
}

export async function quickStock(form: FormData) {
  await requireAdmin("products:edit");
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
  await requireAdmin("products:edit");
  const id = int(form, "id");
  const name = str(form, "name");
  const args = [name, await uniqueSlug("categories", slugify(str(form, "slug") || name), id), int(form, "parent_id"), strOrNull(form, "image"), int(form, "sort") ?? 0, bool(form, "active")];
  if (id) await q("UPDATE categories SET name=$1, slug=$2, parent_id=$3, image=$4, sort=$5, active=$6 WHERE id=$7", [...args, id]);
  else await q("INSERT INTO categories(name, slug, parent_id, image, sort, active) VALUES ($1,$2,$3,$4,$5,$6)", args);
  done("categories", "products");
}

export async function deleteCategory(form: FormData) {
  await requireAdmin("products:delete");
  await q("DELETE FROM categories WHERE id=$1", [int(form, "id")]);
  done("categories", "products");
}

export async function saveBrand(form: FormData) {
  await requireAdmin("products:edit");
  const id = int(form, "id");
  const name = str(form, "name");
  const args = [name, slugify(str(form, "slug") || name), strOrNull(form, "logo")];
  if (id) await q("UPDATE brands SET name=$1, slug=$2, logo=$3 WHERE id=$4", [...args, id]);
  else await q("INSERT INTO brands(name, slug, logo) VALUES ($1,$2,$3)", args);
  done("products");
}

export async function deleteBrand(form: FormData) {
  await requireAdmin("products:delete");
  await q("DELETE FROM brands WHERE id=$1", [int(form, "id")]);
  done("products");
}

export async function moderateReview(form: FormData) {
  await requireAdmin("products:edit");
  const id = int(form, "id");
  if (str(form, "op") === "delete") await q("DELETE FROM reviews WHERE id=$1", [id]);
  else await q("UPDATE reviews SET approved = NOT approved WHERE id=$1", [id]);
  done("products");
}
