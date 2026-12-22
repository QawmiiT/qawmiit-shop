import { cacheLife, cacheTag } from "next/cache";
import { q, one } from "./db";
import type { ShipZone } from "./shipping";

export type Product = {
  id: number;
  name: string;
  slug: string;
  sku: string | null;
  category_id: number | null;
  brand_id: number | null;
  short_desc: string | null;
  description: string | null;
  price: number;
  sale_price: number | null;
  stock: number;
  images: string[];
  video_url: string | null;
  featured: boolean;
  free_shipping: boolean;
  is_digital: boolean;
  seo_title: string | null;
  seo_desc: string | null;
  sold: number;
  category_name?: string | null;
  category_slug?: string | null;
  brand_name?: string | null;
  rating?: number | null;
  review_count?: number;
  has_variants?: number | boolean;
  unit?: string | null;
  weight?: number | string | null;
  item_condition?: string;
  availability?: string;
  preorder_note?: string | null;
  video_position?: string;
  delivery_type?: string;
  offers?: string[];
  track_inventory?: boolean | number;
  hot_deal?: boolean | number;
  special_deal?: boolean | number;
  advance_type?: string | null;
  advance_value?: number | null;
};
export type Variant = { id: number; name: string; price: number | null; sale_price: number | null; stock: number };
export type Category = { id: number; name: string; slug: string; image: string | null; parent_id: number | null };

const CARD_COLS = `p.id, p.name, p.slug, p.sku, p.price, p.sale_price, p.stock, p.images, p.featured, p.free_shipping, p.sold,
  p.delivery_type, p.weight, p.availability, p.track_inventory, p.is_digital, p.hot_deal, p.special_deal, p.advance_type, p.advance_value,
  EXISTS(SELECT 1 FROM product_variants v WHERE v.product_id = p.id) AS has_variants,
  (SELECT round(avg(rating),1) FROM reviews r WHERE r.product_id = p.id AND r.approved) AS rating`;

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("max");
  cacheTag("categories");
  return q<Category>("SELECT id, name, slug, image, parent_id FROM categories WHERE active ORDER BY sort, name");
}

export async function getCategory(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag("categories");
  return one<Category & { description?: string }>("SELECT id, name, slug, image, parent_id FROM categories WHERE slug = $1 AND active", [slug]);
}

export async function getHomeData() {
  "use cache";
  cacheLife("max");
  cacheTag("products", "banners", "offers", "categories");
  const [banners, featured, latest, bestsellers, flash, hot, special] = await Promise.all([
    q<{ id: number; title: string | null; subtitle: string | null; image: string; link: string | null; position: string }>(
      "SELECT id, title, subtitle, image, link, position FROM banners WHERE active ORDER BY sort, id",
    ),
    q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active AND featured ORDER BY updated_at DESC LIMIT 10`),
    q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active ORDER BY is_latest DESC, created_at DESC LIMIT 10`),
    q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active ORDER BY sold DESC LIMIT 10`),
    one<{ id: number; title: string; ends_at: string; product_ids: number[]; discount_type: string; discount_value: number; config: { banner?: string; link?: string } }>(
      `SELECT id, title, ends_at, product_ids, discount_type, discount_value, config FROM offers
       WHERE type = 'flash' AND active AND (starts_at IS NULL OR starts_at <= now()) AND ends_at > now()
       ORDER BY COALESCE(JSON_VALUE(config, '$.serial'), 999) + 0, ends_at LIMIT 1`,
    ),
    q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active AND hot_deal ORDER BY updated_at DESC LIMIT 10`),
    q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active AND special_deal ORDER BY updated_at DESC LIMIT 10`),
  ]);
  const flashProducts = flash?.product_ids.length
    ? await q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active AND id IN ($1)`, [flash.product_ids])
    : [];
  return { banners, featured, latest, bestsellers, hot, special, flash: flash ? { ...flash, ends_at: String(flash.ends_at), products: flashProducts } : null };
}

