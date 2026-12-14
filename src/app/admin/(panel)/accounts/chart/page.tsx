import { BookOpen } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { AccNav } from "@/components/admin/acc-nav";
import { ACC_TYPES, balances, natural } from "@/lib/accounting";
import { saveAccount } from "../../../actions/accounting";

export const metadata = { title: "Chart of Accounts" };

export default async function Page() {
  await requireAdmin("accounts");
  const rows = await balances();
  return (
    <div className="space-y-4">
      <PageHead title="Account List (Chart of Accounts)" icon={BookOpen} />
      <AccNav active="chart" />
      <Panel title="নতুন একাউন্ট">
        <AccForm />
      </Panel>
      {ACC_TYPES.map(([t, label]) => {
        const list = rows.filter((a) => a.type === t);
        if (!list.length) return null;
        return (
          <Panel key={t} title={`${label} · ${tk(list.reduce((x, a) => x + natural(a), 0))}`}>
            <div className="space-y-2">
              {list.map((a) => (
                <details key={a.id} className="border rounded-lg">
                  <summary className="flex justify-between gap-2 px-3 py-2 cursor-pointer text-sm">
                    <span><b className="text-slate-500 mr-2">{a.code}</b>{a.name}{a.is_bank && " 🏦"}{!a.active && " (বন্ধ)"}</span>
                    <b>{tk(natural(a))}</b>
                  </summary>
                  <div className="p-3 border-t"><AccForm a={a} /></div>
                </details>
              ))}
            </div>
          </Panel>
        );
      })}
    </div>
  );
}

function AccForm({ a }: { a?: { id: number; code: string; name: string; type: string; is_bank: boolean; opening: number; active: boolean } }) {
  return (
    <form action={saveAccount} className="grid sm:grid-cols-6 gap-2 items-end text-sm">
      {a && <input type="hidden" name="id" value={a.id} />}
      <div><label className="label">কোড</label><input name="code" defaultValue={a?.code} className="input" required placeholder="6600" /></div>
      <div className="sm:col-span-2"><label className="label">নাম</label><input name="name" defaultValue={a?.name} className="input" required /></div>
      <div><label className="label">টাইপ</label><select name="type" defaultValue={a?.type ?? "expense"} className="input">{ACC_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <div><label className="label">ওপেনিং ব্যালেন্স</label><input name="opening" type="number" defaultValue={a?.opening ?? 0} className="input" /></div>
      <div className="space-y-1">
        <label className="flex items-center gap-1"><input type="checkbox" name="is_bank" defaultChecked={a?.is_bank} /> ব্যাংক/ক্যাশ</label>
        <input type="hidden" name="active:present" value="1" />
        <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={a?.active ?? true} /> চালু</label>
      </div>
      <Submit className="btn btn-brand py-2 sm:col-span-6 sm:w-40">{a ? "আপডেট" : "যোগ করুন"}</Submit>
    </form>
  );
}
