import { Percent } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Discounts" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="Discounts" icon={Percent} />
      <SettingsForm sections={["discounts"]} perm="marketing">
        <Panel title="Conditional Discount (কার্টের দাম অনুযায়ী অটো ছাড়)">
          <div className="grid gap-3">
            <SBool name="discounts.enabled" label="চালু" value={s.discounts.enabled} />
            <SText name="discounts.tiers" label="প্রতি লাইনে: সর্বনিম্ন টাকা | ছাড় | fixed অথবা percent" value={s.discounts.tiers} textarea hint="যেমন: 2000 | 100 | fixed মানে ২০০০ টাকার বেশি অর্ডারে ১০০ টাকা ছাড়। সবচেয়ে বেশি যেটা মিলবে সেটাই প্রযোজ্য।" />
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
