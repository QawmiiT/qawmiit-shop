import Link from "next/link";
import { Boxes } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Stat } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { quickStock } from "../../actions/catalog";

export const metadata = { title: "স্টক / ইনভেন্টরি" };

export default async function Page({ searchParams }: PageProps<"/admin/inventory">) {
  await requireAdmin("products");
  const sp = await searchParams;
  const low = sp.low === "1";
  const out = sp.out === "1";
  const [rows, sum] = await Promise.all([
    q<{ id: number; name: string; price: number; sale_price: number | null; stock: number; low_stock_alert: number; variants: { id: number; name: string; stock: number }[] }>(
      `SELECT p.id, p.name, p.price, p.sale_price, p.stock, p.low_stock_alert,
        COALESCE((SELECT JSON_ARRAYAGG(JSON_OBJECT('id', v.id, 'name', v.name, 'stock', v.stock) ORDER BY v.id) FROM product_variants v WHERE v.product_id = p.id), '[]') variants
       FROM products p WHERE NOT p.is_digital AND p.track_inventory ${out ? "AND p.stock <= 0" : low ? "AND p.stock > 0 AND p.stock <= p.low_stock_alert" : ""} ORDER BY p.stock, p.name LIMIT 500`,
    ),
    q<{ units: number; value: number; cost: number; low: number; outs: number; instock: number }>(
      `SELECT COALESCE(sum(GREATEST(stock,0)),0) units, COALESCE(sum(GREATEST(stock,0)*COALESCE(sale_price,price)),0) value, COALESCE(sum(GREATEST(stock,0)*COALESCE(cost_price,0)),0) cost,
        COUNT(CASE WHEN stock > 0 THEN 1 END) instock, COUNT(CASE WHEN stock > 0 AND stock <= low_stock_alert THEN 1 END) low, COUNT(CASE WHEN stock <= 0 THEN 1 END) outs
       FROM products WHERE NOT is_digital AND active AND track_inventory`,
    ),
  ]);
  const s = sum[0];
  return (
    <div>
      <PageHead title="স্টক / ইনভেন্টরি" icon={Boxes}>
        <Link href="?" className={`btn ${!low && !out ? "btn-brand" : "btn-ghost"}`}>সব</Link>
        <Link href="?low=1" className={`btn ${low ? "btn-brand" : "btn-ghost"}`}>লো স্টক</Link>
        <Link href="?out=1" className={`btn ${out ? "btn-brand" : "btn-ghost"}`}>স্টক শেষ</Link>
      </PageHead>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-4">
        <Stat label="স্টকে আছে (প্রোডাক্ট)" value={s.instock} />
        <Stat label="মোট ইউনিট" value={s.units} />
        <Stat label="স্টক ভ্যালু (বিক্রয় মূল্যে)" value={tk(s.value)} />
        <Stat label="স্টক ভ্যালু (ক্রয় মূল্যে)" value={tk(s.cost)} />
        <Stat label="লো স্টক" value={s.low} />
        <Stat label="স্টক শেষ" value={s.outs} />
      </div>
      <p className="text-xs text-slate-500 mb-2">যেসব প্রোডাক্টে &quot;ইনভেন্টরি ট্র্যাক&quot; বন্ধ, সেগুলো এখানে গোনা হয় না।</p>
      <div className="card overflow-x-auto">
        <table className="admin">
          <thead><tr><th>প্রোডাক্ট</th><th>স্টক / দাম আপডেট</th></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id} className={p.stock <= 0 ? "bg-rose-50" : p.stock <= p.low_stock_alert ? "bg-amber-50/60" : ""}>
              <td><Link href={`/admin/products/${p.id}`} className="font-medium">{p.name}</Link></td>
              <td>
                {p.variants.length ? (
                  <div className="flex flex-wrap gap-2">{p.variants.map((v) => (
                    <form key={v.id} action={quickStock} className="flex items-center gap-1 text-xs">
                      <input type="hidden" name="variant_id" value={v.id} />{v.name}
                      <input name="stock" type="number" defaultValue={v.stock} className="input py-1 w-16!" aria-label="স্টক" />
                      <Submit className="btn btn-ghost py-1 px-2 text-xs">✓</Submit>
                    </form>
                  ))}</div>
                ) : (
                  <form action={quickStock} className="flex items-center gap-1 text-xs">
                    <input type="hidden" name="id" value={p.id} />
                    স্টক <input name="stock" type="number" defaultValue={p.stock} className="input py-1 w-20!" aria-label="স্টক" />
                    দাম <input name="price" type="number" defaultValue={p.price} className="input py-1 w-24!" aria-label="দাম" />
                    অফার <input name="sale_price" type="number" defaultValue={p.sale_price ?? ""} className="input py-1 w-24!" aria-label="অফার দাম" />
                    <Submit className="btn btn-ghost py-1 px-2 text-xs">✓</Submit>
                  </form>
                )}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
