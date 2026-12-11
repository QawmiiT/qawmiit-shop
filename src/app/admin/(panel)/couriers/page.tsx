import { PackageCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";

export const metadata = { title: "কুরিয়ার" };

export default async function Page() {
  await requireAdmin("settings");
  const c = (await loadSettings()).couriers;
  return (
    <div>
      <PageHead title="কুরিয়ার ইন্টিগ্রেশন" icon={PackageCheck} />
      <SettingsForm sections={["couriers"]}>
        <Panel><SSelect name="couriers.default" label="ডিফল্ট কুরিয়ার" value={c.default} options={[["", "—"], ["steadfast", "Steadfast"], ["pathao", "Pathao"], ["redx", "RedX"]]} /></Panel>
        <Panel title="Steadfast">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="couriers.steadfast.enabled" label="চালু" value={c.steadfast.enabled} /><span />
            <SText name="couriers.steadfast.apiKey" label="API Key" value={c.steadfast.apiKey} />
            <SText name="couriers.steadfast.secretKey" label="Secret Key" value={c.steadfast.secretKey} type="password" />
          </div>
          <p className="text-xs text-slate-500 mt-2">Steadfast প্যানেল → API সেকশন থেকে কী নিন। অর্ডার বুকিং, স্ট্যাটাস সিঙ্ক সাপোর্টেড।</p>
        </Panel>
        <Panel title="Pathao">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="couriers.pathao.enabled" label="চালু" value={c.pathao.enabled} />
            <SSelect name="couriers.pathao.mode" label="মোড" value={c.pathao.mode} options={[["sandbox", "Sandbox (টেস্ট)"], ["live", "Live"]]} />
            <SText name="couriers.pathao.clientId" label="Client ID" value={c.pathao.clientId} />
            <SText name="couriers.pathao.clientSecret" label="Client Secret" value={c.pathao.clientSecret} type="password" />
            <SText name="couriers.pathao.username" label="মার্চেন্ট ইমেইল" value={c.pathao.username} />
            <SText name="couriers.pathao.password" label="মার্চেন্ট পাসওয়ার্ড" value={c.pathao.password} type="password" />
            <SText name="couriers.pathao.storeId" label="Store ID" value={c.pathao.storeId} />
          </div>
        </Panel>
        <Panel title="RedX">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="couriers.redx.enabled" label="চালু" value={c.redx.enabled} />
            <SSelect name="couriers.redx.mode" label="মোড" value={c.redx.mode} options={[["sandbox", "Sandbox (টেস্ট)"], ["live", "Live"]]} />
            <SText name="couriers.redx.token" label="API Access Token" value={c.redx.token} type="password" />
            <SText name="couriers.redx.pickupStoreId" label="Pickup Store ID" value={c.redx.pickupStoreId} />
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
