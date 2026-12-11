import { Settings as SettingsIcon } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "সেটিংস" };

export default async function Page() {
  await requireAdmin("settings");
  const { checkout: c, fraud: f, discounts: d } = await loadSettings();
  return (
    <div>
      <PageHead title="সেটিংস" icon={SettingsIcon} />
      <SettingsForm sections={["checkout", "fraud", "discounts"]}>
        <Panel title="চেকআউট">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="checkout.captureIncomplete" label="ইনকমপ্লিট অর্ডার ক্যাপচার" value={c.captureIncomplete} />
            <SBool name="checkout.showNote" label="অর্ডার নোট ফিল্ড দেখান" value={c.showNote} />
            <SBool name="checkout.requireEmail" label="ইমেইল ফিল্ড দেখান" value={c.requireEmail} />
            <span />
            <SText name="checkout.minOrder" label="সর্বনিম্ন অর্ডার (৳)" value={c.minOrder} type="number" />
            <SText name="checkout.freeShippingOver" label="এত টাকার বেশি হলে ফ্রি ডেলিভারি (০ = বন্ধ)" value={c.freeShippingOver} type="number" />
            <SText name="checkout.duplicateWindowHours" label="ডুপ্লিকেট অর্ডার চেক (ঘণ্টা)" value={c.duplicateWindowHours} type="number" />
            <div className="sm:col-span-2"><SText name="checkout.orderSuccessMessage" label="অর্ডার সফল মেসেজ" value={c.orderSuccessMessage} textarea /></div>
          </div>
        </Panel>
        <Panel title="ফ্রড প্রোটেকশন">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="fraud.enabled" label="ফ্রড চেক চালু" value={f.enabled} />
            <SBool name="fraud.blockOnHighRisk" label="ঝুঁকিপূর্ণ কাস্টমারের অনলাইন অর্ডার অটো ব্লক" value={f.blockOnHighRisk} />
            <SText name="fraud.minSuccessRate" label="সর্বনিম্ন সফল ডেলিভারি রেট (%)" value={f.minSuccessRate} type="number" />
            <SText name="fraud.maxOrdersPerPhonePerDay" label="একই ফোন থেকে দিনে সর্বোচ্চ অর্ডার" value={f.maxOrdersPerPhonePerDay} type="number" />
            <SText name="fraud.maxOrdersPerIpPerDay" label="একই IP থেকে দিনে সর্বোচ্চ অর্ডার" value={f.maxOrdersPerIpPerDay} type="number" />
          </div>
        </Panel>
        <Panel title="Fraud Guard: পণ্য প্রতি সর্বোচ্চ পরিমাণ">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="fraud.qtyLimitEnabled" label="কোয়ান্টিটি লিমিট চালু" value={f.qtyLimitEnabled} />
            <SText name="fraud.maxQtyPerProduct" label="একটি পণ্য সর্বোচ্চ কয়টি" value={f.maxQtyPerProduct} type="number" />
            <SBool name="fraud.qtyLimitNewUsers" label="নতুন কাস্টমারের জন্য প্রযোজ্য" value={f.qtyLimitNewUsers} />
            <SBool name="fraud.qtyLimitOldUsers" label="পুরনো কাস্টমারের জন্য প্রযোজ্য" value={f.qtyLimitOldUsers} />
          </div>
        </Panel>
        <Panel title="কন্ডিশনাল ডিসকাউন্ট (কার্টের দাম অনুযায়ী অটো ছাড়)">
          <div className="grid gap-3">
            <SBool name="discounts.enabled" label="চালু" value={d.enabled} />
            <SText name="discounts.tiers" label="প্রতি লাইনে: সর্বনিম্ন টাকা | ছাড় | fixed অথবা percent" value={d.tiers} textarea hint="যেমন: 2000 | 100 | fixed মানে ২০০০ টাকার বেশি অর্ডারে ১০০ টাকা ছাড়। সবচেয়ে বেশি যেটা মিলবে সেটাই প্রযোজ্য।" />
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
