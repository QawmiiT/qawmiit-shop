import { Globe } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Facebook Domain Verification" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="Facebook Domain Verification" icon={Globe} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="Domain Verification">
          <SText name="marketing.fbDomainVerification" label="Meta tag content" value={s.marketing.fbDomainVerification} placeholder="abc123xyz..." hint={`Business Manager › Brand Safety › Domains › Meta-tag থেকে content="..." অংশটি কপি করে দিন। সাইটের <head> এ <meta name="facebook-domain-verification"> বসে যাবে।`} />
        </Panel>
      </SettingsForm>
    </div>
  );
}
