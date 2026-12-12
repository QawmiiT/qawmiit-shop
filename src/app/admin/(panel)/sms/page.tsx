import { MessageSquare } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { q } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";
import { Submit } from "@/components/admin/submit";
import { sendCampaign } from "../../actions/misc";

export const metadata = { title: "SMS" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = (await loadSettings()).sms;
  const logs = await q<{ recipient: string; message: string; status: string; created_at: string }>("SELECT * FROM message_logs ORDER BY id DESC LIMIT 30");
  return (
    <div className="space-y-4">
      <PageHead title="SMS মার্কেটিং" icon={MessageSquare} />
      <SettingsForm sections={["sms"]} perm="marketing">
        <Panel title="SMS গেটওয়ে">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="sms.enabled" label="SMS চালু" value={s.enabled} />
            <SSelect name="sms.provider" label="প্রোভাইডার" value={s.provider} options={[["bulksmsbd", "BulkSMSBD"], ["custom", "অন্য (কাস্টম URL)"]]} />
            <SText name="sms.apiKey" label="API Key" value={s.apiKey} type="password" />
            <SText name="sms.senderId" label="Sender ID" value={s.senderId} />
            <div className="sm:col-span-2"><SText name="sms.customUrl" label="কাস্টম API URL" value={s.customUrl} placeholder="https://api.example.com/send?to={phone}&msg={message}&key=..." /></div>
          </div>
        </Panel>
        <Panel title="অটো SMS">
          <div className="space-y-3">
            <SBool name="sms.onOrderPlaced" label="অর্ডার করার পর" value={s.onOrderPlaced} />
            <SText name="sms.templates.placed" label="টেমপ্লেট" value={s.templates.placed} textarea />
            <SBool name="sms.onOrderConfirmed" label="অর্ডার কনফার্ম হলে" value={s.onOrderConfirmed} />
            <SText name="sms.templates.confirmed" label="টেমপ্লেট" value={s.templates.confirmed} textarea />
            <SBool name="sms.onOrderShipped" label="কুরিয়ারে পাঠালে" value={s.onOrderShipped} />
            <SText name="sms.templates.shipped" label="টেমপ্লেট" value={s.templates.shipped} textarea />
            <p className="text-xs text-slate-500">ভেরিয়েবল: {"{name} {order} {total} {tracking} {store}"}</p>
          </div>
        </Panel>
      </SettingsForm>
      <Panel title="বাল্ক SMS ক্যাম্পেইন">
        <form action={sendCampaign} className="grid gap-3">
          <select name="audience" className="input" aria-label="অডিয়েন্স"><option value="">শুধু নিচের নম্বরগুলো</option><option value="all">সব কাস্টমার</option><option value="delivered">যারা আগে কিনেছেন</option><option value="incomplete">ইনকমপ্লিট অর্ডারের কাস্টমার</option></select>
          <textarea name="phones" className="input" rows={2} placeholder="অতিরিক্ত নম্বর (কমা বা লাইন দিয়ে)" aria-label="নম্বর" />
          <textarea name="message" className="input" rows={3} required placeholder="মেসেজ" aria-label="মেসেজ" />
          <Submit className="btn btn-brand w-fit" confirm="SMS পাঠাবেন? এতে SMS ব্যালেন্স খরচ হবে।">পাঠান</Submit>
        </form>
      </Panel>
      <Panel title="সাম্প্রতিক SMS লগ">
        <table className="admin"><tbody>{logs.map((l, i) => <tr key={i}><td className="text-xs whitespace-nowrap">{fmtDate(l.created_at)}</td><td>{l.recipient}</td><td className="text-xs">{l.message}</td><td>{l.status === "sent" ? "✅" : "❌"}</td></tr>)}</tbody></table>
      </Panel>
    </div>
  );
}
