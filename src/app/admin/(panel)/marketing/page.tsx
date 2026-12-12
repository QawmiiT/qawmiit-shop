import { Megaphone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Conversion API" };

export default async function Page() {
  await requireAdmin("marketing");
  const m = (await loadSettings()).marketing;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  return (
    <div>
      <PageHead title="Facebook Conversion API" icon={Megaphone} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="Facebook Pixel + Conversion API (সার্ভার সাইড)">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="marketing.fbPixelId" label="Pixel ID" value={m.fbPixelId} />
            <SText name="marketing.fbCapiToken" label="Conversion API Access Token" value={m.fbCapiToken} type="password" />
            <SText name="marketing.fbTestCode" label="Test Event Code (টেস্টের সময়)" value={m.fbTestCode} />
          </div>
          <p className="text-xs text-slate-500 mt-2">ব্রাউজার পিক্সেল + সার্ভার CAPI একই event_id দিয়ে পাঠানো হয়, তাই ডুপ্লিকেট হয় না। ইভেন্ট: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase।</p>
        </Panel>
        <Panel title="প্রোডাক্ট ফিড (ক্যাটালগ ও ডাইনামিক অ্যাডস)">
          <p className="text-sm">Facebook Catalog: <code className="bg-slate-100 px-1 rounded">{site}/feeds/facebook</code></p>
          <p className="text-sm mt-1">Google Merchant Center: <code className="bg-slate-100 px-1 rounded">{site}/feeds/google</code></p>
          <p className="text-sm mt-1">Sitemap: <code className="bg-slate-100 px-1 rounded">{site}/sitemap.xml</code></p>
          <p className="text-xs text-slate-500 mt-2">এই লিংকগুলো Commerce Manager / Merchant Center এ &ldquo;Scheduled feed&rdquo; হিসেবে দিন, দাম ও স্টক অটো আপডেট হবে।</p>
        </Panel>
        <p className="text-xs text-slate-500">স্পিডের জন্য: সব ট্র্যাকিং স্ক্রিপ্ট ভিজিটরের প্রথম স্ক্রল/ক্লিকের পর লোড হয়, তাই PageSpeed স্কোর কমে না।</p>
      </SettingsForm>
    </div>
  );
}
