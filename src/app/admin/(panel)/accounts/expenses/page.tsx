import { Receipt } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel, Stat } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { AccNav } from "@/components/admin/acc-nav";
import { accounts } from "@/lib/accounting";
import { saveExpense, deleteJournal } from "../../../actions/accounting";

export const metadata = { title: "Expenses" };

export default async function Page({ searchParams }: PageProps<"/admin/accounts/expenses">) {
  await requireAdmin("accounts");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const sp = await searchParams;
  const month = String(sp.month || today.slice(0, 7));
  const [accs, rows, byCat] = await Promise.all([
    accounts(true),
    q<{ id: number; date: string; memo: string | null; ref: string | null; vat: number; amount: number; cat: string; paid: string }>(
      `SELECT j.id, DATE_FORMAT(j.date,'%d %b') date, j.memo, j.ref, j.vat,
         (SELECT sum(l.credit) FROM acc_lines l WHERE l.journal_id = j.id) amount,
         (SELECT a.name FROM acc_lines l JOIN acc_accounts a ON a.id = l.account_id WHERE l.journal_id = j.id AND l.debit > 0 AND a.type = 'expense' LIMIT 1) cat,
         (SELECT a.name FROM acc_lines l JOIN acc_accounts a ON a.id = l.account_id WHERE l.journal_id = j.id AND l.credit > 0 LIMIT 1) paid
       FROM acc_journals j WHERE j.source = 'expense' AND DATE_FORMAT(j.date,'%Y-%m') = $1 ORDER BY j.date DESC, j.id DESC`,
      [month],
    ),
    q<{ name: string; v: number }>(
      `SELECT a.name, sum(l.debit) v FROM acc_lines l JOIN acc_accounts a ON a.id = l.account_id JOIN acc_journals j ON j.id = l.journal_id
       WHERE a.type = 'expense' AND j.source <> 'order' AND DATE_FORMAT(j.date,'%Y-%m') = $1 GROUP BY a.id, a.name ORDER BY v DESC`,
      [month],
    ),
  ]);
  const exp = accs.filter((a) => a.type === "expense");
  const banks = accs.filter((a) => a.is_bank || a.type === "liability");
  const total = rows.reduce((x, r) => x + Number(r.amount), 0);
  return (
    <div className="space-y-4">
      <PageHead title="Expenses (খরচ)" icon={Receipt}>
        <form className="flex gap-2"><input type="month" name="month" defaultValue={month} className="input" aria-label="মাস" /><button className="btn btn-ghost">দেখুন</button></form>
      </PageHead>
      <AccNav active="expenses" />
      {sp.err && <p className="card p-3 bg-rose-50 text-rose-700 text-sm" role="alert">⚠ {String(sp.err)}</p>}
      {!exp.length ? <Panel><p className="text-sm">আগে সারাংশ পেজ থেকে Chart of Accounts তৈরি করুন।</p></Panel> : (
        <Panel title="নতুন খরচ">
          <form action={saveExpense} className="grid sm:grid-cols-4 gap-2 items-end text-sm">
            <div><label className="label">খরচের খাত</label><select name="expense_account" className="input" required>{exp.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <div><label className="label">কোথা থেকে দেওয়া</label><select name="paid_from" className="input" required>{banks.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <div><label className="label">টাকা (মোট)</label><input name="amount" type="number" min={1} className="input" required /></div>
            <div><label className="label">এর মধ্যে VAT (ইনপুট)</label><input name="vat" type="number" min={0} className="input" placeholder="0" /></div>
            <div><label className="label">তারিখ</label><input name="date" type="date" defaultValue={today} className="input" /></div>
            <div><label className="label">ভাউচার / রসিদ নং</label><input name="ref" className="input" /></div>
            <div className="sm:col-span-2"><label className="label">নোট</label><input name="memo" className="input" /></div>
            <Submit className="btn btn-brand py-2">যোগ করুন</Submit>
          </form>
        </Panel>
      )}
      <div className="grid sm:grid-cols-3 gap-3">
        <Stat label="এই মাসের খরচ" value={tk(total)} sub={`${rows.length} টি এন্ট্রি`} />
        <div className="sm:col-span-2 card p-4 text-sm">
          <p className="font-semibold mb-2">খাত অনুযায়ী</p>
          <div className="flex flex-wrap gap-2">{byCat.map((c) => <span key={c.name} className="bg-slate-100 rounded px-2 py-1">{c.name}: {tk(c.v)}</span>)}</div>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="admin">
          <thead><tr><th>তারিখ</th><th>খাত</th><th>দেওয়া হয়েছে</th><th>নোট</th><th>VAT</th><th>টাকা</th><th></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td className="text-xs">{r.date}</td><td>{r.cat}</td><td className="text-xs">{r.paid}</td><td className="text-xs">{r.memo}{r.ref && ` #${r.ref}`}</td><td className="text-xs">{r.vat ? tk(r.vat) : ""}</td><td className="font-semibold">{tk(r.amount)}</td>
              <td><form action={deleteJournal.bind(null, r.id)}><Submit className="text-xs text-slate-400" confirm="মুছবেন?">✕</Submit></form></td></tr>
          ))}</tbody>
        </table>
        {!rows.length && <p className="p-4 text-sm text-slate-500">এই মাসে কোনো খরচ নেই।</p>}
      </div>
    </div>
  );
}
