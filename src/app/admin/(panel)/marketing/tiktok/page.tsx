import { Music2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Tiktok Pixel" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="Tiktok Pixel" icon={Music2} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="TikTok">
          <SText name="marketing.tiktokPixelId" label="TikTok Pixel ID" value={s.marketing.tiktokPixelId} placeholder="C1ABCDEF..." hint="PageView, ViewContent, AddToCart, InitiateCheckout, CompletePayment ইভেন্ট অটো যায়।" />
        </Panel>
      </SettingsForm>
    </div>
  );
}
