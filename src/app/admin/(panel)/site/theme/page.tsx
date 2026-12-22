import { Palette } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { sfReader, FONTS } from "@/lib/storefront";
import { PALETTES } from "@/lib/themes";
import { PageHead } from "@/components/admin/ui";
import { LookForm } from "@/components/admin/look-form";
import { saveLook } from "../../../actions/site";

export const metadata = { title: "Theme Style" };

export default async function Page() {
  await requireAdmin("website");
  const s = await loadSettings();
  const sf = sfReader(s.sf);
  const L = (k: string) => sf.str("look", k);
  const init = {
    primary: s.theme.primary, accent: s.theme.accent, text: L("text"), bg: L("bg"), cardBg: L("cardBg"),
    font: sf.str("basic", "font") || "system", headingFont: L("headingFont") || "same", corners: L("corners") === "theme" ? "soft" : L("corners"),
    sizeDesktop: L("sizeDesktop"), sizeTablet: L("sizeTablet"), sizeMobile: L("sizeMobile"), widthDesktop: L("widthDesktop"), widthTablet: L("widthTablet"),
  };
  return (
    <div>
      <PageHead title="Theme Style" icon={Palette} />
      <p className="text-sm text-slate-600 -mt-3 mb-4">পুরো সাইটের রং, ফন্ট, লেখার সাইজ, কোনা আর চওড়া। ফন্ট আপনার নিজের সার্ভার থেকে লোড হয়, যে ফন্ট ব্যবহার হয় না সেটা কাস্টমারের ফোনে ডাউনলোডই হয় না।</p>
      <LookForm init={init} fonts={FONTS} palettes={PALETTES} action={saveLook} />
    </div>
  );
}
