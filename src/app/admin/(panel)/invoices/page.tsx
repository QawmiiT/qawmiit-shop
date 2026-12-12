import { Printer } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { PageHead, Empty } from "@/components/admin/ui";
import { PrintButton } from "@/components/admin/print-button";
import { Invoice, invoiceItems, type InvOrder } from "@/components/common/invoice";

export const metadata = { title: "ইনভয়েস প্রিন্ট" };

export default async function Invoices({ searchParams }: PageProps<"/admin/invoices">) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const ids = String(sp.ids || "").split(",").map(Number).filter(Boolean);
  const no = String(sp.no || "");
  const status = String(sp.status || "");
  const s = await loadSettings();
  const orders = await q<InvOrder>(
    ids.length ? "SELECT * FROM orders WHERE id IN ($1) ORDER BY id" : no ? "SELECT * FROM orders WHERE order_no = $1" : status ? "SELECT * FROM orders WHERE status = $1 ORDER BY id LIMIT 200" : "SELECT * FROM orders WHERE false",
    ids.length ? [ids] : no ? [no] : status ? [status] : [],
  );
  const items = await invoiceItems(orders.map((o) => o.id));

  return (
    <div>
      <div className="no-print">
        <PageHead title="ইনভয়েস প্রিন্ট" icon={Printer}>{orders.length > 0 && <PrintButton />}</PageHead>
        <form className="card p-3 mb-4 flex flex-wrap gap-2 text-sm">
          <select name="status" defaultValue={status} className="input w-auto" aria-label="স্ট্যাটাস"><option value="">স্ট্যাটাস অনুযায়ী সব প্রিন্ট</option><option value="pending">New Orders</option><option value="confirmed">Confirmed</option><option value="ready">Ready To Delivery</option><option value="shipped">In-Courier</option></select>
          <button className="btn btn-brand">লোড করুন</button>
          <span className="text-slate-500 self-center">অথবা অর্ডার লিস্ট থেকে সিলেক্ট করে &ldquo;ইনভয়েস প্রিন্ট&rdquo; দিন।</span>
        </form>
      </div>
      {!orders.length && <Empty text="কোনো অর্ডার সিলেক্ট করা হয়নি" />}
      <div className="grid gap-4 print:gap-0">
        {orders.map((o) => <Invoice key={o.id} o={o} items={items} s={s} />)}
      </div>
    </div>
  );
}
