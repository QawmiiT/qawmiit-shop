import { Suspense } from "react";
import Link from "next/link";
import { one } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import { normalizePhone, STATUS_LABEL, tk, fmtDate } from "@/lib/format";

export const metadata = { title: "অর্ডার ট্র্যাক করুন" };

const STEPS = ["pending", "confirmed", "processing", "ready", "shipped", "delivered"];

export default function Page(props: PageProps<"/track">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-4">অর্ডার ট্র্যাক করুন</h1>
      <Suspense fallback={null}>
        <Tracker {...props} />
      </Suspense>
    </div>
  );
}

async function Tracker({ searchParams }: PageProps<"/track">) {
  const sp = await searchParams;
  const no = String(sp.no || "").trim();
  const phone = normalizePhone(String(sp.phone || ""));
  const o =
    no && phone
      ? await one<{ order_no: string; status: string; total: number; courier: string | null; courier_tracking: string | null; created_at: string }>(
          "SELECT order_no, status, total, courier, courier_tracking, created_at FROM orders WHERE order_no = $1 AND phone = $2",
          [no, phone],
        )
      : null;
  const idx = o ? STEPS.indexOf(o.status) : -1;
  const dl = (await getPublicSettings()).sf.tracking?.downloadInvoice !== false;
  return (
    <>
      <form className="card p-5 grid gap-3">
        <input name="no" defaultValue={no} required className="input" placeholder="অর্ডার নম্বর" aria-label="অর্ডার নম্বর" />
        <input name="phone" defaultValue={String(sp.phone || "")} required className="input" placeholder="মোবাইল নম্বর" aria-label="মোবাইল নম্বর" inputMode="tel" />
        <button className="btn btn-brand">ট্র্যাক করুন</button>
      </form>
      {no && phone && !o && <p className="mt-4 text-rose-600">এই তথ্যে কোনো অর্ডার পাওয়া যায়নি।</p>}
      {o && (
        <div className="card p-5 mt-5">
          <p className="font-semibold">#{o.order_no} · {tk(o.total)}</p>
          <p className="text-sm text-slate-500">{fmtDate(o.created_at)}</p>
          {idx >= 0 ? (
            <ol className="mt-4 space-y-3">
              {STEPS.map((st, i) => (
                <li key={st} className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full grid place-items-center text-xs font-bold ${i <= idx ? "bg-brand text-white" : "bg-slate-200 text-slate-500"}`}>{i + 1}</span>
                  <span className={i <= idx ? "font-semibold" : "text-slate-500"}>{STATUS_LABEL[st]}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 font-semibold">স্ট্যাটাস: {o.status.startsWith("custom") ? "Processing" : STATUS_LABEL[o.status]}</p>
          )}
          {o.courier_tracking && <p className="mt-4 text-sm">কুরিয়ার: {o.courier} · ট্র্যাকিং: <b>{o.courier_tracking}</b></p>}
          {dl && <Link href={`/track/invoice?no=${encodeURIComponent(o.order_no)}&phone=${phone}`} prefetch={false} className="btn btn-ghost border mt-4">ইনভয়েস ডাউনলোড</Link>}
        </div>
      )}
    </>
  );
}
