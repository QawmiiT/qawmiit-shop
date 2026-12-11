import { Megaphone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SText } from "@/components/admin/settings-fields";

export const metadata = { title: "পিক্সেল ও ট্র্যাকিং" };

export default async function Page() {
  await requireAdmin("marketing");
  const m = (await loadSettings()).marketing;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  return (
    <div>
      <PageHead title="পিক্সেল ও ট্র্যাকিং" icon={Megaphone} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="Facebook Pixel + Conversion API (সার্ভার সাইড)">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="marketing.fbPixelId" label="Pixel ID" value={m.fbPixelId} />
            <SText name="marketing.fbCapiToken" label="Conversion API Access Token" value={m.fbCapiToken} type="password" />
            <SText name="marketing.fbTestCode" label="Test Event Code (টেস্টের সময়)" value={m.fbTestCode} />
          </div>
          <p className="text-xs text-slate-500 mt-2">ব্রাউজার পিক্সেল + সার্ভার CAPI একই event_id দিয়ে পাঠানো হয়, তাই ডুপ্লিকেট হয় না। ইভেন্ট: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase।</p>
        </Panel>
        <Panel title="Google">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="marketing.gtmId" label="Google Tag Manager ID" value={m.gtmId} placeholder="GTM-XXXXXXX" />
            <SText name="marketing.ga4Id" label="Google Analytics 4 ID" value={m.ga4Id} placeholder="G-XXXXXXXXXX" />
            <SText name="marketing.googleVerification" label="Search Console ভেরিফিকেশন কোড" value={m.googleVerification} />
          </div>
        </Panel>
        <Panel title="TikTok">
          <SText name="marketing.tiktokPixelId" label="TikTok Pixel ID" value={m.tiktokPixelId} />
        </Panel>
        <Panel title="ডোমেইন ভেরিফিকেশন, লাইভ চ্যাট ও অন্যান্য">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="marketing.fbDomainVerification" label="Facebook ডোমেইন ভেরিফিকেশন কোড" value={m.fbDomainVerification} hint="meta tag এর content অংশটি দিন" />
            <SText name="marketing.tawkId" label="Live Chat (tawk.to) Property/Widget ID" value={m.tawkId} placeholder="64abc.../1habc" />
            <div className="sm:col-span-2"><SText name="marketing.headScripts" label="৩য় পক্ষের স্ক্রিপ্ট (HTML)" value={m.headScripts} textarea hint="যেকোনো চ্যাট/অ্যানালিটিক্স কোড। স্পিড ঠিক রাখতে এটি ভিজিটরের প্রথম ইন্টার‍্যাকশনের পর লোড হয়।" /></div>
          </div>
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
