import { ShieldAlert } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { fraudReport } from "@/lib/fraud";
import { courierReport } from "@/lib/integrations/courier-report";
import { CourierReportBox } from "@/components/admin/courier-report";
import { loadSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { FraudBadge } from "@/components/admin/fraud-badge";
import { Submit } from "@/components/admin/submit";
import { addBlock } from "../../actions/misc";

export const metadata = { title: "Fraud Checker" };

export default async function Page({ searchParams }: PageProps<"/admin/fraud">) {
  await requireAdmin("fraud");
  const phone = normalizePhone(String((await searchParams).phone || ""));
  const s = await loadSettings();
  const [report, courier] = await Promise.all([
    phone ? fraudReport(phone, s.fraud.minSuccessRate) : null,
    phone ? courierReport(s, phone).catch(() => null) : null,
  ]);
  return (
    <div className="space-y-4">
      <PageHead title="Fraud Checker" icon={ShieldAlert}><Link href="/admin/blocklist" className="btn btn-ghost">Block List</Link></PageHead>
      <Panel title="ফোন নম্বর চেক করুন">
        <form className="flex gap-2 max-w-md"><input name="phone" defaultValue={phone ?? ""} className="input" placeholder="01XXXXXXXXX" aria-label="ফোন" /><button className="btn btn-brand">চেক</button></form>
      </Panel>
      {phone && (
        <div className="grid lg:grid-cols-2 gap-4">
          <Panel title="কুরিয়ার রিপোর্ট (সব মার্চেন্ট)">
            {courier ? <CourierReportBox r={courier} /> : (
              <p className="text-sm text-slate-500">কুরিয়ার রিপোর্ট পেতে <Link href="/admin/couriers#courier-check" className="text-brand underline">Courier & Delivery</Link> পেজে BD Courier বা SmartPOS এর API Key দিন (ফ্রি)।</p>
            )}
          </Panel>
          {report && (
            <Panel title="আপনার স্টোরের হিস্টোরি">
              <div className="text-sm space-y-2">
                <p className="flex items-center gap-2"><b>{phone}</b> <FraudBadge f={report} /></p>
                <p>মোট অর্ডার {report.total} · ডেলিভারড {report.delivered} · ক্যান্সেল {report.cancelled} · রিটার্ন {report.returned}</p>
                {report.reasons.length > 0 && <p className="text-rose-600">{report.reasons.join(" · ")}</p>}
                {!report.blocked && (
                  <form action={addBlock}><input type="hidden" name="type" value="phone" /><input type="hidden" name="value" value={phone} /><Submit className="btn btn-danger py-1.5 text-sm" confirm="এই নম্বর ব্লক করবেন?">এই নম্বর ব্লক করুন</Submit></form>
                )}
              </div>
            </Panel>
          )}
        </div>
      )}
    </div>
  );
}
