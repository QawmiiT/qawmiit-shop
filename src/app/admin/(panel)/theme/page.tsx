import { Palette } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";
import { ImageInput } from "@/components/admin/image-input";

export const metadata = { title: "থিম ও স্টোর" };

export default async function Page() {
  await requireAdmin("website");
  const { store: st, theme: th, popup: pp, seo } = await loadSettings();
  return (
    <div>
      <PageHead title="থিম ও স্টোর" icon={Palette} />
      <SettingsForm sections={["store", "theme", "popup", "seo"]} perm="website">
        <Panel title="স্টোরের তথ্য">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="store.name" label="স্টোরের নাম" value={st.name} />
            <SText name="store.tagline" label="ট্যাগলাইন" value={st.tagline} />
            <ImageInput name="store.logo" multiple={false} defaultValue={st.logo ? [st.logo] : []} label="লোগো (PNG/WebP, 280×80)" />
            <ImageInput name="store.favicon" multiple={false} defaultValue={st.favicon ? [st.favicon] : []} label="ফেভিকন" />
            <SText name="store.phone" label="ফোন" value={st.phone} />
            <SText name="store.whatsapp" label="WhatsApp নম্বর (ফ্লোটিং বাটন)" value={st.whatsapp} />
            <SText name="store.email" label="ইমেইল" value={st.email} />
            <SText name="store.address" label="ঠিকানা" value={st.address} />
            <SText name="store.facebook" label="Facebook পেজ লিংক" value={st.facebook} />
            <SText name="store.instagram" label="Instagram" value={st.instagram} />
            <SText name="store.youtube" label="YouTube" value={st.youtube} />
            <SText name="store.tiktok" label="TikTok" value={st.tiktok} />
            <div className="sm:col-span-2"><SText name="store.notice" label="টপ নোটিশ বার" value={st.notice} hint="খালি রাখলে দেখাবে না" /></div>
          </div>
        </Panel>
        <Panel title="থিম: Qawmi iT">
          <div className="grid sm:grid-cols-3 gap-3">
            <SText name="theme.primary" label="প্রাইমারি কালার" value={th.primary} type="color" />
            <SText name="theme.accent" label="অ্যাকসেন্ট কালার" value={th.accent} type="color" />
            <SText name="theme.radius" label="কর্নার রাউন্ড (px)" value={th.radius} type="number" />
            <SSelect name="theme.productCardStyle" label="প্রোডাক্ট কার্ড" value={th.productCardStyle} options={[["classic", "Classic"], ["minimal", "Minimal"]]} />
            <SBool name="theme.showSoldCount" label="কতগুলো বিক্রি হয়েছে দেখান" value={th.showSoldCount} />
            <input type="hidden" name="theme.name" value="Qawmi iT" />
          </div>
        </Panel>
        <Panel title="পপআপ অফার">
          <div className="grid sm:grid-cols-2 gap-3">
            <SBool name="popup.enabled" label="পপআপ চালু" value={pp.enabled} />
            <SText name="popup.delaySeconds" label="কত সেকেন্ড পর দেখাবে" value={pp.delaySeconds} type="number" />
            <SText name="popup.title" label="টাইটেল" value={pp.title} />
            <SText name="popup.link" label="বাটন লিংক" value={pp.link} />
            <div className="sm:col-span-2"><SText name="popup.text" label="টেক্সট" value={pp.text} textarea /></div>
            <ImageInput name="popup.image" multiple={false} defaultValue={pp.image ? [pp.image] : []} label="ছবি" />
          </div>
        </Panel>
        <Panel title="SEO (হোমপেজ)">
          <div className="grid gap-3">
            <SText name="seo.title" label="মেটা টাইটেল" value={seo.title} />
            <SText name="seo.description" label="মেটা ডিসক্রিপশন" value={seo.description} textarea />
            <SText name="seo.keywords" label="কীওয়ার্ড" value={seo.keywords} />
            <ImageInput name="seo.ogImage" multiple={false} defaultValue={seo.ogImage ? [seo.ogImage] : []} label="শেয়ার ইমেজ (1200×630)" />
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
