import Link from "next/link";
import { Newspaper } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Empty } from "@/components/admin/ui";

export const metadata = { title: "ব্লগ" };

export default async function Page() {
  await requireAdmin("website");
  const rows = await q<{ id: number; title: string; slug: string; published: boolean; created_at: string; cat: string | null }>("SELECT b.id, b.title, b.slug, b.published, b.created_at, c.name cat FROM blog_posts b LEFT JOIN blog_categories c ON c.id=b.category_id ORDER BY b.id DESC");
  return (
    <div>
      <PageHead title="ব্লগ" icon={Newspaper}>
        <Link href="/admin/blog-categories" className="btn btn-ghost">ক্যাটাগরি</Link>
        <Link href="/admin/blog/new" className="btn btn-brand">+ নতুন পোস্ট</Link>
      </PageHead>
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin"><tbody>{rows.map((r) => (
            <tr key={r.id}><td><Link href={`/admin/blog/${r.id}`} className="text-brand font-medium">{r.title}</Link><p className="text-xs text-slate-500">/blog/{r.slug}</p></td><td>{r.cat}</td><td>{r.published ? "✅ প্রকাশিত" : "📝 ড্রাফট"}</td><td className="text-xs">{fmtDate(r.created_at)}</td></tr>
          ))}</tbody></table>
        )}
      </div>
    </div>
  );
}
