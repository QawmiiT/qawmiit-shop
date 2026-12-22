import Link from "next/link";
import { notFound } from "next/navigation";
import { ShoppingBag, Printer, Phone, ShieldAlert } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { fraudReport } from "@/lib/fraud";
import { ENABLED_COURIERS } from "@/lib/integrations/couriers";
import { statusSet, fmtDate, tk } from "@/lib/format";
import { PageHead, Panel, StatusBadge, Field } from "@/components/admin/ui";
import { FraudBadge } from "@/components/admin/fraud-badge";
import { CourierReportBox } from "@/components/admin/courier-report";
import { cachedCourierReport, courierCheckConfigured } from "@/lib/integrations/courier-report";
import { Submit } from "@/components/admin/submit";
import { OrderActions } from "@/components/admin/order-actions";
import { changeStatus, checkCourier, saveOrderInfo, sendToCourier } from "../../../actions/orders";
import { addBlock } from "../../../actions/misc";

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  const admin = await requireAdmin("orders");
  const id = Number((await params).id);
  const o = await one<Record<string, never> & {
    id: number; order_no: string; name: string; phone: string; address: string; note: string | null; admin_note: string | null; subtotal: number; shipping: number; discount: number; total: number; paid: number; advance: number;
    payment_method: string; payment_status: string; payment_trx: string | null; status: string; coupon_code: string | null; courier: string | null; courier_tracking: string | null; courier_status: string | null;
    assigned_to: number | null; source: string; ip: string | null; duplicate_of: number | null; created_at: string;
  }>("SELECT * FROM orders WHERE id=$1", [id]);
  if (!o) notFound();
  const s = await loadSettings();
  const { list: ORDER_STATUSES, label: STATUS_LABEL } = statusSet(s.backend.customStatus);
  if (admin.role === "staff" && !s.backend.staffOrderView) throw new Error("অর্ডারের বিস্তারিত দেখার অনুমতি বন্ধ আছে");
  const [items, logs, others, staff, fraud] = await Promise.all([
    q<{ name: string; variant_name: string | null; price: number; qty: number; total: number; product_id: number }>("SELECT * FROM order_items WHERE order_id=$1", [id]),
    q<{ action: string; note: string | null; created_at: string; admin: string | null }>("SELECT l.action, l.note, l.created_at, a.name admin FROM order_logs l LEFT JOIN admins a ON a.id=l.admin_id WHERE order_id=$1 ORDER BY l.id DESC", [id]),
    q<{ id: number; order_no: string; total: number; status: string; created_at: string }>("SELECT id, order_no, total, status, created_at FROM orders WHERE phone=$1 AND id<>$2 ORDER BY id DESC LIMIT 10", [o.phone, id]),
    q<{ id: number; name: string }>("SELECT id, name FROM admins WHERE active ORDER BY name"),
    fraudReport(o.phone, s.fraud.minSuccessRate),
  ]);
  const report = await cachedCourierReport(o.phone);
  const couriers = ENABLED_COURIERS(s);

  return (
    <div className="space-y-4">
      <PageHead title={`অর্ডার #${o.order_no}`} icon={ShoppingBag}>
        <StatusBadge status={o.status} label={STATUS_LABEL} />
        <Link href={`/admin/invoices?ids=${o.id}`} className="btn btn-ghost"><Printer size={16} /> ইনভয়েস</Link>
        <Link href={`/admin/invoices?kind=sticker&ids=${o.id}`} className="btn btn-ghost"><Printer size={16} /> স্টিকার</Link>
      </PageHead>
      {o.duplicate_of && <p className="card p-3 bg-amber-50 border-amber-200 text-sm">⚠️ এটি সম্ভবত ডুপ্লিকেট অর্ডার। আগের অর্ডার: <Link className="text-brand font-semibold" href={`/admin/orders/${o.duplicate_of}`}>দেখুন</Link></p>}
      <Panel>
        <p className="text-sm font-semibold mb-2">দ্রুত অ্যাকশন</p>
        <OrderActions id={o.id} status={o.status} size="lg" />
        <p className="text-sm font-semibold mb-2 mt-4">স্ট্যাটাস পরিবর্তন</p>
        <div className="flex flex-wrap gap-2">
          {ORDER_STATUSES.filter((st) => st !== o.status).map((st) => (
            <form key={st} action={changeStatus}>
              <input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={st} />
              <Submit className="btn btn-ghost py-1.5 text-sm">{STATUS_LABEL[st]}</Submit>
            </form>
          ))}
        </div>
      </Panel>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Panel title="পণ্য">
            <table className="admin"><thead><tr><th>পণ্য</th><th>দাম</th><th>পরিমাণ</th><th>মোট</th></tr></thead><tbody>
              {items.map((i, k) => <tr key={k}><td><Link href={`/admin/products/${i.product_id}`}>{i.name}</Link>{i.variant_name && <span className="text-xs text-slate-500"> ({i.variant_name})</span>}</td><td>{tk(i.price)}</td><td>{i.qty}</td><td>{tk(i.total)}</td></tr>)}
            </tbody></table>
            <div className="text-sm mt-3 ml-auto max-w-xs space-y-1">
              <p className="flex justify-between"><span>সাবটোটাল</span><span>{tk(o.subtotal)}</span></p>
              <p className="flex justify-between"><span>ডেলিভারি</span><span>{tk(o.shipping)}</span></p>
              <p className="flex justify-between"><span>ডিসকাউন্ট {o.coupon_code && `(${o.coupon_code})`}</span><span>-{tk(o.discount)}</span></p>
              <p className="flex justify-between font-bold text-base border-t pt-1"><span>মোট</span><span>{tk(o.total)}</span></p>
              {o.advance > 0 && <p className="flex justify-between text-sky-700"><span>অগ্রিম চাওয়া হয়েছে{o.payment_trx ? ` (TrxID ${o.payment_trx})` : ""}</span><span>{tk(o.advance)}</span></p>}
              <p className="flex justify-between"><span>পরিশোধিত</span><span>{tk(o.paid)}</span></p>
              <p className="flex justify-between font-semibold"><span>কালেক্ট করতে হবে</span><span>{tk(o.total - o.paid)}</span></p>
            </div>
          </Panel>
          <Panel title="অর্ডার এডিট">
            <form action={saveOrderInfo} className="grid sm:grid-cols-2 gap-3">
              <input type="hidden" name="id" value={o.id} />
              <Field label="নাম" name="name" defaultValue={o.name} required />
              <Field label="ফোন" name="phone" defaultValue={o.phone} required />
              <div className="sm:col-span-2"><Field label="ঠিকানা" name="address" defaultValue={o.address} textarea rows={2} required /></div>
              <Field label="ডেলিভারি চার্জ" name="shipping" type="number" defaultValue={o.shipping} />
              <Field label="ডিসকাউন্ট" name="discount" type="number" defaultValue={o.discount} />
              <Field label="অগ্রিম / পরিশোধিত" name="paid" type="number" defaultValue={o.paid} />
              <div>
                <label className="label" htmlFor="assigned_to">দায়িত্বপ্রাপ্ত এমপ্লয়ী</label>
                <select id="assigned_to" name="assigned_to" defaultValue={o.assigned_to ?? ""} className="input"><option value="">—</option>{staff.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
              </div>
              <div className="sm:col-span-2"><Field label="অ্যাডমিন নোট (শুধু আপনি দেখবেন)" name="admin_note" defaultValue={o.admin_note} textarea rows={2} /></div>
              <div className="sm:col-span-2"><Submit /></div>
            </form>
          </Panel>
          <Panel title="টাইমলাইন">
            <ul className="text-sm space-y-2">{logs.map((l, k) => <li key={k} className="flex gap-3"><span className="text-xs text-slate-500 w-36 shrink-0">{fmtDate(l.created_at)}</span><span><b>{l.action}</b> {l.note} {l.admin && <span className="text-slate-500">· {l.admin}</span>}</span></li>)}</ul>
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="কাস্টমার">
            <p className="font-semibold">{o.name}</p>
            <p className="flex items-center gap-2 mt-1"><a href={`tel:${o.phone}`} className="text-brand flex items-center gap-1"><Phone size={14} /> {o.phone}</a> <a className="text-xs underline" href={`https://wa.me/88${o.phone}`} target="_blank" rel="noopener">WhatsApp</a></p>
            <p className="text-sm text-slate-600 mt-1">{o.address}</p>
            {o.note && <p className="text-sm mt-2 bg-amber-50 p-2 rounded">নোট: {o.note}</p>}
            <p className="text-xs text-slate-500 mt-2">{fmtDate(o.created_at)} · {o.source} · IP {o.ip ?? "-"}</p>
            <p className="text-xs text-slate-500">পেমেন্ট: {o.payment_method} ({o.payment_status}) {o.payment_trx && `· TrxID ${o.payment_trx}`}</p>
          </Panel>
          <Panel title="কুরিয়ার রিপোর্ট (Steadfast / Pathao / RedX)">
            {report ? <CourierReportBox r={report} /> : <p className="text-sm text-slate-500">{courierCheckConfigured(s) ? "এখনো চেক করা হয়নি।" : "চালু করতে Settings › Courier & Delivery তে Fraud Checker API Key দিন।"}</p>}
            {courierCheckConfigured(s) && (
              <form action={checkCourier} className="mt-2"><input type="hidden" name="phone" value={o.phone} /><Submit className="btn btn-ghost py-1.5 text-sm w-full">কুরিয়ার রিপোর্ট চেক করুন</Submit></form>
            )}
          </Panel>
          <Panel title="ফ্রড চেক (নিজের স্টোর)">
            <div className="flex items-center gap-2 mb-2"><ShieldAlert size={18} className="text-brand" /><FraudBadge f={fraud} /></div>
            <div className="grid grid-cols-4 text-center text-xs gap-1">
              <div className="bg-slate-50 rounded p-1"><b className="block text-base">{fraud.total}</b>মোট</div>
              <div className="bg-emerald-50 rounded p-1"><b className="block text-base">{fraud.delivered}</b>ডেলিভারড</div>
              <div className="bg-rose-50 rounded p-1"><b className="block text-base">{fraud.cancelled}</b>ক্যান্সেল</div>
              <div className="bg-orange-50 rounded p-1"><b className="block text-base">{fraud.returned}</b>রিটার্ন</div>
            </div>
            {fraud.reasons.length > 0 && <p className="text-xs text-rose-600 mt-2">{fraud.reasons.join(" · ")}</p>}
            {!fraud.blocked && (
              <form action={addBlock} className="mt-3">
                <input type="hidden" name="type" value="phone" /><input type="hidden" name="value" value={o.phone} /><input type="hidden" name="reason" value={`Order #${o.order_no}`} />
                <Submit className="btn btn-danger py-1.5 text-sm w-full" confirm="এই নম্বর ব্লক করবেন?">এই নম্বর ব্লক করুন</Submit>
              </form>
            )}
          </Panel>
          <Panel title="কুরিয়ার">
            {o.courier ? (
              <p className="text-sm">{o.courier} · <b>{o.courier_tracking}</b><br /><span className="text-xs text-slate-500">স্ট্যাটাস: {o.courier_status ?? "-"}</span></p>
            ) : couriers.length ? (
              <form action={sendToCourier} className="flex gap-2">
                <input type="hidden" name="id" value={o.id} />
                <select name="courier" defaultValue={s.couriers.default || couriers[0]} className="input" aria-label="কুরিয়ার">{couriers.map((c) => <option key={c}>{c}</option>)}</select>
                <Submit className="btn btn-brand">বুক</Submit>
              </form>
            ) : (
              <p className="text-sm text-slate-500">কোনো কুরিয়ার চালু নেই। <Link className="text-brand" href="/admin/couriers">সেটআপ করুন</Link></p>
            )}
          </Panel>
          {others.length > 0 && (
            <Panel title="এই কাস্টমারের অন্য অর্ডার">
              <ul className="text-sm space-y-1">{others.map((x) => <li key={x.id} className="flex justify-between"><Link className="text-brand" href={`/admin/orders/${x.id}`}>#{x.order_no}</Link><span>{tk(x.total)}</span><StatusBadge status={x.status} /></li>)}</ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
