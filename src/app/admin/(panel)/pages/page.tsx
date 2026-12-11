import { FileText } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { savePage, deletePage } from "../../actions/misc";

export const metadata = { title: "পেজ" };

export default async function Page() {
  await requireAdmin("website");
  const rows = await q<{ id: number; title: string; slug: string; content: string; show_in_footer: boolean; active: boolean }>("SELECT * FROM pages ORDER BY id");
  return (
    <div className="space-y-4">
      <PageHead title="পেজ" icon={FileText} />
      {[undefined, ...rows].map((p) => (
        <Panel key={p?.id ?? "new"} title={p ? `/page/${p.slug}` : "নতুন পেজ"}>
          <form action={savePage} className="grid sm:grid-cols-4 gap-2 text-sm">
            {p && <input type="hidden" name="id" value={p.id} />}
            <div className="sm:col-span-2"><label className="label">টাইটেল</label><input name="title" defaultValue={p?.title} className="input" required /></div>
            <div><label className="label">স্লাগ</label><input name="slug" defaultValue={p?.slug} className="input" /></div>
            <div className="flex flex-col justify-end gap-1 pb-1">
              <label className="flex items-center gap-2"><input type="checkbox" name="show_in_footer" defaultChecked={p?.show_in_footer ?? true} /> ফুটারে দেখান</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> চালু</label>
            </div>
            <div className="sm:col-span-4"><label className="label">কনটেন্ট</label><textarea name="content" defaultValue={p?.content} rows={6} className="input" /></div>
            <div className="flex gap-3 items-center"><Submit className="btn btn-brand py-2">{p ? "আপডেট" : "তৈরি করুন"}</Submit></div>
          </form>
          {p && <form action={deletePage} className="mt-2"><input type="hidden" name="id" value={p.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
