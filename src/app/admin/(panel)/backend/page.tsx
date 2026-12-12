import { SlidersHorizontal } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";

export const metadata = { title: "Backend Customize" };

export default async function Page() {
  await requireAdmin("settings");
  const s = await loadSettings();
  const b = s.backend;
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
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
