import Link from "next/link";
import { ShoppingBag, Copy, RefreshCw } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { ENABLED_COURIERS } from "@/lib/integrations/couriers";
import { ORDER_STATUSES, STATUS_LABEL, fmtDate, tk } from "@/lib/format";
import { PageHead, Pager, StatusBadge, Empty } from "@/components/admin/ui";
import { SelectAll } from "@/components/admin/select-all";
import { FraudBadge } from "@/components/admin/fraud-badge";
import { Submit } from "@/components/admin/submit";
import { bulkAction, syncCourierStatus } from "../../actions/orders";
import type { FraudReport } from "@/lib/fraud";

export const metadata = { title: "অর্ডার" };

export default async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const status = String(sp.status || "");
  const term = String(sp.q || "").trim();
  const from = String(sp.from || "");
  const to = String(sp.to || "");
  const source = String(sp.source || "");
  const page = Math.max(1, Number(sp.page) || 1);
  const where: string[] = [];
  const args: unknown[] = [];
  const add = (sql: string, v: unknown) => { args.push(v); where.push(sql.replace("?", `$${args.length}`)); };
  if (status === "duplicate") where.push("o.duplicate_of IS NOT NULL");
  else if (status) add("o.status = ?", status);
  if (term) add("(o.phone ILIKE ? OR o.order_no ILIKE $X OR o.name ILIKE $X)".replace(/\$X/g, `$${args.length + 1}`), `%${term}%`);
  if (from) add("(o.created_at AT TIME ZONE 'Asia/Dhaka')::date >= ?::date", from);
  if (to) add("(o.created_at AT TIME ZONE 'Asia/Dhaka')::date <= ?::date", to);
  if (source) add("o.source = ?", source);
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const limit = 50;
  const [rows, counts, staff, s] = await Promise.all([
    q<{ id: number; order_no: string; name: string; phone: string; address: string; total: number; status: string; payment_method: string; payment_status: string; source: string; courier: string | null; courier_tracking: string | null; fraud: FraudReport | null; duplicate_of: number | null; created_at: string; items: string; assignee: string | null; total_rows: number }>(
      `SELECT o.*, a.name AS assignee, count(*) OVER()::int total_rows,
        (SELECT string_agg(i.name || COALESCE(' ('||i.variant_name||')','') || ' x' || i.qty, ', ') FROM order_items i WHERE i.order_id = o.id) items
       FROM orders o LEFT JOIN admins a ON a.id = o.assigned_to ${w} ORDER BY o.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      args,
    ),
    q<{ status: string; n: number }>("SELECT status, count(*)::int n FROM orders GROUP BY status"),
    q<{ id: number; name: string }>("SELECT id, name FROM admins WHERE active ORDER BY name"),
    loadSettings(),
  ]);
  const couriers = ENABLED_COURIERS(s);
  const cnt = (k: string) => counts.find((c) => c.status === k)?.n ?? 0;
  const total = rows[0]?.total_rows ?? 0;
  const qs = (o: Record<string, string | number>) => "?" + new URLSearchParams({ status, q: term, from, to, source, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) }).toString();

  return (
    <div>
      <PageHead title="অর্ডার" icon={ShoppingBag}>
        <form action={syncCourierStatus}><Submit className="btn btn-ghost"><RefreshCw size={16} /> কুরিয়ার স্ট্যাটাস সিঙ্ক</Submit></form>
        <Link href="/admin/orders/new" className="btn btn-brand">+ নতুন অর্ডার</Link>
      </PageHead>
      <div className="flex gap-2 overflow-x-auto scrollbar-none mb-3 text-sm">
        <Link href="/admin/orders" className={`px-3 py-1.5 rounded-full border whitespace-nowrap ${!status ? "bg-slate-900 text-white" : "bg-white"}`}>সব ({counts.reduce((a, b) => a + b.n, 0)})</Link>
        {ORDER_STATUSES.map((st) => (
          <Link key={st} href={`/admin/orders?status=${st}`} className={`px-3 py-1.5 rounded-full border whitespace-nowrap ${status === st ? "bg-slate-900 text-white" : "bg-white"}`}>{STATUS_LABEL[st]} ({cnt(st)})</Link>
        ))}
        <Link href="/admin/orders?status=duplicate" className={`px-3 py-1.5 rounded-full border whitespace-nowrap flex items-center gap-1 ${status === "duplicate" ? "bg-slate-900 text-white" : "bg-white"}`}><Copy size={14} /> ডুপ্লিকেট</Link>
      </div>
      <form className="card p-3 mb-3 grid sm:grid-cols-5 gap-2 text-sm">
        <input type="hidden" name="status" value={status} />
        <input name="q" defaultValue={term} className="input sm:col-span-2" placeholder="ফোন / অর্ডার নং / নাম" aria-label="খুঁজুন" />
        <input name="from" type="date" defaultValue={from} className="input" aria-label="থেকে" />
        <input name="to" type="date" defaultValue={to} className="input" aria-label="পর্যন্ত" />
        <div className="flex gap-2">
          <select name="source" defaultValue={source} className="input" aria-label="সোর্স">
            <option value="">সব সোর্স</option><option value="web">ওয়েবসাইট</option><option value="landing">ল্যান্ডিং</option><option value="manual">ম্যানুয়াল</option><option value="pos">POS</option>
          </select>
          <button className="btn btn-brand">ফিল্টার</button>
        </div>
      </form>
      <form id="bulk" action={bulkAction} className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-3 border-b bg-slate-50 text-sm">
          <span className="text-slate-500">সিলেক্টেড অর্ডারে:</span>
          <select name="action" className="input w-auto" aria-label="বাল্ক অ্যাকশন" required defaultValue="">
            <option value="" disabled>অ্যাকশন বাছাই করুন</option>
            <optgroup label="স্ট্যাটাস">{ORDER_STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}</optgroup>
            <optgroup label="কুরিয়ারে পাঠান">{couriers.map((c) => <option key={c} value={`courier:${c}`}>{c}</option>)}</optgroup>
            <optgroup label="এমপ্লয়ীকে দিন">{staff.map((a) => <option key={a.id} value={`assign:${a.id}`}>{a.name}</option>)}</optgroup>
            <option value="print">ইনভয়েস প্রিন্ট</option>
          </select>
          <Submit className="btn btn-brand py-2">প্রয়োগ করুন</Submit>
        </div>
        {rows.length === 0 ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="admin">
              <thead><tr><th><SelectAll form="bulk" /></th><th>অর্ডার</th><th>কাস্টমার</th><th>পণ্য</th><th>মোট</th><th>স্ট্যাটাস</th><th>কুরিয়ার</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className={o.duplicate_of ? "bg-amber-50" : ""}>
                    <td><input type="checkbox" name="ids" value={o.id} className="w-4 h-4" aria-label={`#${o.order_no}`} /></td>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/orders/${o.id}`} className="text-brand font-semibold">#{o.order_no}</Link>
                      <p className="text-xs text-slate-500">{fmtDate(o.created_at)}</p>
                      <p className="text-xs text-slate-500">{o.source}{o.assignee ? ` · ${o.assignee}` : ""}</p>
                    </td>
                    <td className="min-w-48">
                      <p className="font-medium">{o.name}</p>
                      <p className="text-xs"><a href={`tel:${o.phone}`}>{o.phone}</a> <FraudBadge f={o.fraud} /> {o.duplicate_of && <span className="text-[11px] text-amber-700 font-semibold">ডুপ্লিকেট?</span>}</p>
                      <p className="text-xs text-slate-500 line-clamp-2">{o.address}</p>
                    </td>
                    <td className="text-xs max-w-64">{o.items}</td>
                    <td className="whitespace-nowrap font-semibold">{tk(o.total)}<p className="text-xs font-normal text-slate-500">{o.payment_method} · {o.payment_status}</p></td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="text-xs">{o.courier ? <>{o.courier}<br />{o.courier_tracking}</> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </form>
      <Pager page={page} pages={Math.ceil(total / limit)} href={(p) => `/admin/orders${qs({ page: p })}`} />
    </div>
  );
}
