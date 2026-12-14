import Link from "next/link";
import { Percent } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { tk } from "@/lib/format";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel, Stat } from "@/components/admin/ui";
import { AccNav } from "@/components/admin/acc-nav";
import { PrintButton } from "@/components/admin/print-button";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";
import { vatOf } from "@/lib/accounting";

export const metadata = { title: "VAT & Mushak" };

export default async function Page({ searchParams }: PageProps<"/admin/accounts/vat">) {
  await requireAdmin("accounts");
  const s = await loadSettings();
  const v = s.vat;
  const month = String((await searchParams).month || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 7));
  const range = `o.status = 'delivered' AND DATE_FORMAT(CONVERT_TZ(o.created_at,'+00:00','+06:00'),'%Y-%m') = $1`;
  const [orders, input] = await Promise.all([
    q<{ id: number; order_no: string; name: string; d: string; subtotal: number; discount: number; shipping: number; total: number }>(
      `SELECT o.id, o.order_no, o.name, DATE_FORMAT(CONVERT_TZ(o.created_at,'+00:00','+06:00'),'%d %b') d, o.subtotal, o.discount, o.shipping, o.total FROM orders o WHERE ${range} ORDER BY o.created_at`,
      [month],
    ),
    one<{ vat: number; n: number }>("SELECT COALESCE(sum(vat),0) vat, count(*) n FROM acc_journals WHERE source = 'expense' AND vat > 0 AND DATE_FORMAT(date,'%Y-%m') = $1", [month]),
  ]);
  const rows = orders.map((o) => {
    const goods = o.subtotal - o.discount;
    const base = goods + (v.deliveryVat ? o.shipping : 0);
    const vat = vatOf(goods, v) + (v.deliveryVat ? vatOf(o.shipping, v) : 0);
    return { ...o, value: v.inclusive ? base - vat : base, vat };
  });
  const sales = rows.reduce((x, r) => x + r.value, 0);
  const output = rows.reduce((x, r) => x + r.vat, 0);
  const inVat = Number(input?.vat ?? 0);
  return (
    <div className="space-y-4">
      <PageHead title="VAT & Tax · Mushak" icon={Percent}><PrintButton /></PageHead>
      <AccNav active="vat" />
      <div className="print:hidden">
        <SettingsForm sections={["vat"]} perm="accounts">
          <Panel title="VAT & Tax Settings">
            <div className="grid sm:grid-cols-3 gap-3">
              <SBool name="vat.enabled" label="VAT হিসাব চালু" value={v.enabled} />
              <SBool name="vat.inclusive" label="দামের মধ্যেই VAT ধরা (Inclusive)" value={v.inclusive} />
              <SBool name="vat.deliveryVat" label="ডেলিভারি চার্জেও VAT" value={v.deliveryVat} />
              <SText name="vat.rate" label="VAT রেট %" value={v.rate} type="number" />
              <SText name="vat.bin" label="BIN নম্বর" value={v.bin} placeholder="000000000-0000" />
              <SText name="vat.company" label="প্রতিষ্ঠানের নাম (মূসক চালানে)" value={v.company} placeholder={s.store.name} />
              <div className="sm:col-span-3"><SText name="vat.address" label="ঠিকানা (মূসক চালানে)" value={v.address} placeholder={s.store.address} /></div>
            </div>
          </Panel>
        </SettingsForm>
      </div>
      <form className="card p-3 flex gap-2 items-end text-sm print:hidden">
        <div><label className="label">মাস (Mushak 9.1)</label><input type="month" name="month" defaultValue={month} className="input" /></div>
        <button className="btn btn-brand">দেখুন</button>
      </form>
      <Panel title={`মূসক-৯.১ (VAT Return সারাংশ) · ${month}`}>
        <p className="text-xs text-slate-500 mb-3">{v.company || s.store.name} · BIN: {v.bin || "—"} · রেট {v.rate}% {v.inclusive ? "(দামের মধ্যে)" : "(দামের উপর)"}{!v.enabled && " · VAT হিসাব বন্ধ আছে"}</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="বিক্রয় মূল্য (VAT ছাড়া)" value={tk(sales)} sub={`${rows.length} টি চালান`} />
          <Stat label="আউটপুট VAT (বিক্রয়)" value={tk(output)} />
          <Stat label="ইনপুট VAT (ক্রয়/খরচ)" value={tk(inVat)} sub={`${input?.n ?? 0} টি খরচ`} />
          <Stat label="নিট প্রদেয় VAT" value={<span className={output - inVat < 0 ? "text-emerald-700" : "text-rose-600"}>{tk(output - inVat)}</span>} />
        </div>
        <p className="text-xs text-slate-500 mt-3">এটি হিসাবের সারাংশ; NBR এর অনলাইন রিটার্নে (VAT Online) এই সংখ্যাগুলো বসাবেন। ডেলিভারড (Paid) অর্ডার ধরা হয়েছে।</p>
      </Panel>
      <Panel title="মূসক-৬.৩ (কর চালান)">
        <div className="overflow-x-auto">
          <table className="admin text-sm">
            <thead><tr><th>তারিখ</th><th>চালান</th><th>ক্রেতা</th><th className="text-right">মূল্য</th><th className="text-right">VAT</th><th className="text-right">মোট</th><th></th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}><td className="text-xs">{r.d}</td><td>#{r.order_no}</td><td>{r.name}</td><td className="text-right">{tk(r.value)}</td><td className="text-right">{tk(r.vat)}</td><td className="text-right">{tk(r.total)}</td>
                <td className="print:hidden"><Link href={`/admin/accounts/mushak/${r.id}`} target="_blank" className="text-brand text-xs">৬.৩ প্রিন্ট</Link></td></tr>
            ))}</tbody>
          </table>
          {!rows.length && <p className="p-3 text-sm text-slate-500">এই মাসে ডেলিভারড অর্ডার নেই।</p>}
        </div>
      </Panel>
    </div>
  );
}
