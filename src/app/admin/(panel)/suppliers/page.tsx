import { Factory } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveSupplier, deleteSupplier } from "../../actions/extra";

export const metadata = { title: "সাপ্লায়ার" };
type S = { id: number; name: string; phone: string | null; address: string | null; note: string | null; total: number; paid: number };

export default async function Page() {
  await requireAdmin("products");
  const rows = await q<S>("SELECT s.*, COALESCE(sum(p.total),0)::int total, COALESCE(sum(p.paid),0)::int paid FROM suppliers s LEFT JOIN purchases p ON p.supplier_id=s.id GROUP BY s.id ORDER BY s.name");
  return (
    <div className="space-y-4">
      <PageHead title="সাপ্লায়ার" icon={Factory} />
      {[undefined, ...rows].map((s) => (
        <Panel key={s?.id ?? "new"} title={s ? `${s.name} · মোট ক্রয় ${tk(s.total)} · বাকি ${tk(s.total - s.paid)}` : "নতুন সাপ্লায়ার"}>
          <form action={saveSupplier} className="grid sm:grid-cols-5 gap-2 items-end text-sm">
            {s && <input type="hidden" name="id" value={s.id} />}
            <div><label className="label">নাম</label><input name="name" defaultValue={s?.name} className="input" required /></div>
            <div><label className="label">ফোন</label><input name="phone" defaultValue={s?.phone ?? ""} className="input" /></div>
            <div><label className="label">ঠিকানা</label><input name="address" defaultValue={s?.address ?? ""} className="input" /></div>
            <div><label className="label">নোট</label><input name="note" defaultValue={s?.note ?? ""} className="input" /></div>
            <Submit className="btn btn-brand py-2">{s ? "আপডেট" : "যোগ করুন"}</Submit>
          </form>
          {s && <form action={deleteSupplier} className="mt-2"><input type="hidden" name="id" value={s.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
