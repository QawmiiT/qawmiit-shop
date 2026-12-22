import { FileStack } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { PickAll } from "@/components/admin/pick-all";
import { bulkApplyDescription } from "../../actions/v6";

export const metadata = { title: "Bulk Descriptions" };

export default async function Page({ searchParams }: PageProps<"/admin/bulk-descriptions">) {
  await requireAdmin("products");
  const sp = await searchParams;
  const cat = Number(sp.cat) || 0;
  const [cats, products] = await Promise.all([
    q<{ id: number; name: string }>("SELECT id, name FROM categories ORDER BY sort, name"),
    q<{ id: number; name: string }>("SELECT id, name FROM products WHERE ($1 = 0 OR category_id = $1) ORDER BY name LIMIT 1000", [cat]),
  ]);
  return (
    <div className="space-y-4">
      <PageHead title="Bulk Descriptions" icon={FileStack} />
      <p className="text-sm text-slate-600 -mt-3">একটা বিবরণ লিখে অনেক প্রোডাক্টে একসাথে বসান। <code>{"{name}"}</code> লিখলে প্রতিটা প্রোডাক্টের নাম, <code>{"{price}"}</code> লিখলে তার দাম বসবে।</p>
      {sp.applied && <p className="text-sm text-emerald-700">{String(sp.applied)}টি প্রোডাক্টে বিবরণ বসানো হয়েছে।</p>}
      <form action={bulkApplyDescription} className="space-y-4">
        <Panel title="ধাপ ১: কোন বিবরণ">
          <div className="grid sm:grid-cols-3 gap-2 text-sm">
            <div><label className="label">ফিল্ড</label><select name="field" className="input"><option value="description">Long Description (বিবরণ)</option><option value="short_desc">Short Description</option></select></div>
            <div><label className="label">কিভাবে</label><select name="mode" className="input"><option value="append">আগের লেখার নিচে যোগ</option><option value="prepend">আগের লেখার উপরে যোগ</option><option value="replace">পুরোটা বদলে দিন</option></select></div>
            <div><label className="label">ক্যাটাগরি (কিছু না বাছলে নিচে বাছাই করা প্রোডাক্ট)</label><select name="category_id" defaultValue={cat || ""} className="input"><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <textarea name="text" required rows={8} className="input sm:col-span-3" placeholder={"যেমন:\n✅ {name} — ১০০% কটন\n✅ সারা দেশে হোম ডেলিভারি\n✅ ৭ দিনের রিটার্ন সুবিধা"} aria-label="বিবরণ" />
          </div>
        </Panel>
        <Panel title={`ধাপ ২: কোন প্রোডাক্টে (${products.length})`}>
          <p className="text-xs text-slate-500 mb-2">টিক দিলে শুধু সেগুলোতে বসবে। কোনো টিক না দিলে উপরের ক্যাটাগরির সব প্রোডাক্টে (ক্যাটাগরিও না বাছলে সব প্রোডাক্টে) বসবে।</p>
          <label className="flex items-center gap-2 text-sm mb-2"><PickAll /> সব সিলেক্ট</label>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1 max-h-96 overflow-y-auto text-sm">
            {products.map((p) => <label key={p.id} className="flex items-center gap-2"><input type="checkbox" name="pick" value={p.id} className="w-4 h-4" /> <span className="line-clamp-1">{p.name}</span></label>)}
          </div>
        </Panel>
        <Submit className="btn btn-brand" confirm="প্রোডাক্টের বিবরণ বদলাবে। নিশ্চিত?">প্রয়োগ করুন</Submit>
      </form>
    </div>
  );
}
