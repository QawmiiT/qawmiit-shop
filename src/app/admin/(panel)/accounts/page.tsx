import { Landmark } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel, Stat } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { addTransaction, deleteTransaction } from "../../actions/misc";
import { AccNav } from "@/components/admin/acc-nav";
import { balances, isSetUp, natural } from "@/lib/accounting";
import { accSetup, accSyncOrders } from "../../actions/accounting";

export const metadata = { title: "একাউন্টস" };

export default async function Page({ searchParams }: PageProps<"/admin/accounts">) {
  await requireAdmin("accounts");
  const month = String((await searchParams).month || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 7));
  const [tx, sales, cats] = await Promise.all([
    q<{ id: number; type: string; category: string; amount: number; note: string | null; date: string; by: string | null }>(
      "SELECT t.*, DATE_FORMAT(t.date,'%d %b') date, a.name `by` FROM transactions t LEFT JOIN admins a ON a.id=t.created_by WHERE DATE_FORMAT(t.date,'%Y-%m')=$1 ORDER BY t.date DESC, t.id DESC",
      [month],
    ),
    one<{ revenue: number; cogs: number; shipping: number; n: number }>(
      `SELECT COALESCE(sum(o.total),0) revenue, COALESCE(sum(o.shipping),0) shipping, count(*) n,
        COALESCE((SELECT sum(COALESCE(i.cost,0)*i.qty) FROM order_items i JOIN orders o2 ON o2.id=i.order_id WHERE o2.status='delivered' AND DATE_FORMAT(CONVERT_TZ(o2.created_at,'+00:00','+06:00'),'%Y-%m')=$1),0) cogs
       FROM orders o WHERE o.status='delivered' AND DATE_FORMAT(CONVERT_TZ(o.created_at,'+00:00','+06:00'),'%Y-%m')=$1`,
      [month],
    ),
    q<{ category: string; type: string; v: number }>("SELECT category, type, sum(amount) v FROM transactions WHERE DATE_FORMAT(date,'%Y-%m')=$1 GROUP BY 1,2 ORDER BY v DESC", [month]),
  ]);
  const ready = await isSetUp();
  const bal = ready ? await balances() : [];
  const [mb, pending] = await Promise.all([
    ready ? balances(`${month}-${new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()}`, `${month}-01`) : Promise.resolve([]),
    one<{ n: number }>("SELECT count(*) n FROM orders o WHERE o.status='delivered' AND NOT EXISTS (SELECT 1 FROM acc_journals j WHERE j.source='order' AND j.source_id=o.id)"),
  ]);
  const sumType = (rows: typeof bal, t: string) => rows.filter((a) => a.type === t).reduce((x, a) => x + natural(a, false), 0);
  const banks = bal.filter((a) => a.is_bank);
  const inc = tx.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const exp = tx.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0);
  const s = sales ?? { revenue: 0, cogs: 0, shipping: 0, n: 0 };
  const net = s.revenue - s.cogs + inc - exp;
  return (
    <div className="space-y-4">
      <PageHead title="একাউন্টস (আয়-ব্যয়)" icon={Landmark}>
        <form className="flex gap-2"><input type="month" name="month" defaultValue={month} className="input" aria-label="মাস" /><button className="btn btn-ghost">দেখুন</button></form>
      </PageHead>
      <AccNav active="" />
      {!ready ? (
        <Panel title="Setup">
          <p className="text-sm text-slate-600 mb-3">শুরু করতে ডিফল্ট Chart of Accounts তৈরি করুন (Cash, bKash, Nagad, Bank, Sales, COGS, VAT Payable, খরচের খাত ইত্যাদি)। পরে নিজের মতো বদলাতে পারবেন।</p>
          <form action={accSetup}><Submit className="btn btn-brand">Chart of Accounts তৈরি করুন</Submit></form>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label="এই মাসের আয় (জার্নাল)" value={tk(sumType(mb, "income"))} />
            <Stat label="এই মাসের খরচ (জার্নাল)" value={tk(sumType(mb, "expense"))} />
            <Stat label="এই মাসের নেট লাভ" value={<span className={sumType(mb, "income") - sumType(mb, "expense") < 0 ? "text-rose-600" : "text-emerald-700"}>{tk(sumType(mb, "income") - sumType(mb, "expense"))}</span>} />
            <Stat label="মোট ক্যাশ ও ব্যাংক" value={tk(banks.reduce((x, a) => x + natural(a), 0))} sub={banks.map((a) => `${a.name.split(" (")[0]}: ${tk(natural(a))}`).slice(0, 3).join(" · ")} />
          </div>
          {(pending?.n ?? 0) > 0 && (
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p><b>{pending?.n}</b> টি ডেলিভারড (Paid) অর্ডারের হিসাব এখনো জার্নালে ওঠেনি।</p>
                <form action={accSyncOrders}><Submit className="btn btn-brand py-1.5">অর্ডার থেকে অটো জার্নাল</Submit></form>
              </div>
            </Panel>
          )}
        </>
      )}
      <h2 className="font-semibold pt-2">দ্রুত আয়-ব্যয় খাতা</h2>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Stat label="ডেলিভারড সেল" value={tk(s.revenue)} sub={`${s.n} অর্ডার`} />
        <Stat label="পণ্যের ক্রয় মূল্য" value={tk(s.cogs)} />
        <Stat label="অন্যান্য আয়" value={tk(inc)} />
        <Stat label="খরচ" value={tk(exp)} />
        <Stat label="নেট লাভ/ক্ষতি" value={<span className={net < 0 ? "text-rose-600" : "text-emerald-700"}>{tk(net)}</span>} />
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Panel title="নতুন এন্ট্রি">
          <form action={addTransaction} className="space-y-2 text-sm">
            <select name="type" className="input" aria-label="টাইপ"><option value="expense">খরচ</option><option value="income">আয়</option></select>
            <input name="category" list="cats" className="input" placeholder="খাত (যেমন: Facebook Ads, অফিস ভাড়া, বেতন)" required aria-label="খাত" />
            <datalist id="cats">{["Facebook Ads", "Google Ads", "অফিস ভাড়া", "বেতন", "প্যাকেজিং", "কুরিয়ার চার্জ", "পণ্য ক্রয়", "ইউটিলিটি", "অন্যান্য"].map((c) => <option key={c} value={c} />)}</datalist>
            <input name="amount" type="number" className="input" placeholder="টাকা" required aria-label="টাকা" />
            <input name="date" type="date" className="input" aria-label="তারিখ" />
            <input name="note" className="input" placeholder="নোট" aria-label="নোট" />
            <Submit className="btn btn-brand w-full">যোগ করুন</Submit>
          </form>
        </Panel>
        <Panel title="লেনদেন" className="lg:col-span-2">
          <table className="admin"><tbody>{tx.map((t) => (
            <tr key={t.id}><td className="text-xs">{t.date}</td><td>{t.category}<p className="text-xs text-slate-500">{t.note} {t.by && `· ${t.by}`}</p></td>
              <td className={t.type === "income" ? "text-emerald-700" : "text-rose-600"}>{t.type === "income" ? "+" : "-"}{tk(t.amount)}</td>
              <td><form action={deleteTransaction}><input type="hidden" name="id" value={t.id} /><Submit className="text-xs text-slate-400" confirm="ডিলিট করবেন?">✕</Submit></form></td></tr>
          ))}</tbody></table>
          {cats.length > 0 && <div className="mt-4 flex flex-wrap gap-2 text-xs">{cats.map((c) => <span key={c.category + c.type} className="bg-slate-100 rounded px-2 py-1">{c.category}: {tk(c.v)}</span>)}</div>}
        </Panel>
      </div>
    </div>
  );
}
