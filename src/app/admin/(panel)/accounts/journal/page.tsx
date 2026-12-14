import { NotebookPen } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { AccNav } from "@/components/admin/acc-nav";
import { accounts } from "@/lib/accounting";
import { saveJournal, deleteJournal } from "../../../actions/accounting";

export const metadata = { title: "Journal" };

type J = { id: number; date: string; ref: string | null; memo: string | null; source: string; by: string | null; jl: { code: string; name: string; debit: number; credit: number }[] };

export default async function Page({ searchParams }: PageProps<"/admin/accounts/journal">) {
  await requireAdmin("accounts");
  const sp = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const from = String(sp.from || today.slice(0, 8) + "01");
  const to = String(sp.to || today);
  const src = ["manual", "expense", "order"].includes(String(sp.src)) ? String(sp.src) : "";
  const [accs, rows] = await Promise.all([
    accounts(true),
    q<J>(
      `SELECT j.id, DATE_FORMAT(j.date,'%d %b %Y') date, j.ref, j.memo, j.source, a.name \`by\`,
         (SELECT JSON_ARRAYAGG(JSON_OBJECT('code', c.code, 'name', c.name, 'debit', l.debit, 'credit', l.credit)) FROM acc_lines l JOIN acc_accounts c ON c.id = l.account_id WHERE l.journal_id = j.id) jl
       FROM acc_journals j LEFT JOIN admins a ON a.id = j.created_by
       WHERE j.date BETWEEN $1 AND $2 AND ($3 = '' OR j.source = $3) ORDER BY j.date DESC, j.id DESC LIMIT 300`,
      [from, to, src],
    ),
  ]);
  const parse = (l: J["jl"] | string | null) => (typeof l === "string" ? (JSON.parse(l) as J["jl"]) : l ?? []);
  return (
    <div className="space-y-4">
      <PageHead title="Journal (হিসাব এন্ট্রি)" icon={NotebookPen} />
      <AccNav active="journal" />
      {sp.err && <p className="card p-3 bg-rose-50 text-rose-700 text-sm" role="alert">⚠ {String(sp.err)}</p>}
      <Panel title="নতুন জার্নাল এন্ট্রি">
        <form action={saveJournal} className="space-y-2 text-sm">
          <div className="grid sm:grid-cols-4 gap-2">
            <div><label className="label">তারিখ</label><input type="date" name="date" defaultValue={today} className="input" /></div>
            <div><label className="label">রেফারেন্স</label><input name="ref" className="input" placeholder="ভাউচার নং" /></div>
            <div className="sm:col-span-2"><label className="label">বিবরণ</label><input name="memo" className="input" /></div>
          </div>
          <table className="admin"><thead><tr><th>একাউন্ট</th><th>ডেবিট</th><th>ক্রেডিট</th></tr></thead><tbody>
            {[0, 1, 2, 3].map((i) => (
              <tr key={i}>
                <td><select name={`account_${i}`} className="input" aria-label={`একাউন্ট ${i + 1}`} defaultValue=""><option value="">—</option>{accs.map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></td>
                <td><input name={`debit_${i}`} type="number" min={0} className="input w-28!" aria-label="ডেবিট" /></td>
                <td><input name={`credit_${i}`} type="number" min={0} className="input w-28!" aria-label="ক্রেডিট" /></td>
              </tr>
            ))}
          </tbody></table>
          <p className="text-xs text-slate-500">মোট ডেবিট ও মোট ক্রেডিট সমান হতে হবে।</p>
          <Submit className="btn btn-brand">সেভ করুন</Submit>
        </form>
      </Panel>
      <form className="card p-3 flex flex-wrap gap-2 items-end text-sm">
        <div><label className="label">শুরু</label><input type="date" name="from" defaultValue={from} className="input" /></div>
        <div><label className="label">শেষ</label><input type="date" name="to" defaultValue={to} className="input" /></div>
        <div><label className="label">উৎস</label><select name="src" defaultValue={src} className="input"><option value="">সব</option><option value="manual">Manual</option><option value="expense">Expense</option><option value="order">Order</option></select></div>
        <button className="btn btn-brand">দেখুন</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="admin">
          <thead><tr><th>তারিখ</th><th>বিবরণ</th><th>একাউন্ট</th><th className="text-right">ডেবিট</th><th className="text-right">ক্রেডিট</th><th></th></tr></thead>
          <tbody>
            {rows.map((j) => {
              const ls = parse(j.jl);
              return ls.map((l, i) => (
                <tr key={`${j.id}-${i}`} className={i === 0 ? "border-t-2" : ""}>
                  {i === 0 && <td rowSpan={ls.length} className="text-xs whitespace-nowrap align-top">{j.date}</td>}
                  {i === 0 && <td rowSpan={ls.length} className="text-xs align-top">{j.memo}{j.ref && <p className="text-slate-500">#{j.ref}</p>}<p className="text-slate-400 capitalize">{j.source}{j.by ? ` · ${j.by}` : ""}</p></td>}
                  <td className={`text-xs ${l.credit ? "pl-6" : ""}`}>{l.code} · {l.name}</td>
                  <td className="text-right text-xs">{l.debit ? tk(l.debit) : ""}</td>
                  <td className="text-right text-xs">{l.credit ? tk(l.credit) : ""}</td>
                  {i === 0 && <td rowSpan={ls.length} className="align-top"><form action={deleteJournal.bind(null, j.id)}><Submit className="text-xs text-slate-400" confirm="এন্ট্রিটি মুছবেন?">✕</Submit></form></td>}
                </tr>
              ));
            })}
          </tbody>
        </table>
        {!rows.length && <p className="p-4 text-sm text-slate-500">এই সময়ে কোনো এন্ট্রি নেই।</p>}
      </div>
    </div>
  );
}
