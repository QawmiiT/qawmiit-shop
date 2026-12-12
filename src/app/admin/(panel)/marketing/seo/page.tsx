import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Website SEO Settings" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="Website SEO Settings" icon={Search} />
      <SettingsForm sections={["seo"]} perm="marketing">
        <Panel title="SEO Configuration">
          <div className="grid gap-3">
            <SText name="seo.title" label="Home Page Title" value={s.seo.title} placeholder={s.store.name} />
            <SText name="seo.description" label="Meta Description" value={s.seo.description} textarea />
            <SText name="seo.keywords" label="Meta Keywords" value={s.seo.keywords} placeholder="কমা দিয়ে আলাদা করুন" />
            <SText name="seo.ogImage" label="Social share image URL (og:image)" value={s.seo.ogImage} />
          </div>
          <p className="text-xs text-slate-500 mt-2">sitemap.xml, robots.txt, প্রোডাক্ট structured data (schema.org) ও canonical URL অটো তৈরি হয়।</p>
        </Panel>
      </SettingsForm>
    </div>
  );
}
