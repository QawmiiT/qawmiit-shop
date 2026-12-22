import { Table2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { PickAll } from "@/components/admin/pick-all";
import { bulkSaveProducts, bulkAdjustPrices } from "../../actions/v6";

export const metadata = { title: "Bulk Edit" };

export default async function Page({ searchParams }: PageProps<"/admin/bulk-edit">) {
  await requireAdmin("products");
  const sp = await searchParams;
  const s = String(sp.s ?? "").trim();
  const cat = Number(sp.cat) || 0;
  const [rows, cats] = await Promise.all([
    q<{ id: number; name: string; sku: string | null; price: number; sale_price: number | null; stock: number; active: boolean; category: string | null }>(
      `SELECT p.id, p.name, p.sku, p.price, p.sale_price, p.stock, p.active, c.name category FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE (p.name LIKE $1 OR p.sku LIKE $1) AND ($2 = 0 OR p.category_id = $2 OR c.parent_id = $2) ORDER BY p.id DESC LIMIT 300`,
      [`%${s}%`, cat],
    ),
    q<{ id: number; name: string }>("SELECT id, name FROM categories ORDER BY sort, name"),
  ]);
  return (
    <div className="space-y-4">
      <PageHead title="Bulk Edit (দাম ও স্টক)" icon={Table2} />
      <form className="flex flex-wrap gap-2 text-sm">
        <input name="s" defaultValue={s} className="input w-60" placeholder="নাম বা SKU দিয়ে খুঁজুন" aria-label="খুঁজুন" />
        <select name="cat" defaultValue={cat || ""} className="input w-56" aria-label="ক্যাটাগরি"><option value="">সব ক্যাটাগরি</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button className="btn btn-ghost">ফিল্টার</button>
      </form>
      <Panel title="সিলেক্ট করা প্রোডাক্টের দাম একসাথে বদলান">
        <form id="adj" action={bulkAdjustPrices} className="flex flex-wrap gap-2 items-end text-sm">
          <div><label className="label">কোন দাম</label><select name="field" className="input"><option value="sale">অফার দাম = রেগুলার দাম থেকে</option><option value="price">রেগুলার দাম</option></select></div>
          <div><label className="label">% (যেমন -১০ মানে ১০% কম)</label><input name="pct" type="number" required className="input w-40" placeholder="-10" /></div>
          <Submit className="btn btn-brand py-2" confirm="সিলেক্ট করা প্রোডাক্টের দাম বদলাবে। নিশ্চিত?">প্রয়োগ করুন</Submit>
          <p className="text-xs text-slate-500">নিচের টেবিলে বাম পাশের বক্সে টিক দিয়ে প্রোডাক্ট বাছুন।</p>
        </form>
      </Panel>
      <form action={bulkSaveProducts} className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <>
            <table className="admin text-sm">
              <thead><tr><th><PickAll /></th><th>প্রোডাক্ট</th><th>রেগুলার দাম</th><th>অফার দাম</th><th>স্টক</th><th>চালু</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><input type="checkbox" name="pick" value={r.id} form="adj" aria-label={`${r.name} সিলেক্ট`} className="w-4 h-4" /><input type="hidden" name="id" value={r.id} /></td>
                    <td><p className="font-medium line-clamp-1 max-w-80">{r.name}</p><p className="text-xs text-slate-400">{r.sku ?? ""}{r.category ? ` · ${r.category}` : ""}</p></td>
                    <td><input name={`price_${r.id}`} type="number" min={0} required defaultValue={r.price} className="input py-1 w-24" aria-label="রেগুলার দাম" /></td>
                    <td><input name={`sale_${r.id}`} type="number" min={0} defaultValue={r.sale_price ?? ""} className="input py-1 w-24" aria-label="অফার দাম" /></td>
                    <td><input name={`stock_${r.id}`} type="number" defaultValue={r.stock} className="input py-1 w-20" aria-label="স্টক" /></td>
                    <td><input type="checkbox" name={`active_${r.id}`} defaultChecked={r.active} aria-label="চালু" className="w-4 h-4" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-3 sticky bottom-0 bg-white border-t"><Submit className="btn btn-brand">সব সেভ করুন ({rows.length})</Submit></div>
          </>
        )}
      </form>
    </div>
  );
}
