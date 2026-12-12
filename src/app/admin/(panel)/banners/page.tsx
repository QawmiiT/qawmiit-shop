import { Image as ImageIcon } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { ImageInput } from "@/components/admin/image-input";
import { saveBanner, deleteBanner } from "../../actions/misc";

export const metadata = { title: "ব্যানার" };
type B = { id: number; title: string | null; subtitle: string | null; image: string; link: string | null; position: string; sort: number; active: boolean };

export default async function Page() {
  await requireAdmin("website");
  const rows = await q<B>("SELECT * FROM banners ORDER BY position, sort, id");
  return (
    <div className="space-y-4">
      <PageHead title="ব্যানার / স্লাইডার" icon={ImageIcon} />
      <p className="text-sm text-slate-600">হিরো স্লাইডার: 1600×500 px (WebP হলে সবচেয়ে দ্রুত লোড হবে)। প্রোমো: 1000×500 px।</p>
      {[undefined, ...rows].map((b) => (
        <Panel key={b?.id ?? "new"} title={b ? undefined : "নতুন ব্যানার"}>
          <form action={saveBanner} className="grid sm:grid-cols-6 gap-2 items-end text-sm">
            {b && <input type="hidden" name="id" value={b.id} />}
            <div className="sm:col-span-6"><ImageInput name="image" multiple={false} defaultValue={b ? [b.image] : []} label="ব্যানার ছবি *" /></div>
            <div className="sm:col-span-2"><label className="label">টাইটেল</label><input name="title" defaultValue={b?.title ?? ""} className="input" /></div>
            <div className="sm:col-span-2"><label className="label">সাবটাইটেল</label><input name="subtitle" defaultValue={b?.subtitle ?? ""} className="input" /></div>
            <div className="sm:col-span-2"><label className="label">লিংক</label><input name="link" defaultValue={b?.link ?? ""} className="input" placeholder="/category/..." /></div>
            <div><label className="label">পজিশন</label><select name="position" defaultValue={b?.position ?? "hero"} className="input"><option value="hero">হিরো স্লাইডার</option><option value="promo">প্রোমো</option></select></div>
            <div><label className="label">ক্রম</label><input name="sort" type="number" defaultValue={b?.sort ?? 0} className="input" /></div>
            <label className="flex items-center gap-2 pb-2"><input type="checkbox" name="active" defaultChecked={b?.active ?? true} /> চালু</label>
            <Submit className="btn btn-brand py-2">{b ? "আপডেট" : "যোগ করুন"}</Submit>
          </form>
          {b && <form action={deleteBanner} className="mt-2"><input type="hidden" name="id" value={b.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
