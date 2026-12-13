import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { one, q } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import { tk, STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "অর্ডার সম্পন্ন", robots: { index: false } };

export default function Page(props: PageProps<"/order/[no]">) {
  return (
    <Suspense fallback={<div className="min-h-[50vh]" />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: PageProps<"/order/[no]">) {
  const { no } = await params;
  const [o, s] = await Promise.all([
    one<{ id: number; order_no: string; name: string; total: number; shipping: number; discount: number; status: string; payment_method: string; payment_status: string }>(
      "SELECT id, order_no, name, total, shipping, discount, status, payment_method, payment_status FROM orders WHERE order_no = $1",
      [no],
    ),
    getPublicSettings(),
  ]);
  if (!o) notFound();
  const items = await q<{ name: string; variant_name: string | null; qty: number; total: number }>("SELECT name, variant_name, qty, total FROM order_items WHERE order_id = $1", [o.id]);
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="card p-6 text-center">
        <CheckCircle2 className="mx-auto text-emerald-600" size={56} />
        <h1 className="text-2xl font-bold mt-3">ধন্যবাদ, {o.name}!</h1>
        <p className="mt-2 text-slate-600 whitespace-pre-line">
          {String(s.sf.thanks?.message || s.checkout.orderSuccessMessage)
            .replaceAll("{name}", o.name)
            .replaceAll("{orderID}", o.order_no)
            .replaceAll("{totalAmount}", String(o.total))
            .replaceAll("{MySite}", s.store.name)}
        </p>
        <p className="mt-4 text-sm">অর্ডার নম্বর: <b className="text-lg">#{o.order_no}</b></p>
        <p className="text-sm">স্ট্যাটাস: {o.status.startsWith("custom") ? "Processing" : STATUS_LABEL[o.status]} · পেমেন্ট: {o.payment_status === "paid" ? "পরিশোধিত" : o.payment_method === "cod" ? "ক্যাশ অন ডেলিভারি" : "যাচাই চলছে"}</p>
      </div>
      <div className="card p-5 mt-4 text-sm">
        <ul className="divide-y">
          {items.map((i, k) => (
            <li key={k} className="py-2 flex justify-between gap-3"><span>{i.name}{i.variant_name ? ` (${i.variant_name})` : ""} x {i.qty}</span><span>{tk(i.total)}</span></li>
          ))}
        </ul>
        <div className="flex justify-between pt-2"><span>ডেলিভারি</span><span>{tk(o.shipping)}</span></div>
        {o.discount > 0 && <div className="flex justify-between"><span>ডিসকাউন্ট</span><span>-{tk(o.discount)}</span></div>}
        <div className="flex justify-between font-bold text-base pt-2 border-t mt-2"><span>সর্বমোট</span><span>{tk(o.total)}</span></div>
      </div>
      <div className="flex gap-3 justify-center mt-6">
        <Link href="/" className="btn btn-ghost">হোমে ফিরুন</Link>
        <Link href={`/track?no=${o.order_no}`} className="btn btn-brand">অর্ডার ট্র্যাক করুন</Link>
      </div>
    </div>
  );
}
