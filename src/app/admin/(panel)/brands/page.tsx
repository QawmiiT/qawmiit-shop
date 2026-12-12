import { BadgeCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveBrand, deleteBrand } from "../../actions/catalog";

export const metadata = { title: "ব্র্যান্ড" };

export default async function Page() {
  await requireAdmin("products");
  const rows = await q<{ id: number; name: string; slug: string; logo: string | null }>("SELECT * FROM brands ORDER BY name");
  return (
    <div className="space-y-4">
      <PageHead title="ব্র্যান্ড" icon={BadgeCheck} />
      {[undefined, ...rows].map((b) => (
        <Panel key={b?.id ?? "new"} title={b ? undefined : "নতুন ব্র্যান্ড"}>
          <form action={saveBrand} className="grid sm:grid-cols-4 gap-2 items-end">
            {b && <input type="hidden" name="id" value={b.id} />}
            <div><label className="label">নাম</label><input name="name" defaultValue={b?.name} className="input" required /></div>
            <div><label className="label">স্লাগ</label><input name="slug" defaultValue={b?.slug} className="input" /></div>
            <div><label className="label">লোগো URL</label><input name="logo" defaultValue={b?.logo ?? ""} className="input" /></div>
            <Submit className="btn btn-brand py-2">{b ? "আপডেট" : "যোগ করুন"}</Submit>
          </form>
          {b && <form action={deleteBrand} className="mt-2"><input type="hidden" name="id" value={b.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
