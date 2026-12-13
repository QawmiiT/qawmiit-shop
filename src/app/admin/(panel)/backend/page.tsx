import { SlidersHorizontal } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { statusSet, CUSTOM_STATUSES } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";

export const metadata = { title: "Backend Customize" };

export default async function Page() {
  await requireAdmin("settings");
  const s = await loadSettings();
  const b = s.backend;
  const { list: ORDER_STATUSES, label: STATUS_LABEL } = statusSet(b.customStatus);
  return (
    <div>
      <PageHead title="Backend Customize" icon={SlidersHorizontal} />
      <SettingsForm sections={["backend", "checkout"]}>
        <Panel title="Order Settings">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="backend.requireDistrict" label="Thana(থানা) & Zila(জেলা) Required" value={b.requireDistrict} />
            <SBool name="backend.autoInCourier" label="Auto Status Change to In-Courier (কুরিয়ারে পাঠালে স্ট্যাটাস অটো চেঞ্জ)" value={b.autoInCourier} />
            <SBool name="checkout.captureIncomplete" label="Generate Incomplete Order" value={s.checkout.captureIncomplete} />
            <SSelect name="backend.defaultStatus" label="নতুন অর্ডারের স্ট্যাটাস" value={b.defaultStatus} options={ORDER_STATUSES.filter((x) => !["trash", "delivered", "lost", "fake"].includes(x)).map((x) => [x, STATUS_LABEL[x]])} />
          </div>
        </Panel>
        <Panel title="Custom Order Status">
          <p className="text-xs text-slate-500 mb-2">নিজের মতো ৫টি পর্যন্ত স্ট্যাটাস বানান। নাম দিলে অর্ডার পেজে ট্যাব ও ড্রপডাউনে দেখাবে, খালি রাখলে লুকানো থাকবে।</p>
          <div className="grid sm:grid-cols-5 gap-3">
            {CUSTOM_STATUSES.map((k, i) => <SText key={k} name={`backend.customStatus.${k}`} label={`Custom Status ${i + 1}`} value={b.customStatus[k as keyof typeof b.customStatus]} placeholder="যেমন: Call Not Received" />)}
          </div>
        </Panel>
        <Panel title="Order Notification (email)">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="backend.emailNotify" label="নতুন অর্ডারে ইমেইল পাঠান" value={b.emailNotify} />
            <SText name="backend.notifyEmail" label="কোন ইমেইলে যাবে" value={b.notifyEmail} type="email" placeholder={s.store.email || "you@example.com"} hint="সার্ভারের sendmail দিয়ে যায় (cPanel এ চালু থাকে)।" />
          </div>
        </Panel>
        <Panel title="Employee Settings">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="backend.autoAssign" label="নতুন অর্ডার পালাক্রমে এমপ্লয়ীদের অটো অ্যাসাইন" value={b.autoAssign} />
            <SBool name="backend.staffSeeOwnOnly" label="স্টাফ শুধু নিজের অ্যাসাইন করা অর্ডার দেখবে" value={b.staffSeeOwnOnly} />
            <SBool name="backend.staffOrderView" label="Allow Order View (স্টাফ অর্ডারের বিস্তারিত দেখতে পারবে)" value={b.staffOrderView} />
            <SBool name="backend.staffOrderEdit" label="Allow Order Edit (স্টাফ অর্ডার এডিট/স্ট্যাটাস চেঞ্জ করতে পারবে)" value={b.staffOrderEdit} />
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
