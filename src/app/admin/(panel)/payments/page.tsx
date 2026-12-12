import { Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";

export const metadata = { title: "পেমেন্ট" };

export default async function Page() {
  await requireAdmin("settings");
  const p = (await loadSettings()).payments;
  return (
    <div>
      <PageHead title="পেমেন্ট গেটওয়ে" icon={Wallet} />
      <SettingsForm sections={["payments"]}>
        <Panel title="ক্যাশ অন ডেলিভারি"><SBool name="payments.cod" label="COD চালু" value={p.cod} /></Panel>
        <Panel title="bKash (Tokenized Checkout - অটো পেমেন্ট)">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="payments.bkash.enabled" label="চালু" value={p.bkash.enabled} />
            <SSelect name="payments.bkash.mode" label="মোড" value={p.bkash.mode} options={[["sandbox", "Sandbox"], ["live", "Live"]]} />
            <SText name="payments.bkash.appKey" label="App Key" value={p.bkash.appKey} />
            <SText name="payments.bkash.appSecret" label="App Secret" value={p.bkash.appSecret} type="password" />
            <SText name="payments.bkash.username" label="Username" value={p.bkash.username} />
            <SText name="payments.bkash.password" label="Password" value={p.bkash.password} type="password" />
          </div>
          <p className="text-xs text-slate-500 mt-2">bKash মার্চেন্ট একাউন্ট থেকে PGW ক্রেডেনশিয়াল নিন।</p>
        </Panel>
        <Panel title="SSLCommerz (কার্ড, Nagad, Rocket, ব্যাংক)">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="payments.sslcommerz.enabled" label="চালু" value={p.sslcommerz.enabled} />
            <SSelect name="payments.sslcommerz.mode" label="মোড" value={p.sslcommerz.mode} options={[["sandbox", "Sandbox"], ["live", "Live"]]} />
            <SText name="payments.sslcommerz.storeId" label="Store ID" value={p.sslcommerz.storeId} />
            <SText name="payments.sslcommerz.storePass" label="Store Password" value={p.sslcommerz.storePass} type="password" />
          </div>
        </Panel>
        <Panel title="ম্যানুয়াল পেমেন্ট (Send Money + TrxID)">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="payments.manual.enabled" label="চালু" value={p.manual.enabled} /><span />
            <SText name="payments.manual.bkashNumber" label="bKash পার্সোনাল/এজেন্ট নম্বর" value={p.manual.bkashNumber} />
            <SText name="payments.manual.nagadNumber" label="Nagad নম্বর" value={p.manual.nagadNumber} />
            <div className="sm:col-span-2"><SText name="payments.manual.instructions" label="নির্দেশনা" value={p.manual.instructions} /></div>
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