export async function searchProducts(term: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return q<Product>(
    `SELECT ${CARD_COLS} FROM products p WHERE active AND (name LIKE $1 OR sku LIKE $1 OR JSON_CONTAINS(tags, JSON_QUOTE($2))) ORDER BY sold DESC LIMIT 48`,
    [`%${term}%`, term.toLowerCase()],
  );
}

export async function getProduct(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag("products", `product-${slug}`);
  const p = await one<Product>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name,
       (SELECT round(avg(rating),1) FROM reviews r WHERE r.product_id = p.id AND r.approved) AS rating,
       (SELECT count(*) FROM reviews r WHERE r.product_id = p.id AND r.approved) AS review_count
     FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN brands b ON b.id = p.brand_id
     WHERE p.slug = $1 AND p.active`,
    [slug],
  );
  if (!p) return null;
  const [variants, reviews, related] = await Promise.all([
    q<Variant>("SELECT id, name, price, sale_price, stock FROM product_variants WHERE product_id = $1 ORDER BY id", [p.id]),
    q<{ id: number; name: string; rating: number; comment: string; created_at: string }>(
      "SELECT id, name, rating, comment, DATE_FORMAT(created_at,'%Y-%m-%dT%H:%i:%sZ') created_at FROM reviews WHERE product_id = $1 AND approved ORDER BY id DESC LIMIT 20",
      [p.id],
    ),
    q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active AND category_id = $1 AND id <> $2 ORDER BY sold DESC LIMIT 8`, [p.category_id, p.id]),
  ]);
  return { product: p, variants, reviews, related };
}

export async function getPopularSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  const rows = await q<{ slug: string }>("SELECT slug FROM products WHERE active ORDER BY sold DESC LIMIT 20");
  return rows.length ? rows : [{ slug: "_" }];
}

export async function getFooterPages() {
  "use cache";
  cacheLife("max");
  cacheTag("pages");
  return q<{ title: string; slug: string }>("SELECT title, slug FROM pages WHERE active AND show_in_footer ORDER BY id");
}

export async function getPage(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag("pages");
  return one<{ title: string; content: string }>("SELECT title, content FROM pages WHERE slug = $1 AND active", [slug]);
}

export async function getShippingZones() {
  "use cache";
  cacheLife("max");
  cacheTag("shipping");
  return q<ShipZone>("SELECT id, name, charge, w_half, w_one, w_two, w_extra FROM shipping_zones WHERE active ORDER BY sort, id");
}

export async function getLanding(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag("landing", `landing-${slug}`);
  const lp = await one<{ id: number; title: string; slug: string; product_id: number | null; blocks: LandingBlock[]; theme_color: string | null; footer_products: boolean }>(
    "SELECT id, title, slug, product_id, blocks, theme_color, footer_products FROM landing_pages WHERE slug = $1 AND active",
    [slug],
  );
  if (!lp) return null;
  const product = lp.product_id ? await one<Product>("SELECT * FROM products WHERE id = $1", [lp.product_id]) : null;
  const variants = product
    ? await q<Variant>("SELECT id, name, price, sale_price, stock FROM product_variants WHERE product_id = $1 ORDER BY id", [product.id])
    : [];
  return { ...lp, product, variants };
}

export type LandingBlock =
  | { type: "hero"; title: string; subtitle?: string; image?: string; button?: string }
  | { type: "text"; title?: string; body: string }
  | { type: "image"; src: string; alt?: string }
  | { type: "video"; url: string }
  | { type: "features"; title?: string; items: string[] }
  | { type: "reviews"; title?: string; items: { name: string; text: string }[] }
  | { type: "faq"; title?: string; items: { q: string; a: string }[] }
  | { type: "countdown"; title?: string; ends_at: string }
  | { type: "order"; title?: string };

