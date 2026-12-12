import { Ban } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listBlocked } from "@/lib/fraud";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { addBlock, removeBlock } from "../../actions/misc";

export const metadata = { title: "Block List" };

export default async function Page() {
  await requireAdmin("fraud");
  const blocked = await listBlocked();
  return (
    <div className="space-y-4">
      <PageHead title="Block List" icon={Ban} />
      <Panel title="ফোন বা IP ব্লক করুন">
        <form action={addBlock} className="grid sm:grid-cols-4 gap-2">
          <select name="type" className="input" aria-label="টাইপ"><option value="phone">ফোন</option><option value="ip">IP</option></select>
          <input name="value" required className="input sm:col-span-2" placeholder="নম্বর / IP" aria-label="মান" />
          <Submit className="btn btn-danger">ব্লক</Submit>
          <input name="reason" className="input sm:col-span-4" placeholder="কারণ (ঐচ্ছিক)" aria-label="কারণ" />
        </form>
        <p className="text-xs text-slate-500 mt-2">ব্লক করা নম্বর/IP থেকে ওয়েবসাইটে অর্ডার নেওয়া হবে না।</p>
      </Panel>
      <Panel title={`ব্লকলিস্ট (${blocked.length})`}>
        <table className="admin"><tbody>{blocked.map((b) => (
          <tr key={b.id}><td>{b.type}</td><td className="font-semibold">{b.value}</td><td className="text-xs">{b.reason}</td><td className="text-xs">{fmtDate(b.created_at)}</td>
            <td><form action={removeBlock}><input type="hidden" name="id" value={b.id} /><Submit className="btn btn-ghost py-1 text-xs">আনব্লক</Submit></form></td></tr>
        ))}</tbody></table>
      </Panel>
    </div>
  );
}
