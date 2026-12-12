import Link from "next/link";
import { Truck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";

export const metadata = { title: "Courier & Delivery" };

export default async function Page() {
  await requireAdmin("settings");
  const all = await loadSettings();
  const c = all.couriers;
  const k = all.courierCheck;
  return (
    <div>
      <PageHead title="Courier & Delivery" icon={Truck}><Link href="/admin/shipping" className="btn btn-ghost">ডেলিভারি চার্জ (জোন)</Link></PageHead>
      <SettingsForm sections={["couriers", "courierCheck"]}>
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
        <div id="courier-check" className="scroll-mt-20">
          <Panel title="কুরিয়ার রিপোর্ট / Fraud Checker (সব কুরিয়ারের ডেলিভারি হিস্টোরি)">
            <p className="text-xs text-slate-500 mb-3">
              কাস্টমারের ফোন নম্বর দিয়ে Steadfast, Pathao ও RedX এ আগে কয়টা পার্সেল ডেলিভারি/ক্যান্সেল হয়েছে তা দেখায় (সব মার্চেন্ট মিলিয়ে)।
              সহজ উপায়: BD Courier (bdcourier.com) বা SmartPOS Free Fraud Checker (fraudchecker.smartposbd.com) এ ফ্রি অ্যাকাউন্ট খুলে API Key দিন — কোনো পাসওয়ার্ড লাগবে না, এক রিকোয়েস্টেই সব কুরিয়ারের রিপোর্ট আসে।
              দুইটা দিলে প্রথমটা কাজ না করলে দ্বিতীয়টা চলবে। API Key না থাকলে নিচে কুরিয়ার মার্চেন্ট লগইন দিতে পারেন (যেকোনো একটা)।
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <SBool name="courierCheck.enabled" label="কুরিয়ার রিপোর্ট চালু" value={k.enabled} />
              <SBool name="courierCheck.autoOnOrder" label="নতুন অর্ডার আসলেই অটো চেক" value={k.autoOnOrder} />
              <SText name="courierCheck.cacheHours" label="একই নম্বর আবার চেক (ঘণ্টা পর)" value={k.cacheHours} type="number" />
              <span />
              <SText name="courierCheck.bdcourierKey" label="BD Courier API Key (bdcourier.com)" value={k.bdcourierKey} type="password" />
              <SText name="courierCheck.smartposKey" label="SmartPOS Fraud Checker API Key" value={k.smartposKey} type="password" />
              <SText name="courierCheck.steadfastEmail" label="Steadfast লগইন ইমেইল" value={k.steadfastEmail} />
              <SText name="courierCheck.steadfastPassword" label="Steadfast পাসওয়ার্ড" value={k.steadfastPassword} type="password" />
              <SText name="courierCheck.pathaoUser" label="Pathao মার্চেন্ট ইমেইল/ফোন" value={k.pathaoUser} />
              <SText name="courierCheck.pathaoPassword" label="Pathao পাসওয়ার্ড" value={k.pathaoPassword} type="password" />
              <SText name="courierCheck.redxPhone" label="RedX মার্চেন্ট ফোন" value={k.redxPhone} placeholder="01XXXXXXXXX" />
              <SText name="courierCheck.redxPassword" label="RedX পাসওয়ার্ড" value={k.redxPassword} type="password" />
            </div>
          </Panel>
        </div>
      </SettingsForm>
    </div>
  );
}