export async function getFeedProducts() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return q<Product & { brand_name: string | null; category_name: string | null }>(
    `SELECT p.*, b.name AS brand_name, c.name AS category_name FROM products p
     LEFT JOIN brands b ON b.id = p.brand_id LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.active ORDER BY p.id`,
  );
}

/** Up to 120 products for a category (incl. sub-categories), for static listing pages. */
export async function getCategoryProducts(categoryId: number) {
  "use cache";
  cacheLife("max");
  cacheTag("products");
  return q<Product & { created_ts: number }>(
    `SELECT ${CARD_COLS}, UNIX_TIMESTAMP(p.created_at) AS created_ts FROM products p
     WHERE active AND (category_id = $1 OR category_id IN (SELECT id FROM categories WHERE parent_id = $1) OR JSON_CONTAINS(extra_categories, CAST($1 AS CHAR)))
     ORDER BY created_at DESC LIMIT 120`,
    [categoryId],
  );
}

export async function getListingProducts() {
  "use cache";
  cacheLife("max");
  cacheTag("products");
  return q<Product & { created_ts: number }>(`SELECT ${CARD_COLS}, UNIX_TIMESTAMP(p.created_at) AS created_ts FROM products p WHERE active ORDER BY created_at DESC LIMIT 240`);
}

export type Post = { id: number; title: string; slug: string; cover: string | null; excerpt: string | null; content: string; seo_title: string | null; seo_desc: string | null; created_at: string; category: string | null };

export async function getPosts() {
  "use cache";
  cacheLife("max");
  cacheTag("blog");
  return q<Post>("SELECT b.*, DATE_FORMAT(b.created_at,'%Y-%m-%dT%H:%i:%sZ') created_at, c.name category FROM blog_posts b LEFT JOIN blog_categories c ON c.id=b.category_id WHERE published ORDER BY b.id DESC LIMIT 100");
}

export async function getPost(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag("blog");
  return one<Post>("SELECT b.*, DATE_FORMAT(b.created_at,'%Y-%m-%dT%H:%i:%sZ') created_at, c.name category FROM blog_posts b LEFT JOIN blog_categories c ON c.id=b.category_id WHERE b.slug=$1 AND published", [slug]);
}

export type BundleProduct = { id: number; name: string; slug: string; image: string | null; price: number; stock: number };
export async function getBundle(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag("bundles", "products");
  const b = await one<{ id: number; name: string; slug: string; description: string | null; image: string | null; price: number; item_count: number; product_ids: number[] }>(
    "SELECT id, name, slug, description, image, price, item_count, product_ids FROM bundles WHERE slug = $1 AND active",
    [slug],
  );
  if (!b) return null;
  const products = b.product_ids.length
    ? await q<BundleProduct>(
        "SELECT id, name, slug, JSON_VALUE(images,'$[0]') image, COALESCE(NULLIF(sale_price,0), price) price, stock FROM products WHERE id IN ($1) AND active ORDER BY name",
        [b.product_ids],
      )
    : [];
  return { ...b, products };
}
export async function bundleSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("bundles");
  const r = await q<{ slug: string }>("SELECT slug FROM bundles WHERE active ORDER BY id DESC LIMIT 20");
  return r.length ? r : [{ slug: "_" }];
}

