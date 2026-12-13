import Link from "next/link";
import { LayoutTemplate, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { loadSettings } from "@/lib/settings";
import { setLandingHome } from "../../actions/misc";

export const metadata = { title: "ল্যান্ডিং পেজ" };

export default async function Page() {
  await requireAdmin("marketing");
  const rows = await q<{ id: number; title: string; slug: string; active: boolean; product: string | null; orders: number; sales: number }>(
    `SELECT l.id, l.title, l.slug, l.active, p.name product, count(o.id) orders, COALESCE(sum(o.total),0) sales
     FROM landing_pages l LEFT JOIN products p ON p.id=l.product_id LEFT JOIN orders o ON o.landing_id=l.id AND o.status NOT IN ('cancelled','fake','trash')
     GROUP BY l.id, p.name ORDER BY l.id DESC`,
  );
  const home = String((await loadSettings()).sf.home?.landingHome ?? "");
  return (
    <div>
      {home && <p className="card p-3 mb-3 text-sm bg-sky-50">এখন হোমপেজে দেখাচ্ছে: <b>/lp/{home}</b> <form action={setLandingHome.bind(null, "")} className="inline"><Submit className="text-brand underline ml-2">সাধারণ হোমপেজে ফিরুন</Submit></form></p>}
      <PageHead title="ল্যান্ডিং পেজ" icon={LayoutTemplate}><Link href="/admin/landing/new" className="btn btn-brand">+ নতুন ল্যান্ডিং পেজ</Link></PageHead>
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin"><thead><tr><th>টাইটেল</th><th>প্রোডাক্ট</th><th>অর্ডার</th><th>সেল</th><th></th></tr></thead><tbody>
            {rows.map((l) => (
              <tr key={l.id}><td><Link className="text-brand font-medium" href={`/admin/landing/${l.id}`}>{l.title}</Link> {!l.active && <span className="text-xs">(বন্ধ)</span>}<p className="text-xs text-slate-500">/lp/{l.slug}</p></td>
                <td>{l.product}</td><td>{l.orders}</td><td>{tk(l.sales)}</td>
                <td><div className="flex items-center gap-2">
                  {l.active && (home === l.slug ? <span className="text-xs font-semibold text-emerald-700">🏠 হোমপেজ</span> : <form action={setLandingHome.bind(null, l.slug)}><Submit className="btn btn-ghost py-1 px-2 text-xs">Set as Home</Submit></form>)}
                  <Link href={`/lp/${l.slug}`} target="_blank" className="text-slate-500" aria-label="দেখুন"><ExternalLink size={16} /></Link>
                </div></td></tr>
            ))}
          </tbody></table>
        )}
      </div>
    </div>
  );
}
