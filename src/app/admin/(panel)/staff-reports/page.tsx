import { ClipboardCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { statusSet } from "@/lib/format";
import { loadSettings } from "@/lib/settings";
import { PageHead } from "@/components/admin/ui";
import { PrintButton } from "@/components/admin/print-button";

export const metadata = { title: "Staff Reports" };

export default async function Page({ searchParams }: PageProps<"/admin/staff-reports">) {
  await requireAdmin("employees");
  const sp = await searchParams;
  const today = new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  const from = String(sp.from || today);
  const to = String(sp.to || today);
  const type = String(sp.type || "");
  const { list, label: STATUS_LABEL } = statusSet((await loadSettings()).backend.customStatus);
  const cols = list.filter((s) => s !== "trash");
  const rows = await q<Record<string, number> & { name: string; total: number; commission: number }>(
    `SELECT a.name, count(o.id) total, a.commission * COUNT(CASE WHEN o.status='delivered' THEN 1 END) commission, ${cols.map((s) => `COUNT(CASE WHEN o.status='${s}' THEN 1 END) \`${s}\``).join(", ")}
       FROM admins a JOIN orders o ON o.assigned_to = a.id
      WHERE DATE(CONVERT_TZ(o.created_at,'+00:00','+06:00')) BETWEEN $1 AND $2 AND o.status <> 'trash'
        AND ($3 = '' OR ($3 = 'admin' AND a.role IN ('owner','manager')) OR ($3 = 'employee' AND a.role = 'staff'))
      GROUP BY a.id, a.name, a.commission ORDER BY a.name`,
    [from, to, type],
  );
  const sum = (k: string) => rows.reduce((a, r) => a + Number(r[k] || 0), 0);
  return (
    <div className="space-y-4">
      <PageHead title="Staff Reports" icon={ClipboardCheck}><PrintButton /></PageHead>
      <p className="text-sm text-slate-500 -mt-3">View employee order statistics</p>
      <form className="card p-3 flex flex-wrap gap-2 items-end text-sm print:hidden">
        <div><label className="label">Start Date</label><input type="date" name="from" defaultValue={from} className="input" /></div>
        <div><label className="label">End Date</label><input type="date" name="to" defaultValue={to} className="input" /></div>
        <div><label className="label">Type</label><select name="type" defaultValue={type} className="input"><option value="">All</option><option value="admin">Admin</option><option value="employee">Employee</option></select></div>
        <button className="btn btn-brand">Submit</button>
        <a href="/admin/staff-reports" className="btn btn-ghost">Clear</a>
      </form>
      <div className="card overflow-x-auto">
        <table className="admin">
          <thead><tr><th>Name</th><th>Total Order</th>{cols.map((s) => <th key={s}>{STATUS_LABEL[s]}</th>)}<th>কমিশন ৳</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.name}><td className="font-semibold">{r.name}</td><td>{r.total}</td>{cols.map((s) => <td key={s}>{r[s]}</td>)}<td>{Number(r.commission)}</td></tr>)}
            <tr className="font-bold bg-slate-50"><td>Total</td><td>{sum("total")}</td>{cols.map((s) => <td key={s}>{sum(s)}</td>)}<td>{sum("commission")}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">অর্ডার যে এমপ্লয়ীকে অ্যাসাইন করা আছে তার নামে গোনা হয়। Settings › Backend Customize থেকে অটো অ্যাসাইন চালু করতে পারেন।</p>
    </div>
  );
}
