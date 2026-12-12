import Link from "next/link";
import { LayoutTemplate, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Empty } from "@/components/admin/ui";

export const metadata = { title: "ল্যান্ডিং পেজ" };

export default async function Page() {
  await requireAdmin("marketing");
  const rows = await q<{ id: number; title: string; slug: string; active: boolean; product: string | null; orders: number; sales: number }>(
    `SELECT l.id, l.title, l.slug, l.active, p.name product, count(o.id) orders, COALESCE(sum(o.total),0) sales
     FROM landing_pages l LEFT JOIN products p ON p.id=l.product_id LEFT JOIN orders o ON o.landing_id=l.id AND o.status NOT IN ('cancelled','fake','trash')
     GROUP BY l.id, p.name ORDER BY l.id DESC`,
  );
  return (
    <div>
      <PageHead title="ল্যান্ডিং পেজ" icon={LayoutTemplate}><Link href="/admin/landing/new" className="btn btn-brand">+ নতুন ল্যান্ডিং পেজ</Link></PageHead>
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin"><thead><tr><th>টাইটেল</th><th>প্রোডাক্ট</th><th>অর্ডার</th><th>সেল</th><th></th></tr></thead><tbody>
            {rows.map((l) => (
              <tr key={l.id}><td><Link className="text-brand font-medium" href={`/admin/landing/${l.id}`}>{l.title}</Link> {!l.active && <span className="text-xs">(বন্ধ)</span>}<p className="text-xs text-slate-500">/lp/{l.slug}</p></td>
                <td>{l.product}</td><td>{l.orders}</td><td>{tk(l.sales)}</td>
                <td><Link href={`/lp/${l.slug}`} target="_blank" className="text-slate-500"><ExternalLink size={16} /></Link></td></tr>
            ))}
          </tbody></table>
        )}
      </div>
    </div>
  );
}
