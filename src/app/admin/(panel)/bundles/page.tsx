import Link from "next/link";
import { Gift, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { ImageInput } from "@/components/admin/image-input";
import { saveBundle, deleteBundle } from "../../actions/more";

export const metadata = { title: "Bundles" };

type B = { id: number; name: string; slug: string; description: string | null; image: string | null; price: number; item_count: number; product_ids: number[]; active: boolean };

export default async function Page() {
  await requireAdmin("products");
  const [rows, products] = await Promise.all([
    q<B>("SELECT * FROM bundles ORDER BY id DESC"),
    q<{ id: number; name: string; price: number }>("SELECT id, name, price FROM products WHERE active ORDER BY name"),
  ]);
  return (
    <div className="space-y-4">
      <PageHead title="Bundles" icon={Gift} />
      <p className="text-sm text-slate-600">বান্ডেলে কাস্টমার আপনার বাছাই করা পণ্য থেকে বক্স ভরবে (যেমন যেকোনো ৩টা) এবং এক দামে কিনবে।</p>
      {[undefined, ...rows].map((b) => (
        <Panel key={b?.id ?? "new"} title={b ? b.name : "Create bundle"}>
          {b && (
            <p className="text-xs text-slate-500 mb-2 flex items-center gap-2">
              {b.item_count}টি পণ্য · {tk(b.price)} · {b.active ? "চালু" : "বন্ধ"}
              <Link href={`/bundle/${b.slug}`} target="_blank" className="text-brand inline-flex items-center gap-1">দেখুন <ExternalLink size={12} /></Link>
            </p>
          )}
          <form action={saveBundle} className="grid sm:grid-cols-4 gap-3">
            {b && <input type="hidden" name="id" value={b.id} />}
            <div className="sm:col-span-2"><label className="label">নাম</label><input name="name" defaultValue={b?.name} className="input" required placeholder="যেকোনো ৩টা টি-শার্ট" /></div>
            <div><label className="label">বান্ডেল দাম (৳)</label><input name="price" type="number" defaultValue={b?.price ?? ""} className="input" required /></div>
            <div><label className="label">কয়টি পণ্য বাছাই করবে</label><input name="item_count" type="number" min={1} defaultValue={b?.item_count ?? 3} className="input" required /></div>
            <div className="sm:col-span-2"><label className="label">স্লাগ (URL)</label><input name="slug" defaultValue={b?.slug} className="input" /></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2 self-end pb-2"><input type="checkbox" name="active" defaultChecked={b?.active ?? true} className="w-4 h-4" /> চালু</label>
            <div className="sm:col-span-4"><label className="label">বিবরণ</label><textarea name="description" defaultValue={b?.description ?? ""} className="input" rows={2} /></div>
            <div className="sm:col-span-2"><ImageInput name="image" defaultValue={b?.image ? [b.image] : []} multiple={false} label="কভার ছবি" /></div>
            <div className="sm:col-span-2">
              <label className="label">বান্ডেলের পণ্য (Ctrl/⌘ চেপে একাধিক)</label>
              <select name="product_ids" multiple defaultValue={b?.product_ids.map(String)} className="input h-40" required>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({tk(p.price)})</option>)}
              </select>
            </div>
            <div className="sm:col-span-4"><Submit className="btn btn-brand">{b ? "আপডেট" : "Create bundle"}</Submit></div>
          </form>
          {b && <form action={deleteBundle} className="mt-2"><input type="hidden" name="id" value={b.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
