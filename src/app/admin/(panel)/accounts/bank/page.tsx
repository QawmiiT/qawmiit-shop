import Link from "next/link";
import { Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel, Stat } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { AccNav } from "@/components/admin/acc-nav";
import { balances, natural } from "@/lib/accounting";
import { saveTransfer } from "../../../actions/accounting";

export const metadata = { title: "Bank / Cash" };

export default async function Page({ searchParams }: PageProps<"/admin/accounts/bank">) {
  await requireAdmin("accounts");
  const sp = await searchParams;
  const sel = Number(sp.a) || 0;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const banks = (await balances()).filter((a) => a.is_bank);
  const cur = banks.find((b) => b.id === sel) ?? banks[0];
  const ledger = cur
    ? await q<{ id: number; date: string; memo: string | null; ref: string | null; source: string; debit: number; credit: number }>(
        `SELECT j.id, DATE_FORMAT(j.date,'%d %b %Y') date, j.memo, j.ref, j.source, l.debit, l.credit FROM acc_lines l JOIN acc_journals j ON j.id = l.journal_id
         WHERE l.account_id = $1 ORDER BY j.date, j.id`,
        [cur.id],
      )
    : [];
  let run = cur?.opening ?? 0;
  const lines = ledger.map((l) => ({ ...l, bal: (run += Number(l.debit) - Number(l.credit)) })).reverse().slice(0, 200);
  return (
    <div className="space-y-4">
      <PageHead title="Bank / Cash" icon={Wallet} />
      <AccNav active="bank" />
      {sp.err && <p className="card p-3 bg-rose-50 text-rose-700 text-sm" role="alert">⚠ {String(sp.err)}</p>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {banks.map((b) => (
          <Link key={b.id} href={`?a=${b.id}`} className={cur?.id === b.id ? "ring-2 ring-brand rounded-[var(--radius)]" : ""}>
            <Stat label={b.name} value={tk(natural(b))} />
          </Link>
        ))}
      </div>
      {banks.length > 1 && (
        <Panel title="ট্রান্সফার (যেমন bKash থেকে Bank)">
          <form action={saveTransfer} className="grid sm:grid-cols-5 gap-2 items-end text-sm">
            <div><label className="label">থেকে</label><select name="from" className="input">{banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><label className="label">যেখানে</label><select name="to" className="input" defaultValue={banks[1]?.id}>{banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><label className="label">টাকা</label><input name="amount" type="number" min={1} className="input" required /></div>
            <div><label className="label">তারিখ</label><input name="date" type="date" defaultValue={today} className="input" /></div>
            <Submit className="btn btn-brand py-2">ট্রান্সফার</Submit>
          </form>
        </Panel>
      )}
      {cur && (
        <Panel title={`${cur.name} · লেজার`}>
          <div className="overflow-x-auto">
            <table className="admin">
              <thead><tr><th>তারিখ</th><th>বিবরণ</th><th className="text-right">জমা</th><th className="text-right">খরচ</th><th className="text-right">ব্যালেন্স</th></tr></thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={i}><td className="text-xs whitespace-nowrap">{l.date}</td><td className="text-xs">{l.memo}{l.ref && ` #${l.ref}`} <span className="text-slate-400 capitalize">({l.source})</span></td>
                    <td className="text-right text-emerald-700">{Number(l.debit) ? tk(l.debit) : ""}</td><td className="text-right text-rose-600">{Number(l.credit) ? tk(l.credit) : ""}</td><td className="text-right font-semibold">{tk(l.bal)}</td></tr>
                ))}
                <tr className="bg-slate-50 text-xs"><td colSpan={4}>ওপেনিং ব্যালেন্স</td><td className="text-right">{tk(cur.opening)}</td></tr>
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      {!banks.length && <p className="text-sm text-slate-500">কোনো ব্যাংক/ক্যাশ একাউন্ট নেই। Account List থেকে &quot;ব্যাংক/ক্যাশ&quot; টিক দিয়ে যোগ করুন।</p>}
    </div>
  );
}
