import { Tags } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveBlogCategory, deleteBlogCategory } from "../../actions/extra";

export const metadata = { title: "ব্লগ ক্যাটাগরি" };

export default async function Page() {
  await requireAdmin("website");
  const rows = await q<{ id: number; name: string; slug: string }>("SELECT * FROM blog_categories ORDER BY name");
  return (
    <div className="space-y-4">
      <PageHead title="ব্লগ ক্যাটাগরি" icon={Tags} />
      {[undefined, ...rows].map((c) => (
        <Panel key={c?.id ?? "new"} title={c ? undefined : "নতুন ক্যাটাগরি"}>
          <form action={saveBlogCategory} className="grid sm:grid-cols-3 gap-2 items-end text-sm">
            {c && <input type="hidden" name="id" value={c.id} />}
            <div><label className="label">নাম</label><input name="name" defaultValue={c?.name} className="input" required /></div>
            <div><label className="label">স্লাগ</label><input name="slug" defaultValue={c?.slug} className="input" /></div>
            <Submit className="btn btn-brand py-2">{c ? "আপডেট" : "যোগ"}</Submit>
          </form>
          {c && <form action={deleteBlogCategory} className="mt-2"><input type="hidden" name="id" value={c.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
