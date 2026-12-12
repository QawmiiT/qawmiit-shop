import { LineChart } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Google Analytics (GA4)" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="Google Analytics (GA4)" icon={LineChart} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="Analytics (GA4)">
          <SText name="marketing.ga4Id" label="Measurement ID" value={s.marketing.ga4Id} placeholder="G-XXXXXXXXXX" />
        </Panel>
      </SettingsForm>
    </div>
  );
}
