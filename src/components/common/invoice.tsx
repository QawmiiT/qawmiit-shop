import { q } from "@/lib/db";
import { fmtDate, tk } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { Barcode } from "./barcode";

export type InvOrder = {
  id: number; order_no: string; name: string; phone: string; address: string; district?: string | null; subtotal: number; shipping: number; discount: number; total: number; paid: number;
  payment_method: string; courier: string | null; courier_tracking: string | null; note: string | null; admin_note?: string | null; created_at: string;
};
type Item = { order_id: number; name: string; variant_name: string | null; price: number; qty: number; total: number; sku: string | null; image: string | null };

export async function invoiceItems(ids: number[]) {
  if (!ids.length) return [];
  return q<Item>(
    "SELECT i.order_id, i.name, i.variant_name, i.price, i.qty, i.total, p.sku, JSON_UNQUOTE(JSON_EXTRACT(p.images, '$[0]')) AS image FROM order_items i LEFT JOIN products p ON p.id = i.product_id WHERE i.order_id IN ($1) ORDER BY i.id",
    [ids],
  );
}

/** One printable invoice, A4 or 3×4 inch sticker (Storefront Builder › Invoice). */
export function Invoice({ o, items, s }: { o: InvOrder; items: Item[]; s: Pick<Settings, "store" | "sf"> }) {
  const sf = sfReader(s.sf);
  const I = (k: string) => sf.str("invoice", k);
  const sticker = I("size") === "sticker";
  const w = parseFloat(I("labelWidth")) || (sticker ? 3 : 0);
  const h = parseFloat(I("labelHeight")) || (sticker ? 4 : 0);
  const company = I("company") || s.store.name;
  const logo = I("logo") || "";
  const due = o.total - o.paid;
  const mine = items.filter((i) => i.order_id === o.id);
  const size = sticker ? { width: `${w}in`, minHeight: `${h}in`, padding: "0.12in", fontSize: 10 } : undefined;

  return (
    <article className={`bg-white border rounded-lg print:border-0 print:rounded-none ${sticker ? "" : "p-6"}`} style={{ breakAfter: "page", ...size }}>
      <div className={`flex justify-between items-start border-b ${sticker ? "pb-1" : "pb-3"}`}>
        <div>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt={company} className={sticker ? "h-6" : "h-10"} />
          ) : (
            <p className={sticker ? "font-extrabold" : "text-xl font-extrabold"}>{company}</p>
          )}
          <p className="text-[0.8em]">{s.store.address}{s.store.phone ? ` · ${s.store.phone}` : ""}</p>
          {!sticker && (I("website") || I("facebook")) && <p className="text-[0.8em]">{[I("website"), I("facebook")].filter(Boolean).join(" · ")}</p>}
        </div>
        <div className="text-right text-[0.9em]">
          <p className={sticker ? "font-bold" : "text-lg font-bold"}>#{o.order_no}</p>
          <p>{fmtDate(o.created_at)}</p>
          {o.courier_tracking && <p>{o.courier}: <b>{o.courier_tracking}</b></p>}
        </div>
      </div>
      {sf.bool("invoice", "barcode") && <div className="flex justify-center py-1"><Barcode value={o.courier_tracking || o.order_no} height={sticker ? 28 : 40} /></div>}
      <div className={`${sticker ? "py-1" : "py-3"} text-[0.95em]`}>
        <p><b>{o.name}</b> · {o.phone}</p>
        <p>{o.address}{o.district ? `, ${o.district}` : ""}</p>
        {o.note && <p className="italic">নোট: {o.note}</p>}
        {sf.bool("invoice", "officeNote") && o.admin_note && <p className="italic">অফিস নোট: {o.admin_note}</p>}
      </div>
      <table className="w-full border-t text-[0.95em]">
        <thead><tr className="text-left"><th className="py-1">পণ্য</th>{!sticker && <th>দাম</th>}<th>পরিমাণ</th><th className="text-right">মোট</th></tr></thead>
        <tbody>
          {mine.map((i, k) => (
            <tr key={k} className="border-t align-top">
              <td className="py-1">
                <div className="flex gap-2 items-start">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {sf.bool("invoice", "productImage") && i.image && <img src={i.image} alt="" className="w-8 h-8 object-cover rounded" />}
                  <span>{i.name}{i.variant_name ? ` (${i.variant_name})` : ""}{sf.bool("invoice", "sku") && i.sku ? <span className="block text-[0.8em] text-slate-500">SKU: {i.sku}</span> : null}</span>
                </div>
              </td>
              {!sticker && <td>{tk(i.price)}</td>}
              <td>{i.qty}</td>
              <td className="text-right">{tk(i.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={`ml-auto max-w-60 ${sticker ? "mt-1" : "mt-3"} space-y-0.5 text-[0.95em]`}>
        <p className="flex justify-between"><span>সাবটোটাল</span><span>{tk(o.subtotal)}</span></p>
        <p className="flex justify-between"><span>ডেলিভারি</span><span>{tk(o.shipping)}</span></p>
        {o.discount > 0 && <p className="flex justify-between"><span>ডিসকাউন্ট</span><span>-{tk(o.discount)}</span></p>}
        {o.paid > 0 && <p className="flex justify-between"><span>অগ্রিম</span><span>-{tk(o.paid)}</span></p>}
        <p className="flex justify-between font-bold border-t pt-1"><span>কালেক্ট করুন</span><span>{tk(due)}</span></p>
      </div>
      <p className={`text-center text-[0.8em] text-slate-500 whitespace-pre-line ${sticker ? "mt-1" : "mt-6"}`}>{I("note") || "ধন্যবাদ আমাদের সাথে কেনাকাটার জন্য!"}</p>
    </article>
  );
}
