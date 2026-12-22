import Link from "next/link";
import { ShoppingBag, Copy, RefreshCw, Search, Users, CalendarDays, Truck, Phone, MapPin } from "lucide-react";
import { requireAdmin, can } from "@/lib/auth";
import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { ENABLED_COURIERS } from "@/lib/integrations/couriers";
import { courierCheckConfigured, type CourierReport } from "@/lib/integrations/courier-report";
import { statusSet, fmtDate, tk } from "@/lib/format";
import { PageHead, Pager, Empty } from "@/components/admin/ui";
import { SelectAll } from "@/components/admin/select-all";
import { FraudBadge } from "@/components/admin/fraud-badge";
import { CourierBadge } from "@/components/admin/courier-report";
import { RowStatus } from "@/components/admin/row-status";
import { OrderActions } from "@/components/admin/order-actions";
import { Submit } from "@/components/admin/submit";
import { bulkAction, checkCourierPhone, syncCourierStatus } from "../../actions/orders";
import type { FraudReport } from "@/lib/fraud";

export const metadata = { title: "Orders" };

/** Dhaka-time date ranges for the quick date filter. */
function presetRange(p: string): [string, string] {
  const now = new Date(Date.now() + 6 * 3600 * 1000);
  const d = (x: Date) => x.toISOString().slice(0, 10);
  const back = (n: number) => d(new Date(now.getTime() - n * 86400000));
  const y = now.getUTCFullYear(), m = now.getUTCMonth();
  switch (p) {
    case "today": return [d(now), d(now)];
    case "yesterday": return [back(1), back(1)];
    case "7": return [back(6), d(now)];
    case "15": return [back(14), d(now)];
    case "30": return [back(29), d(now)];
    case "month": return [d(new Date(Date.UTC(y, m, 1))), d(now)];
    case "lastmonth": return [d(new Date(Date.UTC(y, m - 1, 1))), d(new Date(Date.UTC(y, m, 0)))];
    case "year": return [`${y}-01-01`, d(now)];
    default: return ["", ""];
  }
}
const PRESETS: [string, string][] = [["", "LifeTime"], ["today", "Today"], ["yesterday", "Yesterday"], ["7", "Last 7 Days"], ["15", "Last 15 Days"], ["30", "Last 30 Days"], ["month", "This Month"], ["lastmonth", "Last Month"], ["year", "This Year"], ["custom", "Custom"]];

