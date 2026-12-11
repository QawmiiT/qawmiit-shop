import { BarChart3, Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";

export const metadata = { title: "রিপোর্ট" };

export default async function Page({ searchParams }: PageProps<"/admin/reports">) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const from = String(sp.from || today.slice(0, 8) + "01");
  const to = String(sp.to || today);
  const range = "(o.created_at AT TIME ZONE 'Asia/Dhaka')::date BETWEEN $1::date AND $2::date";
  const [daily, products, sources, staff, statuses, landing] = await Promise.all([
    q<{ d: string; n: number; v: number }>(`SELECT to_char((o.created_at AT TIME ZONE 'Asia/Dhaka')::date,'DD Mon') d, count(*)::int n, sum(total)::int v FROM orders o WHERE ${range} AND status<>'cancelled' GROUP BY 1, (o.created_at AT TIME ZONE 'Asia/Dhaka')::date ORDER BY (o.created_at AT TIME ZONE 'Asia/Dhaka')::date`, [from, to]),
    q<{ name: string; qty: number; v: number; profit: number }>(`SELECT i.name, sum(i.qty)::int qty, sum(i.total)::int v, sum(i.total - COALESCE(i.cost,0)*i.qty)::int profit FROM order_items i JOIN orders o ON o.id=i.order_id WHERE ${range} AND o.status NOT IN ('cancelled','returned') GROUP BY i.name ORDER BY v DESC LIMIT 20`, [from, to]),
    q<{ source: string; n: number; v: number }>(`SELECT source, count(*)::int n, sum(total)::int v FROM orders o WHERE ${range} GROUP BY source ORDER BY n DESC`, [from, to]),
    q<{ name: string; n: number; delivered: number; cancelled: number }>(`SELECT COALESCE(a.name,'Unassigned') name, count(*)::int n, count(*) FILTER (WHERE o.status='delivered')::int delivered, count(*) FILTER (WHERE o.status IN ('cancelled','returned'))::int cancelled FROM orders o LEFT JOIN admins a ON a.id=o.assigned_to WHERE ${range} GROUP BY 1 ORDER BY n DESC`, [from, to]),
    q<{ status: string; n: number; v: number }>(`SELECT status, count(*)::int n, sum(total)::int v FROM orders o WHERE ${range} GROUP BY status ORDER BY n DESC`, [from, to]),
    q<{ title: string; n: number; v: number }>(`SELECT l.title, count(o.id)::int n, COALESCE(sum(o.total),0)::int v FROM landing_pages l LEFT JOIN orders o ON o.landing_id=l.id AND ${range} GROUP BY l.title ORDER BY n DESC`, [from, to]),
  ]);
  const max = Math.max(1, ...daily.map((d) => d.v));
  const totalN = statuses.reduce((a, b) => a + b.n, 0);
  return (
    <div className="space-y-4">
      <PageHead title="রিপোর্ট" icon={BarChart3}>
        <form className="flex gap-2"><input type="date" name="from" defaultValue={from} className="input" aria-label="থেকে" /><input type="date" name="to" defaultValue={to} className="input" aria-label="পর্যন্ত" /><button className="btn btn-brand">দেখুন</button></form>
        <a href="/admin/export/orders" className="btn btn-ghost"><Download size={16} /> অর্ডার CSV</a>
      </PageHead>
      <Panel title="দৈনিক সেল">
        <div className="flex items-end gap-1 h-40">{daily.map((d) => <div key={d.d} className="flex-1 bg-teal-600/80 rounded-t" style={{ height: `${(d.v / max) * 100}%` }} title={`${d.d}: ${tk(d.v)} (${d.n})`} />)}</div>
      </Panel>
      <div className="grid lg:grid-cols-2 gap-4">
        <Panel title="স্ট্যাটাস ও ডেলিভারি রেট">
          <table className="admin"><tbody>{statuses.map((s) => <tr key={s.status}><td>{s.status}</td><td>{s.n}</td><td>{Math.round((s.n / Math.max(1, totalN)) * 100)}%</td><td>{tk(s.v)}</td></tr>)}</tbody></table>
        </Panel>
        <Panel title="অর্ডার সোর্স">
          <table className="admin"><tbody>{sources.map((s) => <tr key={s.source}><td>{s.source}</td><td>{s.n} অর্ডার</td><td>{tk(s.v)}</td></tr>)}</tbody></table>
        </Panel>
        <Panel title="প্রোডাক্ট অনুযায়ী সেল ও প্রফিট">
          <table className="admin"><thead><tr><th>প্রোডাক্ট</th><th>পিস</th><th>সেল</th><th>প্রফিট</th></tr></thead><tbody>{products.map((p) => <tr key={p.name}><td>{p.name}</td><td>{p.qty}</td><td>{tk(p.v)}</td><td>{tk(p.profit)}</td></tr>)}</tbody></table>
        </Panel>
        <Panel title="এমপ্লয়ী পারফরম্যান্স">
          <table className="admin"><thead><tr><th>এমপ্লয়ী</th><th>অর্ডার</th><th>ডেলিভারড</th><th>ক্যান্সেল/রিটার্ন</th><th>সাকসেস</th></tr></thead><tbody>{staff.map((s) => <tr key={s.name}><td>{s.name}</td><td>{s.n}</td><td>{s.delivered}</td><td>{s.cancelled}</td><td>{Math.round((s.delivered / Math.max(1, s.delivered + s.cancelled)) * 100)}%</td></tr>)}</tbody></table>
        </Panel>
        <Panel title="ল্যান্ডিং পেজ কনভার্শন">
          <table className="admin"><tbody>{landing.map((l) => <tr key={l.title}><td>{l.title}</td><td>{l.n} অর্ডার</td><td>{tk(l.v)}</td></tr>)}</tbody></table>
        </Panel>
      </div>
    </div>
  );
}
