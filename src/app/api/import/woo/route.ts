import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { revalidateTag } from "next/cache";
import { getAdmin, can } from "@/lib/auth";
import { jsonError } from "@/lib/req";
import { one, tx, json } from "@/lib/db";
import { slugify } from "@/lib/format";
import { uploadDir } from "@/lib/uploads";

type WooTerm = { id: number; name: string; slug: string; parent?: number };
type WooProduct = {
  id: number; name: string; slug: string; sku?: string; type: string;
  description?: string; short_description?: string;
  prices: { price: string; regular_price: string; sale_price: string; currency_minor_unit: number };
  images: { src: string }[];
  categories: WooTerm[];
  attributes: { name: string; terms: { name: string }[] }[];
  is_in_stock?: boolean;
};

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" };

/** HTML → readable plain text (product descriptions are shown as text). */
function text(html = "") {
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h\d)>/gi, "\n").replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&#8217;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#8211;/g, "–")
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
}

const money = (v: string, minor: number) => Math.round(Number(v || 0) / 10 ** (minor || 0));

/** Copies a remote image into our uploads; keeps the remote URL if the download fails. */
async function localImage(src: string) {
  try {
    const r = await fetch(src, { signal: AbortSignal.timeout(20000) });
    const type = (r.headers.get("content-type") || "").split(";")[0];
    if (!r.ok || !EXT[type]) return src;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 8 * 1024 * 1024) return src;
    const name = `${randomUUID()}.${EXT[type]}`;
    await mkdir(uploadDir(), { recursive: true });
    await writeFile(path.join(uploadDir(), name), buf);
    return `/uploads/${name}`;
  } catch {
    return src;
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

/**
 * Imports products from a WooCommerce shop's public Store API.
 * Body: { url } (server fetches) or { products, categories } (Store API JSON sent by the browser).
 * Existing products (same slug) are skipped, so it is safe to run again.
 */
export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return jsonError("Unauthorized", 401);
  if (!can(admin, "catalog:add") && !can(admin, "catalog")) return jsonError("আপনার এই কাজের অনুমতি নেই", 403);
  const body = (await req.json().catch(() => ({}))) as { url?: string; products?: WooProduct[]; categories?: WooTerm[]; copyImages?: boolean };

  let products = body.products ?? [];
  let cats = body.categories ?? [];
  if (!products.length && body.url) {
    let base: URL;
    try { base = new URL(/^https?:\/\//.test(body.url) ? body.url : `https://${body.url}`); } catch { return jsonError("সঠিক ওয়েবসাইট লিংক দিন"); }
    const api = `${base.origin}/wp-json/wc/store/v1`;
    try {
      for (let page = 1; page <= 20; page++) {
        const batch = await fetchJson<WooProduct[]>(`${api}/products?per_page=100&page=${page}`);
        products.push(...batch);
        if (batch.length < 100) break;
      }
      cats = await fetchJson<WooTerm[]>(`${api}/products/categories?per_page=100`);
      // All categories incl. empty ones (so the menu can link to them), when the site allows it.
      try {
        const all: WooTerm[] = [];
        for (let page = 1; page <= 10; page++) {
          const batch = await fetchJson<WooTerm[]>(`${base.origin}/wp-json/wp/v2/product_cat?per_page=100&hide_empty=false&page=${page}`);
          all.push(...batch);
          if (batch.length < 100) break;
        }
        if (all.length) cats = all;
      } catch { /* keep store categories */ }
    } catch (e) {
      return jsonError(`ওই সাইট থেকে প্রোডাক্ট আনা যায়নি (${(e as Error).message})`, 502);
    }
  }
  if (!products.length) return jsonError("কোনো প্রোডাক্ট পাওয়া যায়নি");
  const copyImages = body.copyImages !== false;

  // Categories: parents first, matched by slug.
  const catId = new Map<number, number>();
  const byId = new Map(cats.map((c) => [c.id, c]));
  for (const p of products) for (const c of p.categories) if (!byId.has(c.id)) byId.set(c.id, c);
  const ensureCat = async (c: WooTerm): Promise<number> => {
    if (catId.has(c.id)) return catId.get(c.id)!;
    const parent = c.parent && byId.get(c.parent) ? await ensureCat(byId.get(c.parent)!) : null;
    const slug = slugify(decodeURIComponent(c.slug || c.name));
    const found = await one<{ id: number }>("SELECT id FROM categories WHERE slug=$1", [slug]);
    let id = found?.id;
    if (!id) {
      const r = await tx((t) => t.query("INSERT INTO categories(name, slug, parent_id) VALUES ($1,$2,$3)", [text(c.name), slug, parent]));
      id = r.insertId;
    }
    catId.set(c.id, id);
    return id;
  };

  let added = 0, skipped = 0, images = 0, remote = 0;
  for (const p of products) {
    const slug = slugify(decodeURIComponent(p.slug || p.name));
    if (await one("SELECT id FROM products WHERE slug=$1", [slug])) { skipped++; continue; }
    const ids: number[] = [];
    for (const c of p.categories) ids.push(await ensureCat(byId.get(c.id) ?? c));
    // Most specific category = deepest one.
    const depth = (id: number) => { let d = 0, c = cats.find((x) => catId.get(x.id) === id); while (c?.parent) { d++; c = byId.get(c.parent); } return d; };
    const main = ids.sort((a, b) => depth(b) - depth(a))[0] ?? null;
    const imgs: string[] = [];
    for (const src of [...new Set(p.images.map((i) => i.src))].slice(0, 8)) {
      const u = copyImages ? await localImage(src) : src;
      imgs.push(u);
      if (u.startsWith("/uploads/")) images++; else remote++;
    }
    const minor = p.prices.currency_minor_unit ?? 2;
    const regular = money(p.prices.regular_price || p.prices.price, minor);
    const sale = money(p.prices.sale_price, minor);
    const variants = p.type === "variable" && p.attributes.length
      ? p.attributes.reduce<string[]>((acc, a) => acc.flatMap((x) => a.terms.map((t) => (x ? `${x} / ${t.name}` : t.name))), [""]).slice(0, 60)
      : [];
    const desc = text(p.description);
    const short = text(p.short_description).slice(0, 500);
    await tx(async (t) => {
      const r = await t.query(
        `INSERT INTO products(name, slug, sku, category_id, short_desc, description, price, sale_price, stock, images, extra_categories, active, availability, track_inventory)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true,$12,false)`,
        [text(p.name), slug, p.sku || null, main, short || null, desc || null, regular, sale && sale < regular ? sale : null, p.is_in_stock === false ? 0 : 50,
          json(imgs), json(ids.filter((i) => i !== main)), p.is_in_stock === false ? "out_of_stock" : "in_stock"],
      );
      for (const v of variants) await t.query("INSERT INTO product_variants(product_id, name, stock) VALUES ($1,$2,$3)", [r.insertId, v, 50]);
    });
    added++;
  }
  for (const c of cats) if (c.slug !== "uncategorized") await ensureCat(c);
  for (const tag of ["products", "categories"]) revalidateTag(tag, { expire: 0 });
  return Response.json({ ok: true, added, skipped, images, remote, categories: catId.size });
}
