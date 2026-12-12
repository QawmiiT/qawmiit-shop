import { PhoneCall } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";

export const metadata = { title: "Auto Call" };

export default async function Page() {
  await requireAdmin("orders");
  const s = await loadSettings();
  const a = s.autocall;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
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
            <SSelect name="autocall.confirmStatus" label="Order Status on Confirmation (১ চাপলে)" value={a.confirmStatus} options={ORDER_STATUSES.filter((x) => x !== "trash").map((x) => [x, STATUS_LABEL[x]])} />
            <SSelect name="autocall.buttonMode" label="Button Mode" value={a.buttonMode} options={[["1and2", "Press 1 + Press 2 (কনফার্ম বা কাস্টমার সার্ভিস)"], ["1only", "Press 1 Only (শুধু কনফার্ম)"]]} />
            <SText name="autocall.storeName" label="Store Name (for Call)" value={a.storeName} placeholder={s.store.name} />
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
    </div>
  );
}
