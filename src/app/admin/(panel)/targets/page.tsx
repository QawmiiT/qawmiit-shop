import { Target } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveTarget } from "../../actions/misc";

export const metadata = { title: "টার্গেট" };

export default async function Page() {
  await requireAdmin("reports");
  const rows = await q<{ month: string; sales_target: number; order_target: number; sales: number; orders: number }>(
    `SELECT t.*, COALESCE((SELECT sum(total) FROM orders o WHERE DATE_FORMAT(CONVERT_TZ(o.created_at,'+00:00','+06:00'),'%Y-%m')=t.month AND status NOT IN ('cancelled','returned','fake','trash','lost')),0) sales,
      (SELECT count(*) FROM orders o WHERE DATE_FORMAT(CONVERT_TZ(o.created_at,'+00:00','+06:00'),'%Y-%m')=t.month AND status NOT IN ('cancelled','returned','fake','trash','lost')) orders
     FROM targets t ORDER BY month DESC LIMIT 24`,
  );
  const thisMonth = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 7);
  return (
    <div className="space-y-4">
      <PageHead title="টার্গেট ম্যানেজমেন্ট" icon={Target} />
      <Panel title="মাসিক টার্গেট সেট করুন">
        <form action={saveTarget} className="grid sm:grid-cols-4 gap-2 items-end text-sm">
          <div><label className="label">মাস</label><input type="month" name="month" defaultValue={thisMonth} className="input" required /></div>
          <div><label className="label">সেল টার্গেট ৳</label><input type="number" name="sales_target" className="input" required /></div>
          <div><label className="label">অর্ডার টার্গেট</label><input type="number" name="order_target" className="input" required /></div>
          <Submit className="btn btn-brand py-2">সেভ</Submit>
        </form>
      </Panel>
      <Panel>
        <table className="admin"><thead><tr><th>মাস</th><th>সেল</th><th>অর্ডার</th></tr></thead><tbody>{rows.map((r) => {
          const sp = Math.min(100, Math.round((r.sales / Math.max(1, r.sales_target)) * 100));
          const op = Math.min(100, Math.round((r.orders / Math.max(1, r.order_target)) * 100));
          return (
            <tr key={r.month}><td>{r.month}</td>
              <td>{tk(r.sales)} / {tk(r.sales_target)} <div className="h-1.5 bg-slate-100 rounded mt-1 w-40"><div className="h-1.5 bg-teal-600 rounded" style={{ width: `${sp}%` }} /></div></td>
              <td>{r.orders} / {r.order_target} <div className="h-1.5 bg-slate-100 rounded mt-1 w-40"><div className="h-1.5 bg-amber-500 rounded" style={{ width: `${op}%` }} /></div></td></tr>
          );
        })}</tbody></table>
      </Panel>
    </div>
  );
}
