import Link from "next/link";
import { Palette, LayoutPanelTop, House, PanelTop, PanelBottom, PartyPopper, MonitorSmartphone, ShoppingBag, SquareMousePointer, FileText, Undo2, Check, Images, LayoutTemplate } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { one } from "@/lib/db";
import { THEMES } from "@/lib/themes";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { applyTheme, undoTheme } from "../../actions/site";

export const metadata = { title: "Site & Themes" };

const TOOLS = [
  { href: "/admin/site/theme", icon: Palette, name: "Theme Style", desc: "রং, ফন্ট, লেখার সাইজ, কোনা, চওড়া" },
  { href: "/admin/site/home", icon: House, name: "Home page builder", desc: "সেকশন যোগ, বাদ, ক্রম বদল" },
  { href: "/admin/theme?tab=header", icon: PanelTop, name: "Header", desc: "লেআউট, মেনু, রং, কল বাটন" },
  { href: "/admin/theme?tab=footer", icon: PanelBottom, name: "Footer", desc: "কলাম, সোশ্যাল লিংক, পেমেন্ট লোগো" },
  { href: "/admin/theme?tab=card", icon: SquareMousePointer, name: "Product card", desc: "কার্ডের বাটন, ট্যাগ, ছবি" },
  { href: "/admin/theme?tab=details", icon: FileText, name: "Product page", desc: "গ্যালারি, বাটন, রিলেটেড" },
  { href: "/admin/theme?tab=checkout", icon: ShoppingBag, name: "Checkout builder", desc: "ফিল্ড, লেখা, ডেলিভারি, পেমেন্ট" },
  { href: "/admin/site/popups", icon: PartyPopper, name: "Popup builder", desc: "অফার পপআপ, কখন ও কোন পেজে" },
  { href: "/admin/landing", icon: LayoutTemplate, name: "Landing pages", desc: "এক পণ্যের ক্যাম্পেইন পেজ" },
  { href: "/admin/media", icon: Images, name: "Media Library", desc: "সব ছবি" },
  { href: "/admin/site/preview", icon: MonitorSmartphone, name: "Preview", desc: "মোবাইল, ট্যাবলেট, ডেস্কটপে দেখুন" },
];

export default async function Page() {
  await requireAdmin("website");
  const s = await loadSettings();
  const sf = sfReader(s.sf);
  const current = sf.str("look", "preset");
  const canUndo = await one("SELECT 1 x FROM app_secrets WHERE `key` = 'theme_backup'");
  return (
    <div className="space-y-4">
      <PageHead title="Site & Themes" icon={LayoutPanelTop}>
        <a href="/" target="_blank" className="btn btn-ghost">সাইট দেখুন</a>
        {canUndo && <form action={undoTheme}><Submit className="btn btn-ghost" confirm="আগের থিমে ফেরত যাবেন?"><Undo2 size={16} /> আগের থিমে ফেরত</Submit></form>}
      </PageHead>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {TOOLS.map((t) => (
          <Link key={t.href} href={t.href} className="card p-3 hover:border-brand flex gap-3 items-start">
            <t.icon size={22} className="text-brand shrink-0" />
            <div><p className="font-semibold text-sm">{t.name}</p><p className="text-xs text-slate-500">{t.desc}</p></div>
          </Link>
        ))}
      </div>
      <Panel title={`রেডি থিম (${THEMES.length})`}>
        <p className="text-sm text-slate-600 mb-3">একটা থিম বাছলে রং, ফন্ট, কোনা আর হেডার বদলাবে। প্রোডাক্ট, দাম, মেনু, ব্যানার আর সেটিংস যেমন আছে তেমন থাকবে। পছন্দ না হলে "আগের থিমে ফেরত" চাপুন।</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {THEMES.map((t) => (
            <div key={t.key} className={`rounded-xl border-2 overflow-hidden bg-white ${current === t.key ? "border-brand" : "border-slate-200"}`}>
              <div className="h-28 p-3 flex flex-col gap-2" style={{ background: t.colors.bg, color: t.colors.text }}>
                <div className="h-5 rounded flex items-center px-2 text-[10px] font-bold" style={{ background: t.header.bg, color: t.header.text, border: "1px solid #0001" }}>LOGO · খুঁজুন</div>
                <div className="flex gap-1.5 flex-1">
                  {[0, 1, 2].map((k) => (
                    <div key={k} className="flex-1 flex flex-col gap-1 p-1" style={{ background: t.colors.cardBg, borderRadius: { square: 2, soft: 8, round: 14 }[t.corners] }}>
                      <div className="flex-1 bg-slate-200" style={{ borderRadius: { square: 1, soft: 5, round: 10 }[t.corners] }} />
                      <div className="h-2.5" style={{ background: t.colors.primary, borderRadius: { square: 1, soft: 4, round: 9 }[t.corners] }} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-3 space-y-2">
                <p className="font-bold flex items-center gap-1">{t.name}{current === t.key && <span className="badge bg-brand text-white text-[10px] flex items-center gap-0.5"><Check size={10} /> চালু</span>}</p>
                <p className="text-xs text-slate-600 min-h-8">{t.for}</p>
                <div className="flex gap-1">{[t.colors.primary, t.colors.accent, t.colors.text, t.colors.bg].map((c) => <span key={c} className="w-5 h-5 rounded-full border" style={{ background: c }} />)}</div>
                <form action={applyTheme} className="space-y-1.5">
                  <input type="hidden" name="key" value={t.key} />
                  <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" name="home" /> হোম পেজের সেকশনও এই থিমের মতো করুন</label>
                  <Submit className="btn btn-brand py-1.5 text-sm w-full" confirm={`${t.name} থিম চালু করবেন?`}>এই থিম ব্যবহার করুন</Submit>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
