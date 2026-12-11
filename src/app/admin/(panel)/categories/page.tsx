import { FolderTree } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { ImageInput } from "@/components/admin/image-input";
import { saveCategory, deleteCategory } from "../../actions/catalog";

export const metadata = { title: "ক্যাটাগরি" };
type C = { id: number; name: string; slug: string; parent_id: number | null; image: string | null; sort: number; active: boolean; n: number };

export default async function Page() {
  await requireAdmin("products");
  const cats = await q<C>("SELECT c.*, (SELECT count(*)::int FROM products p WHERE p.category_id = c.id) n FROM categories c ORDER BY sort, name");
  const Form = ({ c }: { c?: C }) => (
    <form action={saveCategory} className="grid sm:grid-cols-6 gap-2 items-end">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="sm:col-span-2"><label className="label">নাম</label><input name="name" defaultValue={c?.name} className="input" required /></div>
      <div><label className="label">স্লাগ</label><input name="slug" defaultValue={c?.slug} className="input" /></div>
      <div><label className="label">প্যারেন্ট</label><select name="parent_id" defaultValue={c?.parent_id ?? ""} className="input"><option value="">—</option>{cats.filter((x) => x.id !== c?.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
      <div><label className="label">ক্রম</label><input name="sort" type="number" defaultValue={c?.sort ?? 0} className="input" /></div>
      <label className="flex items-center gap-2 text-sm pb-2"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> চালু</label>
      <div className="sm:col-span-5"><ImageInput name="image" multiple={false} defaultValue={c?.image ? [c.image] : []} label="ছবি/আইকন" /></div>
      <div className="flex gap-2"><Submit className="btn btn-brand py-2">{c ? "আপডেট" : "যোগ করুন"}</Submit></div>
    </form>
  );
  return (
    <div className="space-y-4">
      <PageHead title="ক্যাটাগরি" icon={FolderTree} />
      <Panel title="নতুন ক্যাটাগরি"><Form /></Panel>
      {cats.map((c) => (
        <Panel key={c.id}>
          <p className="text-xs text-slate-500 mb-2">{c.n} টি প্রোডাক্ট</p>
          <Form c={c} />
          <form action={deleteCategory} className="mt-2"><input type="hidden" name="id" value={c.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>
        </Panel>
      ))}
    </div>
  );
}
