import { Landmark } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel, Stat } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { addTransaction, deleteTransaction } from "../../actions/misc";

export const metadata = { title: "একাউন্টস" };

export default async function Page({ searchParams }: PageProps<"/admin/accounts">) {
  await requireAdmin("accounts");
  const month = String((await searchParams).month || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 7));
  const [tx, sales, cats] = await Promise.all([
    q<{ id: number; type: string; category: string; amount: number; note: string | null; date: string; by: string | null }>(
      "SELECT t.*, to_char(t.date,'DD Mon') date, a.name by FROM transactions t LEFT JOIN admins a ON a.id=t.created_by WHERE to_char(t.date,'YYYY-MM')=$1 ORDER BY t.date DESC, t.id DESC",
      [month],
    ),
    one<{ revenue: number; cogs: number; shipping: number; n: number }>(
      `SELECT COALESCE(sum(o.total),0)::int revenue, COALESCE(sum(o.shipping),0)::int shipping, count(*)::int n,
        COALESCE((SELECT sum(COALESCE(i.cost,0)*i.qty) FROM order_items i JOIN orders o2 ON o2.id=i.order_id WHERE o2.status='delivered' AND to_char(o2.created_at AT TIME ZONE 'Asia/Dhaka','YYYY-MM')=$1),0)::int cogs
       FROM orders o WHERE o.status='delivered' AND to_char(o.created_at AT TIME ZONE 'Asia/Dhaka','YYYY-MM')=$1`,
      [month],
    ),
    q<{ category: string; type: string; v: number }>("SELECT category, type, sum(amount)::int v FROM transactions WHERE to_char(date,'YYYY-MM')=$1 GROUP BY 1,2 ORDER BY v DESC", [month]),
  ]);
  const inc = tx.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const exp = tx.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0);
  const s = sales ?? { revenue: 0, cogs: 0, shipping: 0, n: 0 };
  const net = s.revenue - s.cogs + inc - exp;
  return (
    <div className="space-y-4">
      <PageHead title="একাউন্টস (আয়-ব্যয়)" icon={Landmark}>
        <form className="flex gap-2"><input type="month" name="month" defaultValue={month} className="input" aria-label="মাস" /><button className="btn btn-ghost">দেখুন</button></form>
      </PageHead>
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
