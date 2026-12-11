import { Truck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveZone, deleteZone } from "../../actions/misc";

export const metadata = { title: "ডেলিভারি চার্জ" };

export default async function Page() {
  await requireAdmin("settings");
  const rows = await q<{ id: number; name: string; charge: number; sort: number; active: boolean }>("SELECT * FROM shipping_zones ORDER BY sort, id");
  return (
    <div className="space-y-4">
      <PageHead title="ডেলিভারি চার্জ" icon={Truck} />
      <p className="text-sm text-slate-600">কাস্টমার চেকআউটে এই জোনগুলো থেকে বাছাই করবে। ফ্রি ডেলিভারির শর্ত সেটিংস পেজে।</p>
      {[undefined, ...rows].map((z) => (
        <Panel key={z?.id ?? "new"} title={z ? undefined : "নতুন জোন"}>
          <form action={saveZone} className="grid sm:grid-cols-5 gap-2 items-end text-sm">
            {z && <input type="hidden" name="id" value={z.id} />}
            <div className="sm:col-span-2"><label className="label">জোনের নাম</label><input name="name" defaultValue={z?.name} className="input" required /></div>
            <div><label className="label">চার্জ ৳</label><input name="charge" type="number" defaultValue={z?.charge} className="input" required /></div>
            <div><label className="label">ক্রম</label><input name="sort" type="number" defaultValue={z?.sort ?? 0} className="input" /></div>
            <div className="flex items-center gap-3"><label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={z?.active ?? true} /> চালু</label><Submit className="btn btn-brand py-2">{z ? "আপডেট" : "যোগ"}</Submit></div>
          </form>
          {z && <form action={deleteZone} className="mt-2"><input type="hidden" name="id" value={z.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
