import { ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Fraud Guard" };

export default async function Page() {
  await requireAdmin("settings");
  const { checkout: c, fraud: f } = await loadSettings();
  return (
    <div>
      <PageHead title="Fraud Guard & Checkout" icon={ShieldCheck} />
      <SettingsForm sections={["checkout", "fraud"]}>
        <Panel title="চেকআউট">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="checkout.captureIncomplete" label="ইনকমপ্লিট অর্ডার ক্যাপচার" value={c.captureIncomplete} />
            <SBool name="checkout.showNote" label="অর্ডার নোট ফিল্ড দেখান" value={c.showNote} />
            <SBool name="checkout.requireEmail" label="ইমেইল ফিল্ড দেখান" value={c.requireEmail} />
            <span />
            <SText name="checkout.minOrder" label="সর্বনিম্ন অর্ডার (৳)" value={c.minOrder} type="number" />
            <SText name="checkout.freeShippingOver" label="এত টাকার বেশি হলে ফ্রি ডেলিভারি (০ = বন্ধ)" value={c.freeShippingOver} type="number" />
            <SText name="checkout.advanceForOutsideDhaka" label="ঢাকার বাইরে অগ্রিম ডেলিভারি চার্জ ৳ (০ = বন্ধ)" value={c.advanceForOutsideDhaka} type="number" hint="প্রোডাক্ট অনুযায়ী অগ্রিম সেট করুন প্রোডাক্ট এডিট পেজে।" />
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
      </SettingsForm>
    </div>
  );
}
