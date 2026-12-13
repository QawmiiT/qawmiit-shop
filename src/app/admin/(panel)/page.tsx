import Link from "next/link";
import { LayoutDashboard, ShoppingBag, Banknote, Clock, ShoppingCart, TrendingUp, AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel, Stat, StatusBadge } from "@/components/admin/ui";
import { LiveRefresh } from "@/components/admin/live-refresh";

export const metadata = { title: "ড্যাশবোর্ড" };

export default async function Dashboard() {
  await requireAdmin("dashboard");
  const month = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 7);
  const [today, mon, pending, incomplete, statuses, days, top, low, target, profit, expense] = await Promise.all([
    one<{ n: number; v: number }>(`SELECT count(*) n, COALESCE(sum(total),0) v FROM orders WHERE status NOT IN ('cancelled','fake','trash') AND DATE(CONVERT_TZ(created_at,'+00:00','+06:00')) = DATE(CONVERT_TZ(now(),'+00:00','+06:00'))`),
    one<{ n: number; v: number }>(`SELECT count(*) n, COALESCE(sum(total),0) v FROM orders WHERE status NOT IN ('cancelled','returned','fake','trash','lost') AND DATE_FORMAT(CONVERT_TZ(created_at,'+00:00','+06:00'),'%Y-%m') = $1`, [month]),
    one<{ n: number }>("SELECT count(*) n FROM orders WHERE status IN ('pending','hold')"),
    one<{ n: number }>("SELECT count(*) n FROM incomplete_orders WHERE status = 'new'"),
    q<{ status: string; n: number }>("SELECT status, count(*) n FROM orders WHERE created_at > now() - INTERVAL 30 DAY GROUP BY status ORDER BY n DESC"),
    q<{ d: string; v: number; n: number }>(`SELECT DATE_FORMAT(d,'%d %b') d, COALESCE(sum(o.total),0) v, count(o.id) n FROM (SELECT DATE(CONVERT_TZ(now(),'+00:00','+06:00')) - INTERVAL seq DAY d FROM seq_0_to_13) days
       LEFT JOIN orders o ON DATE(CONVERT_TZ(o.created_at,'+00:00','+06:00')) = d AND o.status NOT IN ('cancelled','fake','trash') GROUP BY d ORDER BY d`),
    q<{ name: string; qty: number; v: number }>(`SELECT i.name, sum(i.qty) qty, sum(i.total) v FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.created_at > now() - INTERVAL 30 DAY AND o.status NOT IN ('cancelled','returned','fake','trash','lost') GROUP BY i.name ORDER BY qty DESC LIMIT 6`),
    q<{ id: number; name: string; stock: number }>("SELECT id, name, stock FROM products WHERE active AND NOT is_digital AND stock <= low_stock_alert ORDER BY stock LIMIT 8"),
    one<{ sales_target: number; order_target: number }>("SELECT sales_target, order_target FROM targets WHERE month=$1", [month]),
    one<{ p: number }>(`SELECT COALESCE(sum(i.total - COALESCE(i.cost,0)*i.qty),0) p FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.status='delivered' AND DATE_FORMAT(CONVERT_TZ(o.created_at,'+00:00','+06:00'),'%Y-%m')=$1`, [month]),
    one<{ e: number }>(`SELECT COALESCE(sum(amount),0) e FROM transactions WHERE type='expense' AND DATE_FORMAT(date,'%Y-%m')=$1`, [month]),
  ]);
  const [insight, byCat, topCust] = await Promise.all([
    one<{ aov: number; ret: number }>(`SELECT COALESCE(avg(total),0) aov,
      COALESCE(round(100.0 * count(DISTINCT CASE WHEN phone IN (SELECT phone FROM orders GROUP BY phone HAVING count(*) > 1) THEN phone END) / NULLIF(count(DISTINCT phone),0)),0) ret
      FROM orders WHERE status NOT IN ('cancelled','fake','trash') AND created_at > now() - INTERVAL 30 DAY`),
    q<{ name: string; v: number }>(`SELECT COALESCE(c.name,'অন্যান্য') name, sum(i.total) v FROM order_items i JOIN orders o ON o.id=i.order_id LEFT JOIN products p ON p.id=i.product_id LEFT JOIN categories c ON c.id=p.category_id
      WHERE o.created_at > now() - INTERVAL 30 DAY AND o.status NOT IN ('cancelled','returned','fake','trash','lost') GROUP BY 1 ORDER BY v DESC LIMIT 6`),
    q<{ name: string; phone: string; total_spent: number; total_orders: number }>("SELECT name, phone, total_spent, total_orders FROM customers ORDER BY total_spent DESC LIMIT 5"),
  ]);
  const [brk, districts, staff, calls, carts] = await Promise.all([
    one<{ gross: number; discount: number; delivery: number; returns: number; cancelled: number }>(`SELECT
        COALESCE(sum(CASE WHEN status NOT IN ('cancelled','fake','trash') THEN subtotal END),0) gross,
        COALESCE(sum(CASE WHEN status NOT IN ('cancelled','fake','trash') THEN discount END),0) discount,
        COALESCE(sum(CASE WHEN status NOT IN ('cancelled','fake','trash') THEN shipping END),0) delivery,
        COALESCE(sum(CASE WHEN status IN ('returned','lost') THEN total END),0) returns,
        COALESCE(sum(CASE WHEN status IN ('cancelled','fake') THEN total END),0) cancelled
      FROM orders WHERE created_at > now() - INTERVAL 30 DAY`),
    q<{ district: string; n: number; v: number }>(`SELECT district, count(*) n, sum(total) v FROM orders
      WHERE district IS NOT NULL AND district <> '' AND status NOT IN ('cancelled','fake','trash') AND created_at > now() - INTERVAL 30 DAY GROUP BY district ORDER BY n DESC LIMIT 5`),
    q<{ name: string; n: number; d: number }>(`SELECT a.name, count(o.id) n, COUNT(CASE WHEN o.status='delivered' THEN 1 END) d FROM orders o JOIN admins a ON a.id=o.assigned_to
      WHERE o.created_at > now() - INTERVAL 30 DAY AND o.status <> 'trash' GROUP BY a.id, a.name ORDER BY d DESC, n DESC LIMIT 5`),
    one<{ total: number; confirmed: number; service: number; no_answer: number }>(`SELECT count(*) total, COUNT(CASE WHEN status='confirmed' THEN 1 END) confirmed,
      COUNT(CASE WHEN status='service' THEN 1 END) service, COUNT(CASE WHEN status='no_answer' THEN 1 END) no_answer FROM call_logs WHERE created_at > now() - INTERVAL 30 DAY`),
    one<{ total: number; converted: number }>(`SELECT count(*) total, COUNT(CASE WHEN status='converted' THEN 1 END) converted FROM incomplete_orders WHERE created_at > now() - INTERVAL 30 DAY`),
  ]);
  const abandon = carts?.total ? Math.round(((carts.total - carts.converted) / carts.total) * 100) : 0;
  const net = (brk?.gross ?? 0) - (brk?.discount ?? 0) - (brk?.returns ?? 0) + (brk?.delivery ?? 0);
  const recent = await q<{ id: number; order_no: string; name: string; total: number; status: string }>("SELECT id, order_no, name, total, status FROM orders ORDER BY id DESC LIMIT 8");
  const max = Math.max(1, ...days.map((d) => d.v));
  const pct = (a: number, b?: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);

  return (
    <div className="space-y-5">
      <PageHead title="ড্যাশবোর্ড" icon={LayoutDashboard}>
        <LiveRefresh />
        <Link href="/admin/orders/new" className="btn btn-brand">+ নতুন অর্ডার</Link>
      </PageHead>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="আজকের অর্ডার" value={today?.n ?? 0} sub={tk(today?.v)} icon={ShoppingBag} />
        <Stat label="এই মাসের সেল" value={tk(mon?.v)} sub={`${mon?.n ?? 0} অর্ডার`} icon={Banknote} />
        <Stat label="পেন্ডিং / হোল্ড" value={<Link href="/admin/orders?status=pending">{pending?.n ?? 0}</Link>} icon={Clock} />
        <Stat label="নতুন ইনকমপ্লিট" value={<Link href="/admin/incomplete">{incomplete?.n ?? 0}</Link>} icon={ShoppingCart} />
        <Stat label="গড় অর্ডার ভ্যালু (৩০ দিন)" value={tk(insight?.aov)} icon={Banknote} />
        <Stat label="রিটার্নিং কাস্টমার রেট" value={`${insight?.ret ?? 0}%`} icon={TrendingUp} />
        <Stat label="সেল: ক্যাটাগরি অনুযায়ী" value={<span className="text-sm font-normal block space-y-0.5">{byCat.slice(0, 3).map((c) => <span key={c.name} className="flex justify-between gap-2"><span className="line-clamp-1">{c.name}</span><b>{tk(c.v)}</b></span>)}</span>} />
        <Stat label="টপ কাস্টমার" value={<span className="text-sm font-normal block space-y-0.5">{topCust.slice(0, 3).map((c) => <span key={c.phone} className="flex justify-between gap-2"><span className="line-clamp-1">{c.name || c.phone}</span><b>{tk(c.total_spent)}</b></span>)}</span>} />
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Panel title="গত ১৪ দিনের সেল" className="lg:col-span-2">
          <div className="flex items-end gap-1.5 h-44">
            {days.map((d) => (
              <div key={d.d} className="flex-1 flex flex-col items-center gap-1 group" title={`${d.d}: ${tk(d.v)} (${d.n})`}>
                <div className="w-full bg-teal-600/80 rounded-t group-hover:bg-teal-700" style={{ height: `${(d.v / max) * 100}%`, minHeight: 2 }} />
                <span className="text-[10px] text-slate-500 rotate-[-45deg] sm:rotate-0 whitespace-nowrap">{d.d.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="এই মাসের টার্গেট ও লাভ">
          {target ? (
            <div className="space-y-3 text-sm">
              <div><div className="flex justify-between"><span>সেল</span><span>{tk(mon?.v)} / {tk(target.sales_target)}</span></div><div className="h-2 bg-slate-100 rounded mt-1"><div className="h-2 bg-teal-600 rounded" style={{ width: `${pct(mon?.v ?? 0, target.sales_target)}%` }} /></div></div>
              <div><div className="flex justify-between"><span>অর্ডার</span><span>{mon?.n} / {target.order_target}</span></div><div className="h-2 bg-slate-100 rounded mt-1"><div className="h-2 bg-amber-500 rounded" style={{ width: `${pct(mon?.n ?? 0, target.order_target)}%` }} /></div></div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">টার্গেট সেট করা নেই। <Link className="text-brand" href="/admin/targets">সেট করুন</Link></p>
          )}
          <div className="mt-4 pt-4 border-t text-sm space-y-1">
            <p className="flex justify-between"><span className="flex items-center gap-1"><TrendingUp size={14} /> গ্রস প্রফিট (ডেলিভারড)</span><b>{tk(profit?.p)}</b></p>
            <p className="flex justify-between"><span>খরচ</span><b className="text-rose-600">-{tk(expense?.e)}</b></p>
            <p className="flex justify-between text-base"><span>নেট প্রফিট</span><b>{tk((profit?.p ?? 0) - (expense?.e ?? 0))}</b></p>
          </div>
        </Panel>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Panel title="সেলস ব্রেকডাউন (৩০ দিন)">
          <div className="text-sm space-y-1">
            <p className="flex justify-between"><span>গ্রস সেল</span><b>{tk(brk?.gross)}</b></p>
            <p className="flex justify-between"><span>ডিসকাউন্ট</span><b className="text-rose-600">-{tk(brk?.discount)}</b></p>
            <p className="flex justify-between"><span>রিটার্ন / লস্ট</span><b className="text-rose-600">-{tk(brk?.returns)}</b></p>
            <p className="flex justify-between"><span>ডেলিভারি চার্জ</span><b>+{tk(brk?.delivery)}</b></p>
            <p className="flex justify-between border-t pt-1 text-base"><span>নেট সেল</span><b>{tk(net)}</b></p>
            <p className="flex justify-between text-xs text-slate-500"><span>ক্যানসেল / ফেক</span><span>{tk(brk?.cancelled)}</span></p>
          </div>
        </Panel>
        <Panel title="কাস্টমার ইনসাইট">
          <div className="text-sm space-y-1">
            <p className="flex justify-between"><span>রিটার্নিং কাস্টমার</span><b>{insight?.ret ?? 0}%</b></p>
            <p className="flex justify-between"><span>গড় অর্ডার ভ্যালু</span><b>{tk(insight?.aov)}</b></p>
            <p className="flex justify-between"><span>কার্ট অ্যাবানডনমেন্ট</span><b>{abandon}%</b></p>
            <p className="flex justify-between text-xs text-slate-500"><span>ইনকমপ্লিট / কনভার্টেড</span><span>{carts?.total ?? 0} / {carts?.converted ?? 0}</span></p>
          </div>
        </Panel>
        <Panel title="টপ জেলা (৩০ দিন)">
          {districts.length ? <ul className="text-sm space-y-1">{districts.map((d) => <li key={d.district} className="flex justify-between gap-2"><span className="line-clamp-1">{d.district}</span><span className="shrink-0">{d.n} টি · {tk(d.v)}</span></li>)}</ul> : <p className="text-sm text-slate-500">ডাটা নেই</p>}
        </Panel>
        <Panel title="টপ এমপ্লয়ী (৩০ দিন)">
          {staff.length ? <ul className="text-sm space-y-1">{staff.map((e) => <li key={e.name} className="flex justify-between gap-2"><span className="line-clamp-1">{e.name}</span><span className="shrink-0">{e.d} ডেলিভারড / {e.n}</span></li>)}</ul> : <p className="text-sm text-slate-500">অ্যাসাইন করা অর্ডার নেই</p>}
          <div className="mt-3 pt-3 border-t text-sm space-y-1">
            <p className="font-semibold">অটো কল রিপোর্ট</p>
            <p className="flex justify-between"><span>মোট কল</span><b>{calls?.total ?? 0}</b></p>
            <p className="flex justify-between"><span>কনফার্ম / সার্ভিস / ধরেনি</span><b>{calls?.confirmed ?? 0} / {calls?.service ?? 0} / {calls?.no_answer ?? 0}</b></p>
          </div>
        </Panel>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Panel title="সাম্প্রতিক অর্ডার" className="lg:col-span-2">
          <table className="admin"><tbody>
            {recent.map((o) => (
              <tr key={o.id}><td><Link className="text-brand font-semibold" href={`/admin/orders/${o.id}`}>#{o.order_no}</Link></td><td>{o.name}</td><td>{tk(o.total)}</td><td><StatusBadge status={o.status} /></td></tr>
            ))}
          </tbody></table>
        </Panel>
        <div className="space-y-4">
          <Panel title="স্ট্যাটাস (৩০ দিন)">
            <div className="flex flex-wrap gap-2">{statuses.map((s) => <Link key={s.status} href={`/admin/orders?status=${s.status}`} className="flex items-center gap-1"><StatusBadge status={s.status} /><span className="text-sm">{s.n}</span></Link>)}</div>
          </Panel>
          <Panel title="টপ প্রোডাক্ট (৩০ দিন)">
            <ul className="text-sm space-y-1">{top.map((t) => <li key={t.name} className="flex justify-between gap-2"><span className="line-clamp-1">{t.name}</span><span className="shrink-0">{t.qty} পিস</span></li>)}</ul>
          </Panel>
          {low.length > 0 && (
            <Panel title="লো স্টক অ্যালার্ট">
              <ul className="text-sm space-y-1">{low.map((p) => <li key={p.id} className="flex justify-between"><Link href={`/admin/products/${p.id}`} className="line-clamp-1 flex items-center gap-1"><AlertTriangle size={14} className="text-amber-500" /> {p.name}</Link><b className="text-rose-600">{p.stock}</b></li>)}</ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
