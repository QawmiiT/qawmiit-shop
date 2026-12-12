import { Truck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveZone, deleteZone } from "../../actions/misc";

export const metadata = { title: "ডেলিভারি চার্জ" };

export default async function Page() {
  await requireAdmin("settings");
  const rows = await q<{ id: number; name: string; charge: number; sort: number; active: boolean; w_half: number | null; w_one: number | null; w_two: number | null; w_extra: number | null }>("SELECT * FROM shipping_zones ORDER BY sort, id");
  return (
    <div className="space-y-4">
      <PageHead title="ডেলিভারি চার্জ" icon={Truck} />
      <p className="text-sm text-slate-600">কাস্টমার চেকআউটে এই জোনগুলো থেকে বাছাই করবে। ফ্রি ডেলিভারির শর্ত সেটিংস পেজে। যেসব প্রোডাক্টের ডেলিভারি টাইপ &quot;ওজন অনুযায়ী&quot;, সেগুলোর জন্য নিচের ওজনভিত্তিক চার্জ লাগবে (খালি রাখলে সাধারণ চার্জ)।</p>
      {[undefined, ...rows].map((z) => (
        <Panel key={z?.id ?? "new"} title={z ? undefined : "নতুন জোন"}>
          <form action={saveZone} className="grid sm:grid-cols-5 gap-2 items-end text-sm">
            {z && <input type="hidden" name="id" value={z.id} />}
            <div className="sm:col-span-2"><label className="label">জোনের নাম</label><input name="name" defaultValue={z?.name} className="input" required /></div>
            <div><label className="label">চার্জ ৳</label><input name="charge" type="number" defaultValue={z?.charge} className="input" required /></div>
            <div><label className="label">ক্রম</label><input name="sort" type="number" defaultValue={z?.sort ?? 0} className="input" /></div>
            <div className="flex items-center gap-3"><label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={z?.active ?? true} /> চালু</label><Submit className="btn btn-brand py-2">{z ? "আপডেট" : "যোগ"}</Submit></div>
            <div className="sm:col-span-5 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t pt-2 mt-1">
              <p className="col-span-full text-xs font-semibold text-slate-600">ওজন অনুযায়ী চার্জ ৳</p>
              <div><label className="label">০ - ০.৫ কেজি</label><input name="w_half" type="number" defaultValue={z?.w_half ?? ""} className="input" /></div>
              <div><label className="label">০.৫ - ১ কেজি</label><input name="w_one" type="number" defaultValue={z?.w_one ?? ""} className="input" /></div>
              <div><label className="label">১ - ২ কেজি</label><input name="w_two" type="number" defaultValue={z?.w_two ?? ""} className="input" /></div>
              <div><label className="label">২ কেজির পর প্রতি কেজি</label><input name="w_extra" type="number" defaultValue={z?.w_extra ?? ""} className="input" /></div>
            </div>
          </form>
          {z && <form action={deleteZone} className="mt-2"><input type="hidden" name="id" value={z.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
