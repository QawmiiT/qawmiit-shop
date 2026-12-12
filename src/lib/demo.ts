import { one, q } from "./db";

/** Fills an empty store with demo categories, products, banners, a coupon and a landing page. */
export async function seedDemo() {
  await q("INSERT IGNORE INTO settings(`key`, value) VALUES ('store', $1)", [{ name: "Ikroy Shop", tagline: "সেরা পণ্য, সেরা দামে" }]);
  const cats = [["পুরুষদের পোশাক", "men"], ["মেয়েদের পোশাক", "women"], ["গ্যাজেট", "gadget"], ["বিউটি", "beauty"], ["ঘর ও লাইফস্টাইল", "home-living"], ["খাবার", "food"]];
  for (const [i, [n, s]] of cats.entries())
    await q("INSERT IGNORE INTO categories(name, slug, image, sort) VALUES ($1,$2,$3,$4)", [n, s, `/demo/p${i + 1}.webp`, i]);
  const cr = await q<{ id: number }>("SELECT id FROM categories ORDER BY sort");
  const names = ["প্রিমিয়াম কটন পাঞ্জাবি", "স্লিম ফিট শার্ট", "জামদানি থ্রি-পিস", "ওয়্যারলেস ইয়ারবাড", "স্মার্ট ওয়াচ", "ভিটামিন সি সিরাম", "অর্গানিক মধু ৫০০ গ্রাম", "সিরামিক মগ সেট", "লেদার ওয়ালেট", "পাওয়ার ব্যাংক ১০০০০mAh", "বেডশিট সেট", "খাঁটি সরিষার তেল"];
  for (const [i, n] of names.entries()) {
    const price = 500 + i * 150;
    const row = await one<{ id: number }>(
      `INSERT IGNORE INTO products(name, slug, sku, category_id, short_desc, description, price, sale_price, cost_price, stock, images, featured, sold)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [n, `demo-product-${i + 1}`, `SKU-${100 + i}`, cr[i % cr.length].id, "উন্নত মানের পণ্য। সারা দেশে ক্যাশ অন ডেলিভারি।",
        "বিস্তারিত বিবরণ এখানে লিখুন।\n• ১০০% অরিজিনাল\n• ৭ দিনের রিটার্ন", price, i % 2 ? price - 100 : null, Math.round(price * 0.6), 50,
        [`/demo/p${i + 1}.webp`, `/demo/p${((i + 3) % 12) + 1}.webp`], i < 5, 100 - i * 7],
    );
    if (row && i === 0) for (const v of ["M", "L", "XL"]) await q("INSERT INTO product_variants(product_id, name, stock) VALUES ($1,$2,20)", [row.id, v]);
  }
  await q(`INSERT INTO banners(title, subtitle, image, link, position, sort)
    SELECT * FROM (SELECT 'নতুন কালেকশন' t, 'সেরা মানের পণ্য, সাশ্রয়ী দামে' s, '/demo/banner1.webp' i, '/products' l, 'hero' p, 1 o
      UNION ALL SELECT 'ঈদ অফার', 'সব পণ্যে বিশেষ ছাড়', '/demo/banner2.webp', '/products', 'hero', 2
      UNION ALL SELECT NULL, NULL, '/demo/promo1.webp', '/category/gadget', 'promo', 1
      UNION ALL SELECT NULL, NULL, '/demo/promo2.webp', '/category/beauty', 'promo', 2) v
    WHERE NOT EXISTS (SELECT 1 FROM banners)`);
  await q("INSERT IGNORE INTO coupons(code, type, value, min_order) VALUES ('WELCOME10', 'percent', 10, 500)");
  await q(`INSERT INTO landing_pages(title, slug, product_id, blocks)
    SELECT 'অর্গানিক মধু অফার', 'honey', (SELECT id FROM products WHERE slug = 'demo-product-7'), $1
    FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM landing_pages WHERE slug = 'honey')`, [[
      { type: "hero", title: "১০০% খাঁটি সুন্দরবনের মধু", subtitle: "ল্যাব টেস্টেড, কোনো ভেজাল নেই", image: "/demo/p7.webp" },
      { type: "features", title: "কেন আমাদের মধু?", items: ["সরাসরি মৌচাক থেকে সংগ্রহ", "কোনো চিনি বা কেমিক্যাল নেই", "সারা দেশে ক্যাশ অন ডেলিভারি"] },
      { type: "reviews", title: "কাস্টমার রিভিউ", items: [{ name: "রাকিব", text: "অসাধারণ মান!" }, { name: "সুমাইয়া", text: "দ্রুত ডেলিভারি পেয়েছি।" }] },
      { type: "faq", items: [{ q: "ডেলিভারি কত দিনে?", a: "ঢাকায় ১-২ দিন, বাইরে ২-৩ দিন।" }] },
      { type: "order" },
    ]]);
}

/** Marks that cached pages must be rebuilt once (consumed by /api/cache/refresh). */
export async function flagCacheRefresh() {
  await q("INSERT INTO app_secrets(`key`, value) VALUES ('cache_refresh', '1') ON DUPLICATE KEY UPDATE value = '1'");
}
