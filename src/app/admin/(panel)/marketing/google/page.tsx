import { Tags } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Google Tag Manager" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="Google Tag Manager" icon={Tags} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="Tag Manager">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="marketing.gtmId" label="Google Tag Manager ID" value={s.marketing.gtmId} placeholder="GTM-XXXXXXX" hint="ecommerce dataLayer ইভেন্ট (view_item, add_to_cart, begin_checkout, purchase) অটো পুশ হয়।" />
            <SText name="marketing.googleVerification" label="Search Console ভেরিফিকেশন কোড" value={s.marketing.googleVerification} hint="google-site-verification meta tag এর content" />
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
