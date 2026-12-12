import { Puzzle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "3rd Party Integration" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="3rd Party Integration" icon={Puzzle} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="Custom Scripts">
          <p className="text-sm text-slate-500 mb-3">থার্ড পার্টি টুল ও ট্র্যাকিংয়ের জন্য স্টোরফ্রন্টে যেকোনো স্ক্রিপ্ট যোগ করুন। এখানের স্ক্রিপ্ট সব পেজে বসবে।</p>
          <SText name="marketing.headScripts" label="Add Any Script" value={s.marketing.headScripts} textarea placeholder="<script>...</script>" />
        </Panel>
      </SettingsForm>
    </div>
  );
}
