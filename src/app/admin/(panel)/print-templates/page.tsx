import Link from "next/link";
import { Printer, Receipt, Tag, FileText, Check, Pencil } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { printStore } from "@/lib/print";
import { PageHead } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { Invoice, type InvOrder } from "@/components/common/invoice";
import { TEMPLATES, OrderPages, VoucherPage, Thumb, mergeCustom, sampleOrder, sampleVoucher, type Kind } from "@/components/print/render";
import { setPrintDefault } from "../../actions/print";

export const metadata = { title: "Print Templates" };

const TABS: { key: Kind; label: string; icon: typeof Receipt; hint: string }[] = [
  { key: "invoice", label: "Invoice", icon: Receipt, hint: "A4, A5 ও হাফ শিট ইনভয়েস" },
  { key: "sticker", label: "Sticker", icon: Tag, hint: "কুরিয়ার স্টিকার ও পার্সেল লেবেল" },
  { key: "voucher", label: "Purchase Voucher", icon: FileText, hint: "সাপ্লায়ার থেকে কেনার ভাউচার" },
];

const SAMPLE_INV = { id: 0, order_no: "INV-10045", name: "Md. Tanvir Rahman", phone: "01712345678", address: "House 25, Road 11, Uttara", district: "Dhaka", subtotal: 3150, shipping: 80, discount: 150, total: 3080, paid: 500, payment_method: "cod", courier: "steadfast", courier_tracking: "SF123456789BD", note: "Gift wrap the first item.", admin_note: null, created_at: new Date().toISOString() } as InvOrder;
const SAMPLE_ITEMS = [
  { order_id: 0, name: "Premium Cotton Panjabi", variant_name: "Navy Blue", price: 1850, qty: 1, total: 1850, sku: "PNJ-NVY-L", image: null },
  { order_id: 0, name: "Leather Wallet", variant_name: null, price: 650, qty: 2, total: 1300, sku: "WLT-BRN-01", image: null },
];

export default async function Page({ searchParams }: PageProps<"/admin/print-templates">) {
  await requireAdmin("settings");
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.key === sp.tab)?.key ?? "invoice") as Kind;
  const s = await loadSettings();
  const store = printStore(s);
  const order = sampleOrder(store);
  const voucher = sampleVoucher(store);
  const list = TEMPLATES.filter((t) => t.kind === tab);
  const current = s.print[tab];

  return (
    <div>
      <PageHead title="Print Templates" icon={Printer}>
        <Link href={tab === "voucher" ? "/admin/purchases" : `/admin/invoices?kind=${tab}`} className="btn btn-ghost"><Printer size={16} /> প্রিন্ট পেজ</Link>
      </PageHead>
      <div className="flex flex-wrap gap-2 mb-4">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/print-templates?tab=${t.key}`} className={`btn ${tab === t.key ? "btn-brand" : "btn-ghost bg-white"}`}>
            <t.icon size={16} /> {t.label} <span className="text-xs opacity-75">({TEMPLATES.filter((x) => x.kind === t.key).length})</span>
          </Link>
        ))}
      </div>
      <p className="text-sm text-slate-500 mb-4">{TABS.find((t) => t.key === tab)!.hint}। যেটা পছন্দ, &ldquo;ডিফল্ট করুন&rdquo; দিন: প্রিন্ট করলে সেটাই আসবে। &ldquo;Customize&rdquo; দিয়ে রং, লোগো, বারকোড, SKU, নোট, লেখার সাইজ বদলানো যায়।</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {list.map((t) => {
          const c = mergeCustom(s.print.custom[t.id]);
          const on = current === t.id;
          return (
            <div key={t.id} className={`card p-3 flex flex-col gap-2 ${on ? "ring-2 ring-brand" : ""}`}>
              <div className="rounded border bg-slate-50 p-2 flex justify-center">
                <Thumb meta={t} box={200}>
                  {t.id === "classic" ? <Invoice o={SAMPLE_INV} items={SAMPLE_ITEMS} s={s} /> : t.kind === "voucher" ? <VoucherPage id={t.id} d={voucher} c={c} /> : <OrderPages id={t.id} d={order} c={c} />}
                </Thumb>
              </div>
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold leading-tight">{t.name}</p>
                {on && <span className="rounded px-1.5 py-0.5 text-xs bg-brand text-white shrink-0 inline-flex items-center gap-1"><Check size={12} /> ডিফল্ট</span>}
              </div>
              <p className="text-xs text-slate-500 flex-1">{t.desc}{t.h ? "" : " (অটো হাইট)"}</p>
              <div className="flex gap-2">
                {!on && (
                  <form action={setPrintDefault}>
                    <input type="hidden" name="id" value={t.id} />
                    <Submit className="btn btn-brand px-3! py-1.5! text-sm"><Check size={14} /> ডিফল্ট করুন</Submit>
                  </form>
                )}
                {t.id === "classic"
                  ? <Link href="/admin/theme?tab=invoice" className="btn btn-ghost px-3! py-1.5! text-sm"><Pencil size={14} /> Customize</Link>
                  : <Link href={`/admin/print-templates/${t.id}`} className="btn btn-ghost px-3! py-1.5! text-sm"><Pencil size={14} /> Customize</Link>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
