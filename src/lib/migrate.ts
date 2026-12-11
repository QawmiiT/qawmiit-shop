import { readFile } from "fs/promises";
import path from "path";
import { pool } from "./db";

/** Applies db/schema.sql (idempotent) and default rows. Runs once at server start. */
export async function migrate() {
  const sql = await readFile(path.join(process.cwd(), "db", "schema.sql"), "utf8");
  const c = await pool.connect();
  try {
    await c.query("SELECT pg_advisory_lock(727001)");
    await c.query(sql);
    await c.query(`INSERT INTO shipping_zones(name, charge, sort) SELECT * FROM (VALUES ('ঢাকা সিটির ভিতরে', 70, 1), ('ঢাকা সিটির বাইরে', 130, 2)) v WHERE NOT EXISTS (SELECT 1 FROM shipping_zones)`);
    await c.query(`INSERT INTO pages(title, slug, content) VALUES
      ('আমাদের সম্পর্কে', 'about', 'আমাদের সম্পর্কে লিখুন।'),
      ('রিটার্ন ও রিফান্ড পলিসি', 'return-policy', 'পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে রিটার্ন করা যাবে।'),
      ('প্রাইভেসি পলিসি', 'privacy-policy', 'আপনার তথ্য সুরক্ষিত রাখা হয়।'),
      ('শর্তাবলী', 'terms', 'শর্তাবলী লিখুন।')
      ON CONFLICT (slug) DO NOTHING`);
  } finally {
    await c.query("SELECT pg_advisory_unlock(727001)").catch(() => {});
    c.release();
  }
}
