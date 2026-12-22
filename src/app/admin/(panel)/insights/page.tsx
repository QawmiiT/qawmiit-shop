import Link from "next/link";
import { Activity, Users, Eye, ShoppingCart, CreditCard, PackageCheck, Radio, Smartphone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel, Stat, Empty } from "@/components/admin/ui";
import { LiveRefresh } from "@/components/admin/live-refresh";

export const metadata = { title: "Insights" };
const RANGES = [["0", "আজ"], ["1", "গতকাল"], ["7", "৭ দিন"], ["30", "৩০ দিন"], ["90", "৯০ দিন"]] as const;
const SRC: Record<string, string> = { facebook: "Facebook", google: "Google", tiktok: "TikTok", youtube: "YouTube", direct: "Direct / সরাসরি", other: "অন্যান্য" };
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "—");

export default async function Page({ searchParams }: PageProps<"/admin/insights">) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const r = RANGES.some(([k]) => k === sp.r) ? String(sp.r) : "7";
  // [from, to) in Dhaka days, expressed for SQL (server stores UTC)
  const from = r === "0" ? "CONVERT_TZ(DATE(CONVERT_TZ(now(),'+00:00','+06:00')),'+06:00','+00:00')"
    : r === "1" ? "CONVERT_TZ(DATE(CONVERT_TZ(now(),'+00:00','+06:00')) - INTERVAL 1 DAY,'+06:00','+00:00')"
    : `now() - INTERVAL ${Number(r)} DAY`;
  const to = r === "1" ? "CONVERT_TZ(DATE(CONVERT_TZ(now(),'+00:00','+06:00')),'+06:00','+00:00')" : "now() + INTERVAL 1 MINUTE";
  const W = `created_at >= ${from} AND created_at < ${to}`;
  const [tot, orders, sources, products, devices, live, livePages] = await Promise.all([
    one<{ visitors: number; views: number; carts: number; checkouts: number }>(
      `SELECT count(DISTINCT sid) visitors, SUM(event='view') views, count(DISTINCT IF(event='cart', sid, NULL)) carts, count(DISTINCT IF(event='checkout', sid, NULL)) checkouts FROM page_views WHERE ${W}`,
    ),
    one<{ n: number; amount: number; delivered: number }>(`SELECT count(*) n, COALESCE(SUM(total),0) amount, SUM(status='delivered') delivered FROM orders WHERE ${W} AND status NOT IN ('trash','fake')`),
    q<{ source: string; visitors: number; carts: number; checkouts: number; purchases: number }>(
      `SELECT source, count(DISTINCT sid) visitors, count(DISTINCT IF(event='cart', sid, NULL)) carts, count(DISTINCT IF(event='checkout', sid, NULL)) checkouts, count(DISTINCT IF(event='purchase', sid, NULL)) purchases
       FROM page_views WHERE ${W} GROUP BY source ORDER BY visitors DESC LIMIT 12`,
    ),
    q<{ id: number; name: string; slug: string; views: number; carts: number; sold: number; revenue: number }>(
      `SELECT p.id, p.name, p.slug, COALESCE(v.views,0) views, COALESCE(v.carts,0) carts, COALESCE(s.qty,0) sold, COALESCE(s.revenue,0) revenue
       FROM products p
       LEFT JOIN (SELECT product_id, count(DISTINCT IF(event='view', sid, NULL)) views, count(DISTINCT IF(event='cart', sid, NULL)) carts FROM page_views WHERE ${W} AND product_id IS NOT NULL GROUP BY product_id) v ON v.product_id = p.id
       LEFT JOIN (SELECT i.product_id, SUM(i.qty) qty, SUM(i.total) revenue FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.created_at >= ${from} AND o.created_at < ${to} AND o.status NOT IN ('trash','fake','cancelled') GROUP BY i.product_id) s ON s.product_id = p.id
       WHERE v.views > 0 OR s.qty > 0 ORDER BY revenue DESC, views DESC LIMIT 20`,
    ),
    q<{ device: string; n: number }>(`SELECT device, count(DISTINCT sid) n FROM page_views WHERE ${W} GROUP BY device`),
    one<{ n: number; ads: number }>(`SELECT count(DISTINCT sid) n, count(DISTINCT IF(source IN ('facebook','google','tiktok'), sid, NULL)) ads FROM page_views WHERE created_at > now() - INTERVAL 5 MINUTE`),
    q<{ path: string; n: number }>(`SELECT path, count(DISTINCT sid) n FROM page_views WHERE created_at > now() - INTERVAL 5 MINUTE GROUP BY path ORDER BY n DESC LIMIT 8`),
  ]);
  const N = (x: unknown) => Number(x ?? 0);
  const visitors = N(tot?.visitors);
  const devTotal = devices.reduce((a, d) => a + N(d.n), 0);
  return (
    <div className="space-y-4">
      <PageHead title="Insights" icon={Activity}><LiveRefresh seconds={10} /></PageHead>
      <div className="flex flex-wrap gap-2 text-sm">
        {RANGES.map(([k, l]) => <Link key={k} href={`/admin/insights?r=${k}`} className={`btn py-1.5 ${r === k ? "btn-brand" : "btn-ghost"}`}>{l}</Link>)}
      </div>

      <Panel title="Live: এই মুহূর্তে সাইটে">
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex items-center gap-3"><Radio className="text-rose-500 animate-pulse" /><div><p className="text-3xl font-bold">{N(live?.n)}</p><p className="text-xs text-slate-500">গত ৫ মিনিটে · বিজ্ঞাপন থেকে {N(live?.ads)}</p></div></div>
          <ul className="text-sm flex-1 min-w-60 space-y-1">
            {livePages.length ? livePages.map((p) => <li key={p.path} className="flex justify-between gap-2"><span className="truncate">{p.path}</span><b>{p.n}</b></li>) : <li className="text-slate-400">এখন কেউ নেই</li>}
          </ul>
        </div>
      </Panel>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <Stat label="ভিজিটর" value={visitors} icon={Users} />
        <Stat label="পেজ ভিউ" value={N(tot?.views)} icon={Eye} />
        <Stat label="কার্টে যোগ" value={N(tot?.carts)} sub={pct(N(tot?.carts), visitors)} icon={ShoppingCart} />
        <Stat label="চেকআউটে গেছে" value={N(tot?.checkouts)} sub={pct(N(tot?.checkouts), visitors)} icon={CreditCard} />
        <Stat label="অর্ডার" value={N(orders?.n)} sub={`কনভার্শন ${pct(N(orders?.n), visitors)}`} icon={PackageCheck} />
        <Stat label="সেল" value={tk(N(orders?.amount))} sub={`ডেলিভারড ${N(orders?.delivered)}`} icon={Activity} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Panel title="কোথা থেকে কাস্টমার আসছে (Ads & source)" className="lg:col-span-2 overflow-x-auto">
          {!sources.length ? <Empty text="এখনো ডাটা নেই। সাইটে ভিজিট হলে এখানে দেখাবে।" /> : (
            <table className="admin text-sm"><thead><tr><th>সোর্স</th><th>ভিজিটর</th><th>কার্ট</th><th>চেকআউট</th><th>অর্ডার</th><th>কনভার্শন</th></tr></thead><tbody>
              {sources.map((s) => <tr key={s.source}><td>{SRC[s.source] ?? s.source}</td><td>{s.visitors}</td><td>{s.carts}</td><td>{s.checkouts}</td><td>{s.purchases}</td><td>{pct(N(s.purchases), N(s.visitors))}</td></tr>)}
            </tbody></table>
          )}
        </Panel>
        <Panel title="ডিভাইস">
          {devices.map((d) => (
            <div key={d.device} className="mb-2 text-sm">
              <div className="flex justify-between"><span className="flex items-center gap-1"><Smartphone size={14} /> {d.device === "mobile" ? "মোবাইল" : "কম্পিউটার"}</span><span>{pct(N(d.n), devTotal)}</span></div>
              <div className="h-2 rounded bg-slate-100 mt-1"><div className="h-2 rounded bg-brand" style={{ width: pct(N(d.n), devTotal) }} /></div>
            </div>
          ))}
          {!devices.length && <p className="text-sm text-slate-400">ডাটা নেই</p>}
        </Panel>
      </div>

      <Panel title="প্রোডাক্ট: কোনটা জিতছে, কোনটা লিক করছে" className="overflow-x-auto">
        {!products.length ? <Empty text="এখনো ডাটা নেই" /> : (
          <table className="admin text-sm"><thead><tr><th>প্রোডাক্ট</th><th>ভিউ</th><th>কার্ট</th><th>বিক্রি</th><th>সেল</th><th>ভিউ → বিক্রি</th></tr></thead><tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/product/${p.slug}`} target="_blank" className="line-clamp-1 max-w-96">{p.name}</Link></td>
                <td>{p.views}</td><td>{p.carts}</td><td>{p.sold}</td><td>{tk(N(p.revenue))}</td>
                <td className={N(p.views) > 20 && !N(p.sold) ? "text-rose-600 font-semibold" : ""}>{pct(N(p.sold), N(p.views))}{N(p.views) > 20 && !N(p.sold) ? " ⚠ দেখছে কিন্তু কিনছে না" : ""}</td>
              </tr>
            ))}
          </tbody></table>
        )}
      </Panel>
      <p className="text-xs text-slate-500">এই হিসাব আপনার নিজের সার্ভারে রাখা হয়, কোনো থার্ড পার্টি নেই। কাস্টমারের IP বা ব্যক্তিগত তথ্য রাখা হয় না।</p>
    </div>
  );
}
