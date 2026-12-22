import Link from "next/link";
import { Printer, Receipt, Tag, LayoutGrid } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { orderDocs } from "@/lib/print";
import { PageHead, Empty } from "@/components/admin/ui";
import { PrintButton } from "@/components/admin/print-button";
import { Invoice, invoiceItems, type InvOrder } from "@/components/common/invoice";
import { TEMPLATES, OrderPages, findTpl, mergeCustom, pageCss } from "@/components/print/render";

export const metadata = { title: "ইনভয়েস প্রিন্ট" };

export default async function Invoices({ searchParams }: PageProps<"/admin/invoices">) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const ids = String(sp.ids || "").split(",").map(Number).filter(Boolean);
  const no = String(sp.no || "");
  const status = String(sp.status || "");
  const kind = sp.kind === "sticker" ? "sticker" : "invoice";
  const s = await loadSettings();
  const pick = findTpl(String(sp.tpl || ""));
  const tpl = pick && pick.kind === kind ? pick.id : findTpl(s.print[kind])?.id ?? (kind === "sticker" ? "st4" : "classic");
  const orders = await q<InvOrder>(
    ids.length ? "SELECT * FROM orders WHERE id IN ($1) ORDER BY id" : no ? "SELECT * FROM orders WHERE order_no = $1" : status ? "SELECT * FROM orders WHERE status = $1 ORDER BY id LIMIT 200" : "SELECT * FROM orders WHERE false",
    ids.length ? [ids] : no ? [no] : status ? [status] : [],
  );
  const classic = tpl === "classic";
  const items = classic ? await invoiceItems(orders.map((o) => o.id)) : [];
  const docs = classic ? [] : await orderDocs(orders, s);
  const c = mergeCustom(s.print.custom[tpl]);
  const keep = { ...(ids.length ? { ids: ids.join(",") } : {}), ...(no ? { no } : {}), ...(status ? { status } : {}) };
  const href = (k: string) => `/admin/invoices?${new URLSearchParams({ ...keep, kind: k })}`;

  return (
    <div>
      {/* eslint-disable-next-line react/no-danger */}
      <style dangerouslySetInnerHTML={{ __html: `${classic ? "" : pageCss(tpl)} @media print { body { background: #fff !important; } .lg\\:ml-64 { margin-left: 0 !important; } main { padding: 0 !important; } .sheets { gap: 0 !important; } .print-sheet { box-shadow: none !important; } }` }} />
      <div className="no-print">
        <PageHead title={kind === "sticker" ? "স্টিকার প্রিন্ট" : "ইনভয়েস প্রিন্ট"} icon={Printer}>{orders.length > 0 && <PrintButton />}</PageHead>
        <div className="card p-3 mb-3 flex flex-wrap items-center gap-2 text-sm">
          <Link href={href("invoice")} className={`btn ${kind === "invoice" ? "btn-brand" : "btn-ghost"} px-3! py-1.5!`}><Receipt size={15} /> Invoice</Link>
          <Link href={href("sticker")} className={`btn ${kind === "sticker" ? "btn-brand" : "btn-ghost"} px-3! py-1.5!`}><Tag size={15} /> Sticker</Link>
          <form className="flex flex-wrap gap-2 items-center">
            {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <input type="hidden" name="kind" value={kind} />
            <select name="tpl" defaultValue={tpl} className="input w-auto" aria-label="টেমপ্লেট">
              {TEMPLATES.filter((t) => t.kind === kind).map((t) => <option key={t.id} value={t.id}>{t.name}{t.id === s.print[kind] ? " (ডিফল্ট)" : ""}</option>)}
            </select>
            <button className="btn btn-ghost px-3! py-1.5!">দেখুন</button>
          </form>
          <Link href={`/admin/print-templates?tab=${kind}`} className="btn btn-ghost px-3! py-1.5! ml-auto"><LayoutGrid size={15} /> সব টেমপ্লেট</Link>
        </div>
        <form className="card p-3 mb-4 flex flex-wrap gap-2 text-sm">
          <input type="hidden" name="kind" value={kind} />
          <select name="status" defaultValue={status} className="input w-auto" aria-label="স্ট্যাটাস"><option value="">স্ট্যাটাস অনুযায়ী সব প্রিন্ট</option><option value="pending">New Orders</option><option value="confirmed">Confirmed</option><option value="ready">Ready To Delivery</option><option value="shipped">In-Courier</option></select>
          <button className="btn btn-brand">লোড করুন</button>
          <span className="text-slate-500 self-center">অথবা অর্ডার লিস্ট থেকে সিলেক্ট করে &ldquo;ইনভয়েস প্রিন্ট&rdquo; বা &ldquo;স্টিকার প্রিন্ট&rdquo; দিন।</span>
        </form>
      </div>
      {!orders.length && <Empty text="কোনো অর্ডার সিলেক্ট করা হয়নি" />}
      {classic ? (
        <div className="grid gap-4 print:gap-0">
          {orders.map((o) => <Invoice key={o.id} o={o} items={items} s={s} />)}
        </div>
      ) : (
        <div className="sheets flex flex-col items-center gap-4 [&_.print-sheet]:shadow-md print:block">
          {docs.map((d) => <OrderPages key={d.no} id={tpl} d={d} c={c} />)}
        </div>
      )}
    </div>
  );
}
