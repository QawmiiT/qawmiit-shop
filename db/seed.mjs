// Usage: DATABASE_URL=... ADMIN_PHONE=01XXXXXXXXX ADMIN_PASSWORD=... node db/seed.mjs [--demo]
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { readFileSync } from "fs";

const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL, multipleStatements: true, timezone: "Z", charset: "utf8mb4_unicode_ci" });
await conn.query("SET time_zone = '+00:00', sql_mode = CONCAT(@@sql_mode, ',PIPES_AS_CONCAT,ANSI_QUOTES')");
// pg-style helper: $n placeholders, arrays stored as JSON, returns { rows }
const db = {
  async query(text, params = []) {
    const vals = [];
    const sql = text.replace(/\$(\d+)/g, (_, n) => { const v = params[n - 1]; vals.push(Array.isArray(v) ? JSON.stringify(v) : v); return "?"; });
    const [res] = vals.length ? await conn.query(sql, vals) : await conn.query(sql);
    return { rows: Array.isArray(res) ? res : [] };
  },
  end: () => conn.end(),
};
await db.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));

const phone = process.env.ADMIN_PHONE, password = process.env.ADMIN_PASSWORD;
if (phone && password) {
  await db.query(
    `INSERT INTO admins(name, phone, password_hash, role) VALUES ('Owner', $1, $2, 'owner')
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'owner', active = true`,
    [phone, await bcrypt.hash(password, 10)],
  );
  console.log("Owner admin ready:", phone);
}

await db.query(`INSERT INTO shipping_zones(name, charge, sort) SELECT * FROM (SELECT 'ঢাকা সিটির ভিতরে', 70, 1 UNION ALL SELECT 'ঢাকা সিটির বাইরে', 130, 2) v WHERE NOT EXISTS (SELECT 1 FROM shipping_zones)`);
await db.query(`INSERT IGNORE INTO pages(title, slug, content) VALUES
  ('আমাদের সম্পর্কে', 'about', 'আমাদের সম্পর্কে লিখুন।'),
  ('রিটার্ন ও রিফান্ড পলিসি', 'return-policy', 'পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে রিটার্ন করা যাবে।'),
  ('প্রাইভেসি পলিসি', 'privacy-policy', 'আপনার তথ্য সুরক্ষিত রাখা হয়।'),
  ('শর্তাবলী', 'terms', 'শর্তাবলী লিখুন।')
`);

if (process.argv.includes("--demo")) {
  const cats = [["পুরুষদের পোশাক", "men"], ["মেয়েদের পোশাক", "women"], ["গ্যাজেট", "gadget"], ["বিউটি", "beauty"], ["ঘর ও লাইফস্টাইল", "home-living"], ["খাবার", "food"]];
  for (const [i, [n, s]] of cats.entries())
    await db.query("INSERT IGNORE INTO categories(name, slug, image, sort) VALUES ($1,$2,$3,$4)", [n, s, `/demo/p${i + 1}.webp`, i]);
  const { rows: cr } = await db.query("SELECT id FROM categories ORDER BY sort");
  const names = ["প্রিমিয়াম কটন পাঞ্জাবি", "স্লিম ফিট শার্ট", "জামদানি থ্রি-পিস", "ওয়্যারলেস ইয়ারবাড", "স্মার্ট ওয়াচ", "ভিটামিন সি সিরাম", "অর্গানিক মধু ৫০০ গ্রাম", "সিরামিক মগ সেট", "লেদার ওয়ালেট", "পাওয়ার ব্যাংক ১০০০০mAh", "বেডশিট সেট", "খাঁটি সরিষার তেল"];
  for (const [i, n] of names.entries()) {
    const price = 500 + i * 150;
    const slug = `demo-product-${i + 1}`;
    const { rows } = await db.query(
      `INSERT IGNORE INTO products(name, slug, sku, category_id, short_desc, description, price, sale_price, cost_price, stock, images, featured, sold)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [n, slug, `SKU-${100 + i}`, cr[i % cr.length].id, "উন্নত মানের পণ্য। সারা দেশে ক্যাশ অন ডেলিভারি।", "বিস্তারিত বিবরণ এখানে লিখুন।\n• ১০০% অরিজিনাল\n• ৭ দিনের রিটার্ন", price, i % 2 ? price - 100 : null, Math.round(price * 0.6), 50, [`/demo/p${i + 1}.webp`, `/demo/p${((i + 3) % 12) + 1}.webp`], i < 5, 100 - i * 7],
    );
    if (rows[0] && i === 0) {
      for (const v of ["M", "L", "XL"]) await db.query("INSERT INTO product_variants(product_id, name, stock) VALUES ($1,$2,20)", [rows[0].id, v]);
    }
  }
  await db.query(`INSERT INTO banners(title, subtitle, image, link, position, sort)
    SELECT * FROM (SELECT 'নতুন কালেকশন' t, 'সেরা মানের পণ্য, সাশ্রয়ী দামে' s, '/demo/banner1.webp' i, '/products' l, 'hero' p, 1 o
      UNION ALL SELECT 'ঈদ অফার', 'সব পণ্যে বিশেষ ছাড়', '/demo/banner2.webp', '/products', 'hero', 2
      UNION ALL SELECT NULL, NULL, '/demo/promo1.webp', '/category/gadget', 'promo', 1
      UNION ALL SELECT NULL, NULL, '/demo/promo2.webp', '/category/beauty', 'promo', 2) v
    WHERE NOT EXISTS (SELECT 1 FROM banners)`);
  await db.query(`INSERT IGNORE INTO coupons(code, type, value, min_order) VALUES ('WELCOME10', 'percent', 10, 500)`);
  await db.query(`INSERT INTO landing_pages(title, slug, product_id, blocks)
    SELECT 'অর্গানিক মধু অফার', 'honey', (SELECT id FROM products WHERE slug = 'demo-product-7'), $1
    FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM landing_pages WHERE slug = 'honey')`,
    [JSON.stringify([
      { type: "hero", title: "১০০% খাঁটি সুন্দরবনের মধু", subtitle: "ল্যাব টেস্টেড, কোনো ভেজাল নেই", image: "/demo/p7.webp" },
      { type: "features", title: "কেন আমাদের মধু?", items: ["সরাসরি মৌচাক থেকে সংগ্রহ", "কোনো চিনি বা কেমিক্যাল নেই", "সারা দেশে ক্যাশ অন ডেলিভারি"] },
      { type: "reviews", title: "কাস্টমার রিভিউ", items: [{ name: "রাকিব", text: "অসাধারণ মান!" }, { name: "সুমাইয়া", text: "দ্রুত ডেলিভারি পেয়েছি।" }] },
      { type: "faq", items: [{ q: "ডেলিভারি কত দিনে?", a: "ঢাকায় ১-২ দিন, বাইরে ২-৩ দিন।" }] },
      { type: "order" },
    ])]);
  console.log("Demo data inserted");
}
await db.end();