export default async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  const admin = await requireAdmin("orders");
  const sp = await searchParams;
  const status = String(sp.status || "");
  const term = String(sp.q || "").trim();
  const range = String(sp.range || "");
  const [pf, pt] = presetRange(range);
  const from = range === "custom" ? String(sp.from || "") : pf;
  const to = range === "custom" ? String(sp.to || "") : pt;
  const source = String(sp.source || "");
  const emp = String(sp.emp || "");
  const page = Math.max(1, Number(sp.page) || 1);
  const s = await loadSettings();
  const { list: ORDER_STATUSES, label: STATUS_LABEL } = statusSet(s.backend.customStatus);
  const canEdit = can(admin, "orders:edit") && (admin.role !== "staff" || s.backend.staffOrderEdit);

  // filters shared by the list and the tab counts (everything except status)
  const base: string[] = [];
  const args: unknown[] = [];
  const add = (sql: string, ...v: unknown[]) => { base.push(sql.replace(/\?/g, () => { args.push(v.shift()); return `$${args.length}`; })); };
  if (term) add("(o.phone LIKE ? OR o.order_no LIKE ? OR o.name LIKE ?)", `%${term}%`, `%${term}%`, `%${term}%`);
  if (from) add("DATE(CONVERT_TZ(o.created_at,'+00:00','+06:00')) >= ?", from);
  if (to) add("DATE(CONVERT_TZ(o.created_at,'+00:00','+06:00')) <= ?", to);
  if (source) add("o.source = ?", source);
  if (emp === "none") base.push("o.assigned_to IS NULL");
  else if (emp) add("o.assigned_to = ?", Number(emp));
  if (admin.role === "staff" && s.backend.staffSeeOwnOnly) add("o.assigned_to = ?", admin.id);
  const where = [...base];
  if (status === "duplicate") where.push("o.duplicate_of IS NOT NULL AND o.status <> 'trash'");
  else if (status) { args.push(status); where.push(`o.status = $${args.length}`); }
  else where.push("o.status <> 'trash'");
  const w = `WHERE ${where.join(" AND ")}`;
  const wBase = base.length ? `WHERE ${base.join(" AND ")}` : "";
  const baseArgs = args.slice(0, args.length - (status && status !== "duplicate" ? 1 : 0));
  const limit = 50;

  const [rows, counts, staff] = await Promise.all([
    q<{ id: number; order_no: string; name: string; phone: string; address: string; district: string | null; total: number; status: string; payment_method: string; payment_status: string; source: string; courier: string | null; courier_tracking: string | null; fraud: FraudReport | null; report: CourierReport | null; duplicate_of: number | null; created_at: string; items: string; assignee: string | null; note: string | null; total_rows: number }>(
      `SELECT o.*, a.name AS assignee, cr.data AS report, count(*) OVER() total_rows,
        (SELECT GROUP_CONCAT(i.name || COALESCE(' ('||i.variant_name||')','') || ' x' || i.qty SEPARATOR ', ') FROM order_items i WHERE i.order_id = o.id) items
       FROM orders o LEFT JOIN admins a ON a.id = o.assigned_to LEFT JOIN courier_reports cr ON cr.phone = o.phone
       ${w} ORDER BY o.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      args,
    ),
    q<{ status: string; n: number; dup: number }>(`SELECT o.status, count(*) n, COUNT(o.duplicate_of) dup FROM orders o ${wBase} GROUP BY o.status`, baseArgs),
    q<{ id: number; name: string }>("SELECT id, name FROM admins WHERE active ORDER BY name"),
  ]);
  const couriers = ENABLED_COURIERS(s);
  const canCheck = courierCheckConfigured(s);
  const cnt = (k: string) => counts.find((c) => c.status === k)?.n ?? 0;
  const all = counts.filter((c) => c.status !== "trash").reduce((a, b) => a + b.n, 0);
  const dups = counts.filter((c) => c.status !== "trash").reduce((a, b) => a + b.dup, 0);
  const total = rows[0]?.total_rows ?? 0;
  const keep = { q: term, range, from: range === "custom" ? from : "", to: range === "custom" ? to : "", source, emp };
  const qs = (o: Record<string, string | number>) =>
    "?" + new URLSearchParams(Object.entries({ status, ...keep, ...o }).filter(([, v]) => v !== "" && v !== undefined).map(([k, v]) => [k, String(v)])).toString();
  const tab = (key: string, label: string, n: number, extra = "") => (
    <Link key={key} href={`/admin/orders${qs({ status: key, page: "" })}`} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg whitespace-nowrap text-sm ${status === key ? "bg-teal-50 text-teal-700 ring-1 ring-teal-600 font-semibold" : "text-slate-600 hover:bg-slate-100"} ${extra}`}>
      {label} <span className={`rounded px-1.5 text-xs ${key === "cancelled" || key === "fake" ? "bg-rose-100 text-rose-700" : "bg-slate-100"}`}>{n}</span>
    </Link>
  );

  return (
    <div>
      <PageHead title="Orders" icon={ShoppingBag}>
        <form action={syncCourierStatus}><Submit className="btn btn-ghost"><RefreshCw size={16} /> Courier Status Sync</Submit></form>
        <Link href="/admin/orders/new" className="btn btn-brand">+ Create Order</Link>
      </PageHead>

      <form className="card p-3 mb-3 flex flex-wrap gap-2 text-sm items-center">
        {status && <input type="hidden" name="status" value={status} />}
        <label className="relative flex-1 min-w-52">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={term} className="input pl-9!" placeholder="Search by Order ID, phone..." aria-label="খুঁজুন" />
        </label>
        <label className="relative">
          <Users size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select name="emp" defaultValue={emp} className="input pl-9! w-auto!" aria-label="এমপ্লয়ী">
            <option value="">All Employees</option><option value="none">Unassigned</option>
            {staff.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
        <label className="relative">
          <CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select name="range" defaultValue={range} className="input pl-9! w-auto!" aria-label="তারিখ">
            {PRESETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <input name="from" type="date" defaultValue={range === "custom" ? from : ""} className="input w-auto!" aria-label="থেকে (Custom)" />
        <input name="to" type="date" defaultValue={range === "custom" ? to : ""} className="input w-auto!" aria-label="পর্যন্ত (Custom)" />
        <select name="source" defaultValue={source} className="input w-auto!" aria-label="সোর্স">
          <option value="">All Sources</option><option value="web">Website</option><option value="landing">Landing Page</option><option value="manual">Manual</option><option value="pos">POS</option>
        </select>
        <button className="btn btn-brand">Filter</button>
        {(term || range || source || emp) && <Link href={`/admin/orders${status ? `?status=${status}` : ""}`} className="btn btn-ghost">Reset</Link>}
        {from && <span className="text-xs text-slate-500 w-full">{from} → {to}</span>}
      </form>

      <div className="card mb-3 p-2 flex gap-1 overflow-x-auto scrollbar-none">
        {tab("", "All", all)}
        {ORDER_STATUSES.map((st) => tab(st, STATUS_LABEL[st], cnt(st)))}
        <Link href={`/admin/orders${qs({ status: "duplicate", page: "" })}`} className={`flex items-center gap-1 px-3 py-2 rounded-lg whitespace-nowrap text-sm ${status === "duplicate" ? "bg-teal-50 text-teal-700 ring-1 ring-teal-600 font-semibold" : "text-slate-600 hover:bg-slate-100"}`}><Copy size={14} /> Duplicate <span className="rounded px-1.5 text-xs bg-amber-100">{dups}</span></Link>
      </div>

      <form id="bulk" action={bulkAction} className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-3 border-b bg-slate-50 text-sm">
          <span className="text-slate-500">সিলেক্টেড অর্ডারে:</span>
          <select name="action" className="input w-auto!" aria-label="বাল্ক অ্যাকশন" required defaultValue="">
            <option value="" disabled>অ্যাকশন বাছাই করুন</option>
            <optgroup label="স্ট্যাটাস">{ORDER_STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}</optgroup>
            <optgroup label="কুরিয়ারে পাঠান">{couriers.map((c) => <option key={c} value={`courier:${c}`}>{c}</option>)}</optgroup>
            <optgroup label="এমপ্লয়ীকে দিন">{staff.map((a) => <option key={a.id} value={`assign:${a.id}`}>{a.name}</option>)}</optgroup>
            <option value="print">ইনভয়েস প্রিন্ট</option>
            <option value="sticker">স্টিকার প্রিন্ট</option>
          </select>
          <Submit className="btn btn-brand py-2">প্রয়োগ করুন</Submit>
          {!canCheck && <Link href="/admin/couriers#courier-check" className="ml-auto text-xs text-amber-700 underline">কুরিয়ার রিপোর্ট (সব কুরিয়ারের সাকসেস রেট) চালু করতে ফ্রি API Key দিন</Link>}
        </div>
        {rows.length === 0 ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="admin">
              <thead><tr><th><SelectAll form="bulk" /></th><th>Order</th><th>Customer</th><th>Courier Report</th><th>Products</th><th>Amount</th><th>Status / Action</th><th>Courier</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className={o.duplicate_of ? "bg-amber-50" : ""}>
                    <td><input type="checkbox" name="ids" value={o.id} className="w-4 h-4" aria-label={`#${o.order_no}`} /></td>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/orders/${o.id}`} className="text-brand font-semibold">#{o.order_no}</Link>
                      <p className="text-xs text-slate-500">{fmtDate(o.created_at)}</p>
                      <p className="text-xs text-slate-500">{o.source}{o.assignee ? ` · ${o.assignee}` : ""}</p>
                      {o.duplicate_of && <p className="text-[11px] text-amber-700 font-semibold">Duplicate?</p>}
                    </td>
                    <td className="min-w-52">
                      <p className="font-medium">{o.name}</p>
                      <p className="text-xs flex items-center gap-1"><Phone size={12} /><a href={`tel:${o.phone}`}>{o.phone}</a></p>
                      <p className="text-xs text-slate-500 line-clamp-2 flex gap-1"><MapPin size={12} className="shrink-0 mt-0.5" />{o.address}{o.district ? `, ${o.district}` : ""}</p>
                      {o.note && <p className="text-[11px] text-sky-700">নোট: {o.note}</p>}
                    </td>
                    <td className="min-w-36 space-y-1">
                      <div><FraudBadge f={o.fraud} /></div>
                      <div><CourierBadge r={o.report} /></div>
                      {canCheck && (
                        <button formAction={checkCourierPhone.bind(null, o.phone)} formNoValidate className="text-[11px] text-brand underline flex items-center gap-1">
                          <Truck size={12} /> {o.report ? "আবার চেক" : "কুরিয়ার চেক"}
                        </button>
                      )}
                    </td>
                    <td className="text-xs max-w-64">{o.items}</td>
                    <td className="whitespace-nowrap font-semibold">{tk(o.total)}<p className="text-xs font-normal text-slate-500">{o.payment_method} · {o.payment_status}</p></td>
                    <td className="min-w-44 space-y-1.5"><RowStatus key={o.status} id={o.id} status={o.status} list={ORDER_STATUSES} label={STATUS_LABEL} disabled={!canEdit} /><OrderActions id={o.id} status={o.status} disabled={!canEdit} /></td>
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
