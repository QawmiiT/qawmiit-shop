import { Printer } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { fmtDate, tk } from "@/lib/format";
import { PageHead, Empty } from "@/components/admin/ui";
import { PrintButton } from "@/components/admin/print-button";

export const metadata = { title: "ইনভয়েস প্রিন্ট" };

export default async function Invoices({ searchParams }: PageProps<"/admin/invoices">) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const ids = String(sp.ids || "").split(",").map(Number).filter(Boolean);
  const no = String(sp.no || "");
  const status = String(sp.status || "");
  const s = await loadSettings();
  const orders = await q<{ id: number; order_no: string; name: string; phone: string; address: string; subtotal: number; shipping: number; discount: number; total: number; paid: number; payment_method: string; courier: string | null; courier_tracking: string | null; note: string | null; created_at: string }>(
    ids.length ? "SELECT * FROM orders WHERE id = ANY($1) ORDER BY id" : no ? "SELECT * FROM orders WHERE order_no = $1" : status ? "SELECT * FROM orders WHERE status = $1 ORDER BY id LIMIT 200" : "SELECT * FROM orders WHERE false",
    ids.length ? [ids] : no ? [no] : status ? [status] : [],
  );
  const items = orders.length ? await q<{ order_id: number; name: string; variant_name: string | null; price: number; qty: number; total: number }>("SELECT * FROM order_items WHERE order_id = ANY($1)", [orders.map((o) => o.id)]) : [];

  return (
    <div>
      <div className="no-print">
        <PageHead title="ইনভয়েস প্রিন্ট" icon={Printer}>{orders.length > 0 && <PrintButton />}</PageHead>
        <form className="card p-3 mb-4 flex flex-wrap gap-2 text-sm">
          <select name="status" defaultValue={status} className="input w-auto" aria-label="স্ট্যাটাস"><option value="">স্ট্যাটাস অনুযায়ী সব প্রিন্ট</option><option value="confirmed">Confirmed</option><option value="processing">Processing</option><option value="shipped">Shipped</option></select>
          <button className="btn btn-brand">লোড করুন</button>
          <span className="text-slate-500 self-center">অথবা অর্ডার লিস্ট থেকে সিলেক্ট করে &ldquo;ইনভয়েস প্রিন্ট&rdquo; দিন।</span>
        </form>
      </div>
      {!orders.length && <Empty text="কোনো অর্ডার সিলেক্ট করা হয়নি" />}
      <div className="grid gap-4 print:gap-0">
        {orders.map((o) => (
          <article key={o.id} className="bg-white p-6 border rounded-lg print:border-0 print:rounded-none" style={{ breakAfter: "page" }}>
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <p className="text-xl font-extrabold">{s.store.name}</p>
                <p className="text-xs">{s.store.address} · {s.store.phone}</p>
              </div>
              <div className="text-right text-sm">
                <p className="text-lg font-bold">INVOICE #{o.order_no}</p>
                <p>{fmtDate(o.created_at)}</p>
                {o.courier_tracking && <p>{o.courier}: <b>{o.courier_tracking}</b></p>}
              </div>
            </div>
            <div className="py-3 text-sm">
              <p><b>{o.name}</b> · {o.phone}</p>
              <p>{o.address}</p>
              {o.note && <p className="italic">নোট: {o.note}</p>}
            </div>
            <table className="w-full text-sm border-t"><thead><tr className="text-left"><th className="py-1">পণ্য</th><th>দাম</th><th>পরিমাণ</th><th className="text-right">মোট</th></tr></thead><tbody>
              {items.filter((i) => i.order_id === o.id).map((i, k) => <tr key={k} className="border-t"><td className="py-1">{i.name}{i.variant_name ? ` (${i.variant_name})` : ""}</td><td>{tk(i.price)}</td><td>{i.qty}</td><td className="text-right">{tk(i.total)}</td></tr>)}
            </tbody></table>
            <div className="text-sm ml-auto max-w-60 mt-3 space-y-0.5">
              <p className="flex justify-between"><span>সাবটোটাল</span><span>{tk(o.subtotal)}</span></p>
              <p className="flex justify-between"><span>ডেলিভারি</span><span>{tk(o.shipping)}</span></p>
              {o.discount > 0 && <p className="flex justify-between"><span>ডিসকাউন্ট</span><span>-{tk(o.discount)}</span></p>}
              {o.paid > 0 && <p className="flex justify-between"><span>অগ্রিম</span><span>-{tk(o.paid)}</span></p>}
              <p className="flex justify-between font-bold text-base border-t pt-1"><span>কালেক্ট করুন</span><span>{tk(o.total - o.paid)}</span></p>
            </div>
            <p className="text-center text-xs mt-6 text-slate-500">ধন্যবাদ আমাদের সাথে কেনাকাটার জন্য!</p>
          </article>
        ))}
      </div>
    </div>
  );
}