/** Extra home sections from the Storefront Builder: products by category, brands, latest posts. */
export async function getHomeExtras(slugs: string[], limit: number) {
  "use cache";
  cacheLife("max");
  cacheTag("products", "categories", "blog");
  const cats = slugs.length
    ? await q<{ id: number; name: string; slug: string }>("SELECT id, name, slug FROM categories WHERE active AND slug IN ($1)", [slugs])
    : await q<{ id: number; name: string; slug: string }>("SELECT id, name, slug FROM categories WHERE active AND parent_id IS NULL ORDER BY sort, name LIMIT 3");
  const ordered = slugs.length ? slugs.map((s) => cats.find((c) => c.slug === s)).filter((c): c is (typeof cats)[number] => !!c) : cats;
  const byCategory = await Promise.all(
    ordered.map(async (c) => ({
      ...c,
      products: await q<Product>(
        `SELECT ${CARD_COLS} FROM products p WHERE active AND (category_id = $1 OR category_id IN (SELECT id FROM categories WHERE parent_id = $1) OR JSON_CONTAINS(extra_categories, CAST($1 AS CHAR))) ORDER BY sold DESC, id DESC LIMIT ${Math.min(30, Math.max(1, limit))}`,
        [c.id],
      ),
    })),
  );
  const [brands, posts] = await Promise.all([
    q<{ id: number; name: string; slug: string; logo: string | null }>("SELECT id, name, slug, logo FROM brands ORDER BY name LIMIT 24"),
    q<{ id: number; title: string; slug: string; cover: string | null; excerpt: string | null }>("SELECT id, title, slug, cover, excerpt FROM blog_posts WHERE published ORDER BY created_at DESC LIMIT 3"),
  ]);
  return { byCategory: byCategory.filter((c) => c.products.length), brands, posts };
}

/** Active smart offers (qty, buy X get Y, gift, first order, free delivery, pay online). */
export async function getSmartOffers() {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  return loadSmartOffers();
}

export async function loadSmartOffers() {
  return q<import("./offers").SmartOffer>(
    `SELECT id, type, title, product_ids, config FROM offers
     WHERE type IN ('qty','bxgy','gift','first_order','free_delivery','pay_online','addon') AND active
       AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now())
     ORDER BY id`,
  );
}

export async function getQuestions(productId: number) {
  "use cache";
  cacheLife("max");
  cacheTag("products");
  return q<{ id: number; name: string; question: string; answer: string | null }>(
    "SELECT id, name, question, answer FROM product_questions WHERE product_id = $1 AND status = 'approved' ORDER BY id DESC LIMIT 30",
    [productId],
  );
}

/** Products for one home page rail. `category` source returns the category's name and link too. */
export async function getRail(source: string, slug: string, limit: number) {
  "use cache";
  cacheLife("max");
  cacheTag("products", "categories");
  const n = Math.min(30, Math.max(1, limit || 10));
  if (source === "category") {
    const c = slug ? await one<{ id: number; name: string; slug: string }>("SELECT id, name, slug FROM categories WHERE active AND slug = $1", [slug]) : null;
    if (!c) return { name: "", href: "/products", products: [] as Product[] };
    const products = await q<Product>(
      `SELECT ${CARD_COLS} FROM products p WHERE active AND (category_id = $1 OR category_id IN (SELECT id FROM categories WHERE parent_id = $1) OR JSON_CONTAINS(extra_categories, CAST($1 AS CHAR))) ORDER BY sold DESC, id DESC LIMIT ${n}`,
      [c.id],
    );
    return { name: c.name, href: `/category/${c.slug}`, products };
  }
  const where = { featured: "AND featured", hot: "AND hot_deal", special: "AND special_deal", sale: "AND sale_price IS NOT NULL AND sale_price < price" }[source] ?? "";
  const order = source === "bestsellers" ? "sold DESC" : source === "latest" ? "is_latest DESC, created_at DESC" : "updated_at DESC";
  return { name: "", href: "/products", products: await q<Product>(`SELECT ${CARD_COLS} FROM products p WHERE active ${where} ORDER BY ${order} LIMIT ${n}`) };
}

export async function getHomeReviews() {
  "use cache";
  cacheLife("max");
  cacheTag("products");
  return q<{ id: number; name: string; rating: number; comment: string; product: string }>(
    "SELECT r.id, r.name, r.rating, r.comment, p.name product FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.approved AND r.rating >= 4 AND r.comment IS NOT NULL ORDER BY r.id DESC LIMIT 6",
  );
}
