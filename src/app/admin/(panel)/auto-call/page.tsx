import Link from "next/link";
import { PhoneCall } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { statusSet, fmtDate } from "@/lib/format";
import { q } from "@/lib/db";
import { Stat } from "@/components/admin/ui";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";

export const metadata = { title: "Auto Call" };

export default async function Page() {
  await requireAdmin("orders");
  const s = await loadSettings();
  const a = s.autocall;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  const [logs, sum] = await Promise.all([
    q<{ id: number; order_id: string; order_no: string; phone: string; status: string; sms_sent: boolean; created_at: string }>("SELECT * FROM call_logs ORDER BY id DESC LIMIT 100"),
    q<{ total: number; confirmed: number; service: number; no_answer: number; failed: number }>(
      `SELECT count(*) total, COUNT(CASE WHEN status='confirmed' THEN 1 END) confirmed, COUNT(CASE WHEN status='service' THEN 1 END) service,
        COUNT(CASE WHEN status='no_answer' THEN 1 END) no_answer, COUNT(CASE WHEN status='failed' THEN 1 END) failed
       FROM call_logs WHERE created_at > now() - INTERVAL 30 DAY`,
    ),
  ]);
  const c = sum[0];
  const LBL: Record<string, string> = { placed: "কল করা হয়েছে", failed: "ব্যর্থ", confirmed: "✅ কনফার্ম (১)", service: "📞 সার্ভিস (২)", no_answer: "ধরেনি" };
  return (
    <div>
      <PageHead title="Auto Order Calling" icon={PhoneCall} />
      <p className="text-sm text-slate-500 -mt-3 mb-4">অর্ডারের পর কাস্টমারকে অটো IVR কল: ১ চাপলে অর্ডার কনফার্ম, ২ চাপলে আপনার কাস্টমার সার্ভিস নম্বরে কানেক্ট।</p>
      <SettingsForm sections={["autocall"]} perm="orders">
        <Panel title="Service Controls">
          <div className="grid sm:grid-cols-3 gap-3">
            <SBool name="autocall.enabled" label="Call Service (চালু/বন্ধ)" value={a.enabled} />
            <SBool name="autocall.onOrder" label="Auto Order Call: অর্ডারের পরই কল" value={a.onOrder} />
            <SBool name="autocall.fakeOrderCheck" label="Fake Order Call: COD অর্ডার কনফার্মের আগে Hold থাকবে" value={a.fakeOrderCheck} />
          </div>
        </Panel>
        <Panel title="Call Configuration">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="autocall.serviceNumber" label="Customer Service Number *" value={a.serviceNumber} placeholder="01XXXXXXXXX" hint="কাস্টমার ২ চাপলে এই নম্বরে কল যাবে" />
            <SSelect name="autocall.confirmStatus" label="Order Status on Confirmation (১ চাপলে)" value={a.confirmStatus} options={statusSet(s.backend.customStatus).list.filter((x) => x !== "trash").map((x) => [x, statusSet(s.backend.customStatus).label[x]])} />
            <SSelect name="autocall.buttonMode" label="Button Mode" value={a.buttonMode} options={[["1and2", "Press 1 + Press 2 (কনফার্ম বা কাস্টমার সার্ভিস)"], ["1only", "Press 1 Only (শুধু কনফার্ম)"]]} />
            <SText name="autocall.storeName" label="Store Name (for Call)" value={a.storeName} placeholder={s.store.name} />
          </div>
        </Panel>
        <Panel title="Custom Voice Message">
          <div className="grid gap-3">
            <SText name="autocall.welcomeText" label="কলের শুরুতে যা বলবে" value={a.welcomeText} hint="{name} {order} {total} {store} ব্যবহার করুন। প্রোভাইডারের URL এ {message} দিলে এই লেখা যাবে।" />
            <SText name="autocall.serviceText" label="২ চাপলে যা বলবে" value={a.serviceText} hint="URL এ {serviceMessage} দিয়ে পাঠান" />
          </div>
        </Panel>
        <Panel title="SMS on Confirmation">
          <div className="grid sm:grid-cols-3 gap-3">
            <SBool name="autocall.smsOnConfirm" label="১ চাপলে কাস্টমারকে SMS পাঠান" value={a.smsOnConfirm} />
            <div className="sm:col-span-2"><SText name="autocall.smsText" label="SMS লেখা" value={a.smsText} hint="{name} {order} {total} {store}। SMS সেটিংস চালু থাকতে হবে।" /></div>
          </div>
        </Panel>
        <Panel title="Voice / IVR Provider">
          <p className="text-xs text-slate-500 mb-3">
            কল করতে একটি বাংলাদেশি IVR/ভয়েস প্রোভাইডার লাগে (যেমন যেকোনো BTRC অনুমোদিত IVR API)। প্রোভাইডারের কল API লিংক নিচে দিন।
            ব্যবহারযোগ্য প্লেসহোল্ডার: <code>{"{phone}"}</code> <code>{"{order}"}</code> <code>{"{total}"}</code> <code>{"{store}"}</code> <code>{"{service}"}</code> <code>{"{mode}"}</code> <code>{"{callback}"}</code>
          </p>
          <div className="grid gap-3">
            <SText name="autocall.callUrl" label="Call API URL" value={a.callUrl} placeholder="https://provider.example/api/call?to={phone}&ref={order}&callback={callback}" />
            <SText name="autocall.secret" label="Callback Secret Key" value={a.secret} type="password" hint="যেকোনো লম্বা গোপন শব্দ। প্রোভাইডার কী-প্রেস জানাবে এই কী সহ।" />
          </div>
          <p className="text-xs text-slate-500 mt-3">
            কাস্টমার কোন বাটন চাপল তা প্রোভাইডার জানাবে এই লিংকে: <code className="bg-slate-100 px-1 rounded break-all">{site}/api/ivr?order=ORDER_NO&amp;key=SECRET&amp;digit=1</code> (১ = কনফার্ম, ২ = কাস্টমার সার্ভিস, না ধরলে digit=0)।
          </p>
        </Panel>
      </SettingsForm>
      <h2 className="font-semibold mt-6 mb-2">Call History (গত ৩০ দিন)</h2>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-3">
        <Stat label="মোট কল" value={c.total} />
        <Stat label="কনফার্ম" value={c.confirmed} />
        <Stat label="সার্ভিসে কথা" value={c.service} />
        <Stat label="ধরেনি" value={c.no_answer} />
        <Stat label="ব্যর্থ" value={c.failed} />
      </div>
      <div className="card overflow-x-auto">
        {logs.length === 0 ? <p className="p-4 text-sm text-slate-500">এখনো কোনো কল হয়নি।</p> : (
          <table className="admin">
            <thead><tr><th>সময়</th><th>অর্ডার</th><th>মোবাইল</th><th>ফলাফল</th><th>SMS</th></tr></thead>
            <tbody>{logs.map((l) => (
              <tr key={l.id}><td>{fmtDate(l.created_at)}</td><td><Link href={`/admin/orders/${l.order_id}`} className="text-brand">#{l.order_no}</Link></td><td>{l.phone}</td><td>{LBL[l.status] ?? l.status}</td><td>{l.sms_sent ? "✓" : ""}</td></tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}
