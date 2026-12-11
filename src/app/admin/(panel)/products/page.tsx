import Link from "next/link";
import { Package } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Empty, Pager } from "@/components/admin/ui";

export const metadata = { title: "প্রোডাক্ট" };

export default async function Products({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin("products");
  const sp = await searchParams;
  const term = String(sp.q || "");
  const cat = Number(sp.cat) || 0;
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, cats] = await Promise.all([
    q<{ id: number; name: string; sku: string | null; price: number; sale_price: number | null; stock: number; active: boolean; featured: boolean; images: string[]; sold: number; cat: string | null; n: number }>(
      `SELECT p.id, p.name, p.sku, p.price, p.sale_price, p.stock, p.active, p.featured, p.images, p.sold, c.name cat, count(*) OVER()::int n
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE ($1 = '' OR p.name ILIKE '%' || $1 || '%' OR p.sku ILIKE '%' || $1 || '%') AND ($2 = 0 OR p.category_id = $2)
       ORDER BY p.id DESC LIMIT 50 OFFSET $3`,
      [term, cat, (page - 1) * 50],
    ),
    q<{ id: number; name: string }>("SELECT id, name FROM categories ORDER BY name"),
  ]);
  return (
    <div>
      <PageHead title="প্রোডাক্ট" icon={Package}><Link href="/admin/products/new" className="btn btn-brand">+ নতুন প্রোডাক্ট</Link></PageHead>
      <form className="card p-3 mb-3 flex flex-wrap gap-2">
        <input name="q" defaultValue={term} className="input flex-1 min-w-48" placeholder="নাম বা SKU" aria-label="খুঁজুন" />
        <select name="cat" defaultValue={cat} className="input w-auto" aria-label="ক্যাটাগরি"><option value={0}>সব ক্যাটাগরি</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button className="btn btn-brand">খুঁজুন</button>
      </form>
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin">
            <thead><tr><th></th><th>নাম</th><th>ক্যাটাগরি</th><th>দাম</th><th>স্টক</th><th>বিক্রি</th><th>স্ট্যাটাস</th></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <td>{p.images[0] && <img src={p.images[0]} alt="" className="w-10 h-10 rounded object-cover" />}</td>
                <td><Link href={`/admin/products/${p.id}`} className="font-medium text-brand">{p.name}</Link><p className="text-xs text-slate-500">{p.sku}</p></td>
                <td>{p.cat ?? "—"}</td>
                <td>{p.sale_price ? <>{tk(p.sale_price)} <s className="text-xs text-slate-400">{tk(p.price)}</s></> : tk(p.price)}</td>
                <td className={p.stock <= 5 ? "text-rose-600 font-semibold" : ""}>{p.stock}</td>
                <td>{p.sold}</td>
                <td className="text-xs">{p.active ? "✅ চালু" : "⏸ বন্ধ"}{p.featured && " ⭐"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <Pager page={page} pages={Math.ceil((rows[0]?.n ?? 0) / 50)} href={(p) => `?q=${term}&cat=${cat}&page=${p}`} />
    </div>
  );
}
