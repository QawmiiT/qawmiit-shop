import { MessagesSquare } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool, SText } from "@/components/admin/settings-fields";

export const metadata = { title: "Live Chat Integration" };

export default async function Page() {
  await requireAdmin("marketing");
  const s = await loadSettings();
  return (
    <div>
      <PageHead title="Live Chat Integration" icon={MessagesSquare} />
      <SettingsForm sections={["marketing"]} perm="marketing">
        <Panel title="Live Chat Integration">
          <p className="text-sm text-slate-500 mb-3">স্টোরফ্রন্টে লাইভ চ্যাট উইজেট যোগ করুন (যেমন tawk.to)। সাইট স্পিড ঠিক রাখতে ভিজিটরের প্রথম স্ক্রল/ক্লিকের পর লোড হয়।</p>
          <div className="grid gap-3">
            <SText name="marketing.tawkId" label="tawk.to Property ID / Widget ID" value={s.marketing.tawkId} placeholder="64abc.../1habc" hint="tawk.to › Administration › Chat Widget এর লিংক থেকে /chat/ এর পরের অংশ।" />
            <SText name="marketing.liveChatScript" label="Live Chat Script (অন্য প্রোভাইডার)" value={s.marketing.liveChatScript} textarea placeholder="<script>...</script>" hint="tawk.to, Crisp, Intercom ইত্যাদির embed code পেস্ট করুন।" />
          </div>
        </Panel>
      </SettingsForm>
    </div>
  );
}
