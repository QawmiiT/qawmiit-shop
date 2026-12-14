import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { tk } from "@/lib/format";
import { loadSettings } from "@/lib/settings";
import { PrintButton } from "@/components/admin/print-button";
import { vatOf } from "@/lib/accounting";

export const metadata = { title: "Mushak 6.3" };

/** মূসক-৬.৩ কর চালান for one order. */
export default async function Page({ params }: PageProps<"/admin/accounts/mushak/[id]">) {
  await requireAdmin("accounts");
  const id = Number((await params).id);
  const s = await loadSettings();
  const v = s.vat;
  const o = await one<{ order_no: string; name: string; phone: string; address: string; subtotal: number; discount: number; shipping: number; total: number; d: string; t: string }>(
    `SELECT order_no, name, phone, address, subtotal, discount, shipping, total,
       DATE_FORMAT(CONVERT_TZ(created_at,'+00:00','+06:00'),'%d/%m/%Y') d, DATE_FORMAT(CONVERT_TZ(created_at,'+00:00','+06:00'),'%h:%i %p') t FROM orders WHERE id = $1`,
    [id],
  );
  if (!o) notFound();
  const items = await q<{ name: string; variant_name: string | null; qty: number; price: number; total: number }>("SELECT name, variant_name, qty, price, total FROM order_items WHERE order_id = $1 ORDER BY id", [id]);
  // Discount is spread over the lines by value.
  const factor = o.subtotal ? (o.subtotal - o.discount) / o.subtotal : 1;
  const lines = items.map((i) => {
    const gross = Math.round(i.total * factor);
    const vat = vatOf(gross, v);
    const value = v.inclusive ? gross - vat : gross;
    return { ...i, value, vat, unit: Math.round(value / i.qty), withVat: value + vat };
  });
  const dVat = v.deliveryVat ? vatOf(o.shipping, v) : 0;
  const dVal = v.inclusive ? o.shipping - dVat : o.shipping;
  const tv = lines.reduce((x, l) => x + l.value, 0) + dVal;
  const tvat = lines.reduce((x, l) => x + l.vat, 0) + dVat;
  return (
    <div className="max-w-4xl mx-auto bg-white p-6 text-sm print:p-0">
      <div className="flex justify-end mb-2 print:hidden"><PrintButton /></div>
      <div className="text-center space-y-0.5">
        <p className="text-xs">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, জাতীয় রাজস্ব বোর্ড</p>
        <h1 className="text-lg font-bold">কর চালানপত্র</h1>
        <p className="text-xs">[বিধি ৪০ এর উপ-বিধি (১) এর দফা (গ) ও দফা (চ) দ্রষ্টব্য]</p>
        <p className="font-semibold">মূসক-৬.৩</p>
      </div>
      <div className="mt-4 space-y-0.5">
        <p>নিবন্ধিত ব্যক্তির নাম: <b>{v.company || s.store.name}</b></p>
        <p>নিবন্ধিত ব্যক্তির বিআইএন: <b>{v.bin || "—"}</b></p>
        <p>চালানপত্র ইস্যুর ঠিকানা: {v.address || s.store.address}</p>
      </div>
      <div className="grid grid-cols-2 gap-4 mt-3">
        <div className="space-y-0.5">
          <p>ক্রেতার নাম: <b>{o.name}</b> ({o.phone})</p>
          <p>ক্রেতার ঠিকানা: {o.address}</p>
          <p>সরবরাহের গন্তব্যস্থল: {o.address}</p>
        </div>
        <div className="space-y-0.5 text-right">
          <p>চালানপত্র নম্বর: <b>{o.order_no}</b></p>
          <p>ইস্যুর তারিখ: {o.d}</p>
          <p>ইস্যুর সময়: {o.t}</p>
        </div>
      </div>
      <table className="w-full border-collapse mt-4 text-xs">
        <thead>
          <tr className="bg-slate-50">
            {["ক্রমিক", "পণ্য বা সেবার বর্ণনা", "সরবরাহের একক", "পরিমাণ", "একক মূল্য (টাকায়)", "মোট মূল্য (টাকায়)", "মূসক হার", "মূসকের পরিমাণ (টাকায়)", "সকল প্রকার শুল্ক ও করসহ মূল্য"].map((h) => <th key={h} className="border p-1">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td className="border p-1 text-center">{i + 1}</td><td className="border p-1">{l.name}{l.variant_name ? ` (${l.variant_name})` : ""}</td><td className="border p-1 text-center">পিস</td>
              <td className="border p-1 text-center">{l.qty}</td><td className="border p-1 text-right">{l.unit}</td><td className="border p-1 text-right">{l.value}</td>
              <td className="border p-1 text-center">{v.rate}%</td><td className="border p-1 text-right">{l.vat}</td><td className="border p-1 text-right">{l.withVat}</td>
            </tr>
          ))}
          {o.shipping > 0 && (
            <tr><td className="border p-1 text-center">{lines.length + 1}</td><td className="border p-1">ডেলিভারি চার্জ</td><td className="border p-1 text-center">সেবা</td><td className="border p-1 text-center">1</td>
              <td className="border p-1 text-right">{dVal}</td><td className="border p-1 text-right">{dVal}</td><td className="border p-1 text-center">{v.deliveryVat ? `${v.rate}%` : "—"}</td><td className="border p-1 text-right">{dVat}</td><td className="border p-1 text-right">{dVal + dVat}</td></tr>
          )}
          <tr className="font-bold"><td className="border p-1" colSpan={5}>সর্বমোট</td><td className="border p-1 text-right">{tv}</td><td className="border p-1"></td><td className="border p-1 text-right">{tvat}</td><td className="border p-1 text-right">{tv + tvat}</td></tr>
        </tbody>
      </table>
      {o.discount > 0 && <p className="text-xs mt-1">* {tk(o.discount)} ছাড় পণ্যের মূল্যের সাথে সমন্বয় করা হয়েছে।</p>}
      <div className="mt-12 flex justify-between text-xs">
        <p>প্রতিষ্ঠান কর্তৃপক্ষের দায়িত্বপ্রাপ্ত ব্যক্তির নাম ও স্বাক্ষর: ____________________</p>
        <p>সীল</p>
      </div>
    </div>
  );
}
