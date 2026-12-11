import { ShieldAlert } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listBlocked, fraudReport } from "@/lib/fraud";
import { loadSettings } from "@/lib/settings";
import { normalizePhone, fmtDate } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { FraudBadge } from "@/components/admin/fraud-badge";
import { Submit } from "@/components/admin/submit";
import { addBlock, removeBlock } from "../../actions/misc";

export const metadata = { title: "ফ্রড চেকার" };

export default async function Page({ searchParams }: PageProps<"/admin/fraud">) {
  await requireAdmin("fraud");
  const phone = normalizePhone(String((await searchParams).phone || ""));
  const s = await loadSettings();
  const [blocked, report] = await Promise.all([listBlocked(), phone ? fraudReport(phone, s.fraud.minSuccessRate) : null]);
  return (
    <div className="space-y-4">
      <PageHead title="ফ্রড চেকার ও ব্লকার" icon={ShieldAlert} />
      <div className="grid lg:grid-cols-2 gap-4">
        <Panel title="ফোন নম্বর চেক করুন">
          <form className="flex gap-2"><input name="phone" defaultValue={phone ?? ""} className="input" placeholder="01XXXXXXXXX" aria-label="ফোন" /><button className="btn btn-brand">চেক</button></form>
          {report && (
            <div className="mt-4 text-sm space-y-2">
              <p className="flex items-center gap-2"><b>{phone}</b> <FraudBadge f={report} /></p>
              <p>মোট অর্ডার {report.total} · ডেলিভারড {report.delivered} · ক্যান্সেল {report.cancelled} · রিটার্ন {report.returned}</p>
              {report.reasons.length > 0 && <p className="text-rose-600">{report.reasons.join(" · ")}</p>}
              <p className="text-xs text-slate-500">এই হিসাব আপনার নিজের স্টোরের ডেলিভারি হিস্টোরি থেকে। কুরিয়ারের সব মার্চেন্টের ডাটা দেখতে Steadfast/Pathao প্যানেলের fraud check ব্যবহার করুন।</p>
            </div>
          )}
        </Panel>
        <Panel title="ব্লক করুন">
          <form action={addBlock} className="grid sm:grid-cols-4 gap-2">
            <select name="type" className="input" aria-label="টাইপ"><option value="phone">ফোন</option><option value="ip">IP</option></select>
            <input name="value" required className="input sm:col-span-2" placeholder="নম্বর / IP" aria-label="মান" />
            <Submit className="btn btn-danger">ব্লক</Submit>
            <input name="reason" className="input sm:col-span-4" placeholder="কারণ (ঐচ্ছিক)" aria-label="কারণ" />
          </form>
          <p className="text-xs text-slate-500 mt-2">ফ্রড রুল (দিনে সর্বোচ্চ অর্ডার, ঝুঁকিপূর্ণ কাস্টমার অটো ব্লক) সেট করুন: সেটিংস পেজে।</p>
        </Panel>
      </div>
      <Panel title={`ব্লকলিস্ট (${blocked.length})`}>
        <table className="admin"><tbody>{blocked.map((b) => (
          <tr key={b.id}><td>{b.type}</td><td className="font-semibold">{b.value}</td><td className="text-xs">{b.reason}</td><td className="text-xs">{fmtDate(b.created_at)}</td>
            <td><form action={removeBlock}><input type="hidden" name="id" value={b.id} /><Submit className="btn btn-ghost py-1 text-xs">আনব্লক</Submit></form></td></tr>
        ))}</tbody></table>
      </Panel>
    </div>
  );
}
