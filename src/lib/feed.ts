import { getFeedProducts } from "./catalog";
import { getPublicSettings } from "./settings";
import { effectivePrice } from "./format";

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

/** RSS 2.0 product feed, accepted by both Facebook Catalog and Google Merchant Center. */
export async function productFeedXml() {
  const [items, s] = await Promise.all([getFeedProducts(), getPublicSettings()]);
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const abs = (u: string) => (u.startsWith("http") ? u : base + u);
  const rows = items
    .map((p) => {
      const sale = effectivePrice(p);
      return `<item>
<g:id>${p.id}</g:id>
<g:title>${esc(p.name)}</g:title>
<g:description>${esc((p.short_desc || p.description || p.name).slice(0, 4900))}</g:description>
<g:link>${base}/product/${encodeURI(p.slug)}</g:link>
${p.images[0] ? `<g:image_link>${esc(abs(p.images[0]))}</g:image_link>` : ""}
${p.images.slice(1, 10).map((i) => `<g:additional_image_link>${esc(abs(i))}</g:additional_image_link>`).join("")}
<g:availability>${p.stock > 0 ? "in stock" : "out of stock"}</g:availability>
<g:condition>new</g:condition>
<g:price>${p.price} BDT</g:price>
${sale < p.price ? `<g:sale_price>${sale} BDT</g:sale_price>` : ""}
<g:brand>${esc(p.brand_name || s.store.name)}</g:brand>
${p.category_name ? `<g:product_type>${esc(p.category_name)}</g:product_type>` : ""}
</item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>${esc(s.store.name)}</title><link>${base}</link><description>${esc(s.store.tagline)}</description>
${rows}
</channel></rss>`;
}
