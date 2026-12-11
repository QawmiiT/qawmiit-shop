import Link from "next/link";
import { Users, Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate, tk } from "@/lib/format";
import { PageHead, Pager, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { toggleCustomerBlock } from "../../actions/misc";

export const metadata = { title: "কাস্টমার" };

export default async function Page({ searchParams }: PageProps<"/admin/customers">) {
  await requireAdmin("customers");
  const sp = await searchParams;
  const term = String(sp.q || "");
  const sort = sp.sort === "spent" ? "total_spent DESC" : sp.sort === "orders" ? "total_orders DESC" : "id DESC";
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = await q<{ id: number; name: string | null; phone: string; address: string | null; total_orders: number; total_spent: number; blocked: boolean; created_at: string; delivered: number; n: number }>(
    `SELECT c.*, (SELECT count(*)::int FROM orders o WHERE o.phone=c.phone AND o.status='delivered') delivered, count(*) OVER()::int n
     FROM customers c WHERE ($1 = '' OR c.phone ILIKE '%'||$1||'%' OR c.name ILIKE '%'||$1||'%') ORDER BY ${sort} LIMIT 50 OFFSET $2`,
    [term, (page - 1) * 50],
  );
  return (
    <div>
      <PageHead title="কাস্টমার" icon={Users}><a href="/admin/export/customers" className="btn btn-ghost"><Download size={16} /> CSV এক্সপোর্ট</a></PageHead>
      <form className="card p-3 mb-3 flex gap-2">
        <input name="q" defaultValue={term} className="input" placeholder="নাম বা ফোন" aria-label="খুঁজুন" />
        <select name="sort" defaultValue={String(sp.sort || "")} className="input w-auto" aria-label="সর্ট"><option value="">নতুন</option><option value="spent">সবচেয়ে বেশি কেনাকাটা</option><option value="orders">সবচেয়ে বেশি অর্ডার</option></select>
        <button className="btn btn-brand">খুঁজুন</button>
      </form>
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin"><thead><tr><th>নাম</th><th>ফোন</th><th>অর্ডার</th><th>মোট কেনা</th><th>যোগদান</th><th></th></tr></thead><tbody>
            {rows.map((c) => (
              <tr key={c.id} className={c.blocked ? "bg-rose-50" : ""}>
                <td><p className="font-medium">{c.name}</p><p className="text-xs text-slate-500 line-clamp-1">{c.address}</p></td>
                <td><Link className="text-brand" href={`/admin/orders?q=${c.phone}`}>{c.phone}</Link></td>
                <td>{c.total_orders} <span className="text-xs text-slate-500">({c.delivered} ডেলিভারড)</span></td>
                <td>{tk(c.total_spent)}</td>
                <td className="text-xs">{fmtDate(c.created_at)}</td>
                <td><form action={toggleCustomerBlock}><input type="hidden" name="id" value={c.id} /><Submit className={`btn py-1 text-xs ${c.blocked ? "btn-ghost" : "btn-danger"}`}>{c.blocked ? "আনব্লক" : "ব্লক"}</Submit></form></td>
              </tr>
            ))}
          </tbody></table>
        )}
      </div>
      <Pager page={page} pages={Math.ceil((rows[0]?.n ?? 0) / 50)} href={(p) => `?q=${term}&sort=${sp.sort || ""}&page=${p}`} />
    </div>
  );
}
