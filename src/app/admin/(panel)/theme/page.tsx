import Link from "next/link";
import {
  Palette, SlidersHorizontal, House, PanelTop, PanelBottom, LayoutGrid, SquareMousePointer, FileText, ShoppingBag, PartyPopper, Receipt, Route, Code, Image as ImageIcon,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { SF_TABS, sfReader } from "@/lib/storefront";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText, SSelect } from "@/components/admin/settings-fields";
import { ImageInput } from "@/components/admin/image-input";

export const metadata = { title: "Storefront Builder" };

const ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  SlidersHorizontal, House, PanelTop, PanelBottom, LayoutGrid, SquareMousePointer, FileText, ShoppingBag, PartyPopper, Receipt, Route, Code, Palette,
};

export default async function Page({ searchParams }: PageProps<"/admin/theme">) {
  await requireAdmin("website");
  const sp = await searchParams;
  const tab = SF_TABS.find((t) => t.key === sp.tab) ?? SF_TABS[0];
  const s = await loadSettings();
  const r = sfReader(s.sf);
  const { store: st, theme: th, popup: pp, seo } = s;

  return (
    <div>
      <PageHead title="Storefront Builder" icon={Palette} />
      <nav className="card p-2 mb-4 flex flex-wrap gap-1 text-sm" aria-label="Builder tabs">
        {SF_TABS.filter((t) => t.key !== "popups").map((t) => {
          const I = ICONS[t.icon] ?? SlidersHorizontal;
          const on = t.key === tab.key;
          return (
            <Link key={t.key} href={`/admin/theme?tab=${t.key}`} className={`flex items-center gap-1.5 rounded px-3 py-1.5 ${on ? "bg-brand text-white" : "hover:bg-slate-100"}`}>
              <I size={15} /> {t.label}
            </Link>
          );
        })}
        <Link href="/admin/banners" className="flex items-center gap-1.5 rounded px-3 py-1.5 hover:bg-slate-100"><ImageIcon size={15} /> Banners</Link>
      </nav>

      <SettingsForm sections={tab.key === "basic" ? ["sf", "store", "theme", "seo"] : tab.key === "home" ? ["sf", "popup"] : ["sf"]} perm="website">
        {tab.key === "basic" && (
          <>
            <Panel title="স্টোরের তথ্য">
              <div className="grid sm:grid-cols-2 gap-3">
                <SText name="store.name" label="Brand Name" value={st.name} />
                <SText name="store.tagline" label="ট্যাগলাইন" value={st.tagline} />
                <ImageInput name="store.logo" multiple={false} defaultValue={st.logo ? [st.logo] : []} label="Website Logo (200/70)" />
                <ImageInput name="store.favicon" multiple={false} defaultValue={st.favicon ? [st.favicon] : []} label="Website Favicon (80/80)" />
                <SText name="store.email" label="Company Email (ইনভয়েসেও)" value={st.email} />
                <SText name="store.phone" label="Contact Number (ইনভয়েসেও)" value={st.phone} />
                <SText name="store.address" label="Company Address (ইনভয়েসেও)" value={st.address} />
                <SText name="store.whatsapp" label="WhatsApp নম্বর (ফ্লোটিং বাটন)" value={st.whatsapp} />
                <SText name="store.facebook" label="Facebook পেজ লিংক" value={st.facebook} />
                <SText name="store.instagram" label="Instagram" value={st.instagram} />
                <SText name="store.youtube" label="YouTube" value={st.youtube} />
                <SText name="store.tiktok" label="TikTok" value={st.tiktok} />
                <div className="sm:col-span-2"><SText name="store.notice" label="টপ নোটিশ বার" value={st.notice} hint="খালি রাখলে দেখাবে না" /></div>
              </div>
            </Panel>
            <Panel title="Theme Color: Qawmi iT">
              <div className="grid sm:grid-cols-3 gap-3">
                <SText name="theme.primary" label="Theme Color" value={th.primary} type="color" />
                <SText name="theme.accent" label="Accent Color" value={th.accent} type="color" />
                <SText name="theme.radius" label="কর্নার রাউন্ড (px)" value={th.radius} type="number" />
                <SSelect name="theme.productCardStyle" label="প্রোডাক্ট কার্ড" value={th.productCardStyle} options={[["classic", "Classic"], ["minimal", "Minimal"]]} />
                <input type="hidden" name="theme.name" value="Qawmi iT" />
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
          </>
        )}

        {tab.groups.map((g) => (
          <Panel key={g.title} title={g.title}>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {g.fields.filter((f) => !f.hide).map((f) => {
                const name = `sf.${tab.key}.${f.k}`;
                const wide = f.t === "html" || f.t === "textarea" || f.hint;
                const el =
                  f.t === "bool" ? <SBool name={name} label={f.label} value={r.bool(tab.key, f.k)} /> :
                  f.t === "select" ? <SSelect name={name} label={f.label} value={r.str(tab.key, f.k)} options={f.o} /> :
                  f.t === "image" ? <ImageInput name={name} multiple={false} defaultValue={r.str(tab.key, f.k) ? [r.str(tab.key, f.k)] : []} label={f.label} /> :
                  f.t === "number" ? <SText name={name} label={f.label} value={r.num(tab.key, f.k)} type="number" hint={f.hint} /> :
                  <SText name={name} label={f.label} value={r.str(tab.key, f.k)} type={f.t === "color" ? "color" : "text"} textarea={f.t === "html" || f.t === "textarea"} hint={f.hint} placeholder={"ph" in f ? f.ph : undefined} />;
                return <div key={f.k} className={wide ? "sm:col-span-2 lg:col-span-3" : f.t === "bool" ? "self-center" : ""}>{el}</div>;
              })}
            </div>
          </Panel>
        ))}

        {tab.key === "home" && (
          <Panel title="Promotional Popup">
            <div className="grid sm:grid-cols-2 gap-3">
              <SBool name="popup.enabled" label="পপআপ চালু" value={pp.enabled} />
              <SText name="popup.delaySeconds" label="কত সেকেন্ড পর দেখাবে" value={pp.delaySeconds} type="number" />
              <SText name="popup.title" label="টাইটেল" value={pp.title} />
              <SText name="popup.link" label="Click-through লিংক" value={pp.link} />
              <div className="sm:col-span-2"><SText name="popup.text" label="টেক্সট" value={pp.text} textarea /></div>
              <ImageInput name="popup.image" multiple={false} defaultValue={pp.image ? [pp.image] : []} label="ছবি (1280×720)" />
            </div>
          </Panel>
        )}
      </SettingsForm>
    </div>
  );
}
