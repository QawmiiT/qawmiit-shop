import { ImportWoo } from "@/components/admin/import-woo";
import Link from "next/link";
import { Package, Copy, Check as CheckIcon } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Empty, Pager } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { duplicateFromList, quickPrice, toggleProductFlag } from "../../actions/catalog";

export const metadata = { title: "প্রোডাক্ট" };

const TAGS = [
  ["hot_deal", "🔥 হট"],
  ["special_deal", "✨ স্পেশাল"],
  ["is_latest", "🆕 লেটেস্ট"],
] as const;

type Row = {
  id: number; name: string; sku: string | null; price: number; sale_price: number | null; stock: number; active: boolean; featured: boolean; images: string[]; sold: number;
  cat: string | null; n: number; hot_deal: boolean; special_deal: boolean; is_latest: boolean; track_inventory: boolean; availability: string;
};

function Toggle({ id, flag, on, children }: { id: number; flag: string; on: boolean; children: React.ReactNode }) {
  return (
    <form action={toggleProductFlag.bind(null, id, flag)}>
      <button className={`text-[11px] rounded-full px-2 py-0.5 border whitespace-nowrap ${on ? "bg-brand text-white border-brand" : "bg-white text-slate-500 border-slate-300"}`} aria-pressed={on}>{children}</button>
    </form>
  );
}

export default async function Products({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin("products");
  const sp = await searchParams;
  const term = String(sp.q || "");
  const cat = Number(sp.cat) || 0;
  const tag = TAGS.some(([k]) => k === sp.tag) ? String(sp.tag) : "";
  const per = [20, 50, 100, 200].includes(Number(sp.per)) ? Number(sp.per) : 50;
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, cats] = await Promise.all([
    q<Row>(
      `SELECT p.id, p.name, p.sku, p.price, p.sale_price, p.stock, p.active, p.featured, p.images, p.sold, p.hot_deal, p.special_deal, p.is_latest, p.track_inventory, p.availability,
         c.name cat, count(*) OVER() n
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE ($1 = '' OR p.name LIKE '%' || $1 || '%' OR p.sku LIKE '%' || $1 || '%')
         AND ($2 = 0 OR p.category_id = $2 OR JSON_CONTAINS(p.extra_categories, CAST($2 AS CHAR)))
         ${tag ? `AND p.${tag}` : ""}
       ORDER BY p.id DESC LIMIT ${per} OFFSET $3`,
      [term, cat, (page - 1) * per],
    ),
    q<{ id: number; name: string }>("SELECT id, name FROM categories ORDER BY name"),
  ]);
  const qs = (o: Record<string, string | number>) => "?" + new URLSearchParams(Object.entries({ q: term, cat, tag, per, ...o }).map(([k, v]) => [k, String(v)])).toString();
  return (
    <div>
      <PageHead title="প্রোডাক্ট" icon={Package}><ImportWoo /><Link href="/admin/products/new" className="btn btn-brand">+ নতুন প্রোডাক্ট</Link></PageHead>
      <form className="card p-3 mb-3 flex flex-wrap gap-2">
        <input name="q" defaultValue={term} className="input flex-1 min-w-48" placeholder="নাম বা SKU" aria-label="খুঁজুন" />
        <select name="cat" defaultValue={cat} className="input w-auto!" aria-label="ক্যাটাগরি"><option value={0}>সব ক্যাটাগরি</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="tag" defaultValue={tag} className="input w-auto!" aria-label="ট্যাগ"><option value="">সব ট্যাগ</option>{TAGS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        <select name="per" defaultValue={per} className="input w-auto!" aria-label="প্রতি পেজে">{[20, 50, 100, 200].map((n) => <option key={n} value={n}>{n} / পেজ</option>)}</select>
        <button className="btn btn-brand">খুঁজুন</button>
      </form>
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin">
            <thead><tr><th></th><th>নাম</th><th>ক্যাটাগরি</th><th>দাম / অফার দাম</th><th>স্টক</th><th>বিক্রি</th><th>ট্যাগ</th><th>স্ট্যাটাস</th><th></th></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <td>{p.images[0] && <img src={p.images[0]} alt="" className="w-10 h-10 rounded object-cover" />}</td>
                <td className="min-w-44"><Link href={`/admin/products/${p.id}`} className="font-medium text-brand">{p.name}</Link><p className="text-xs text-slate-500">{p.sku}</p></td>
                <td>{p.cat ?? "—"}</td>
                <td>
                  <form action={quickPrice.bind(null, p.id)} className="flex items-center gap-1">
                    <input name="price" type="number" defaultValue={p.price} className="input py-1 px-2 w-20!" aria-label="দাম" required />
                    <input name="sale_price" type="number" defaultValue={p.sale_price ?? ""} className="input py-1 px-2 w-20!" aria-label="অফার দাম" placeholder="অফার" />
                    <Submit className="btn btn-ghost py-1 px-1.5" title="দাম সেভ"><CheckIcon size={14} /></Submit>
                  </form>
                </td>
                <td>
                  <span className={p.track_inventory && p.stock <= 5 ? "text-rose-600 font-semibold" : ""}>{p.track_inventory ? p.stock : "∞"}</span>
                  {p.availability === "pre_order" && <p className="text-[11px] text-amber-700">প্রি-অর্ডার</p>}
                  <div className="mt-1"><Toggle id={p.id} flag="track_inventory" on={p.track_inventory}>ট্র্যাক</Toggle></div>
                </td>
                <td>{p.sold}</td>
                <td><div className="flex flex-col gap-1">{TAGS.map(([k, t]) => <Toggle key={k} id={p.id} flag={k} on={p[k]}>{t}</Toggle>)}</div></td>
                <td>
                  <div className="flex flex-col gap-1">
                    <Toggle id={p.id} flag="active" on={p.active}>{p.active ? "✅ চালু" : "⏸ বন্ধ"}</Toggle>
                    <Toggle id={p.id} flag="featured" on={p.featured}>⭐ ফিচার্ড</Toggle>
                  </div>
                </td>
                <td>
                  <form action={duplicateFromList.bind(null, p.id)}>
                    <Submit className="btn btn-ghost py-1 px-2 text-xs" title="কপি করুন"><Copy size={14} /> কপি</Submit>
                  </form>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <Pager page={page} pages={Math.ceil((rows[0]?.n ?? 0) / per)} href={(n) => qs({ page: n })} />
    </div>
  );
}
