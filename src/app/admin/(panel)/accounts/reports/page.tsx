import { FileBarChart } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { AccNav } from "@/components/admin/acc-nav";
import { PrintButton } from "@/components/admin/print-button";
import { balances, natural } from "@/lib/accounting";

export const metadata = { title: "Accounting Reports" };

export default async function Page({ searchParams }: PageProps<"/admin/accounts/reports">) {
  await requireAdmin("accounts");
  const sp = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const from = String(sp.from || today.slice(0, 8) + "01");
  const to = String(sp.to || today);
  const [period, all] = await Promise.all([balances(to, from), balances(to)]);
  const inc = period.filter((a) => a.type === "income" && natural(a, false) !== 0);
  const exp = period.filter((a) => a.type === "expense" && natural(a, false) !== 0);
  const ti = inc.reduce((x, a) => x + natural(a, false), 0);
  const te = exp.reduce((x, a) => x + natural(a, false), 0);
  const trial = all.filter((a) => Number(a.dr) || Number(a.cr) || a.opening);
  const side = (a: (typeof all)[number]) => {
    const n = natural(a);
    const debitSide = ["asset", "expense"].includes(a.type) ? n >= 0 : n < 0;
    return debitSide ? [Math.abs(n), 0] : [0, Math.abs(n)];
  };
  const tdr = trial.reduce((x, a) => x + side(a)[0], 0);
  const tcr = trial.reduce((x, a) => x + side(a)[1], 0);
  return (
    <div className="space-y-4">
      <PageHead title="Reports (লাভ-ক্ষতি)" icon={FileBarChart}><PrintButton /></PageHead>
      <AccNav active="reports" />
      <form className="card p-3 flex flex-wrap gap-2 items-end text-sm print:hidden">
        <div><label className="label">শুরু</label><input type="date" name="from" defaultValue={from} className="input" /></div>
        <div><label className="label">শেষ</label><input type="date" name="to" defaultValue={to} className="input" /></div>
        <button className="btn btn-brand">দেখুন</button>
      </form>
      <div className="grid lg:grid-cols-2 gap-4">
        <Panel title={`Profit & Loss · ${from} থেকে ${to}`}>
          <table className="admin text-sm"><tbody>
            <tr className="bg-slate-50 font-semibold"><td colSpan={2}>আয় (Income)</td></tr>
            {inc.map((a) => <tr key={a.id}><td>{a.name}</td><td className="text-right">{tk(natural(a, false))}</td></tr>)}
            <tr className="font-semibold"><td>মোট আয়</td><td className="text-right">{tk(ti)}</td></tr>
            <tr className="bg-slate-50 font-semibold"><td colSpan={2}>খরচ (Expense)</td></tr>
            {exp.map((a) => <tr key={a.id}><td>{a.name}</td><td className="text-right">{tk(natural(a, false))}</td></tr>)}
            <tr className="font-semibold"><td>মোট খরচ</td><td className="text-right">{tk(te)}</td></tr>
            <tr className={`text-base font-bold ${ti - te < 0 ? "text-rose-600" : "text-emerald-700"}`}><td>নেট {ti - te < 0 ? "ক্ষতি" : "লাভ"}</td><td className="text-right">{tk(ti - te)}</td></tr>
          </tbody></table>
        </Panel>
        <Panel title={`Trial Balance · ${to} পর্যন্ত`}>
          <table className="admin text-sm">
            <thead><tr><th>একাউন্ট</th><th className="text-right">ডেবিট</th><th className="text-right">ক্রেডিট</th></tr></thead>
            <tbody>
              {trial.map((a) => { const [d, c] = side(a); return <tr key={a.id}><td><span className="text-slate-500 mr-1">{a.code}</span>{a.name}</td><td className="text-right">{d ? tk(d) : ""}</td><td className="text-right">{c ? tk(c) : ""}</td></tr>; })}
              <tr className="font-bold bg-slate-50"><td>মোট</td><td className="text-right">{tk(tdr)}</td><td className="text-right">{tk(tcr)}</td></tr>
            </tbody>
          </table>
          {tdr !== tcr && <p className="text-xs text-amber-700 mt-2">ওপেনিং ব্যালেন্সের জন্য পার্থক্য: {tk(Math.abs(tdr - tcr))}। Owner&apos;s Capital এ ওপেনিং দিয়ে মিলিয়ে নিন।</p>}
        </Panel>
      </div>
    </div>
  );
}
