import { saveSettings } from "@/app/admin/actions/misc";
import { Submit } from "./submit";

export function SettingsForm({ sections, perm = "settings", children }: { sections: string[]; perm?: string; children: React.ReactNode }) {
  return (
    <form action={saveSettings} className="space-y-4">
      <input type="hidden" name="sections" value={sections.join(",")} />
      <input type="hidden" name="perm" value={perm} />
      {children}
      <div className="sticky bottom-0 bg-slate-100/90 backdrop-blur py-3"><Submit>সেটিংস সেভ করুন</Submit></div>
    </form>
  );
}
