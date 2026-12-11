import { TicketPercent } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { toLocalInput } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveCoupon, deleteCoupon } from "../../actions/misc";

export const metadata = { title: "কুপন" };
type C = { id: number; code: string; type: string; value: number; min_order: number; max_discount: number | null; usage_limit: number | null; per_phone_limit: number | null; used: number; free_shipping: boolean; starts_at: string | null; ends_at: string | null; active: boolean };

export default async function Page() {
  await requireAdmin("marketing");
  const rows = await q<C>("SELECT * FROM coupons ORDER BY id DESC");
  return (
    <div className="space-y-4">
      <PageHead title="কুপন" icon={TicketPercent} />
      {[undefined, ...rows].map((c) => (
        <Panel key={c?.id ?? "new"} title={c ? `${c.code} · ব্যবহার ${c.used}${c.usage_limit ? "/" + c.usage_limit : ""}` : "নতুন কুপন"}>
          <form action={saveCoupon} className="grid sm:grid-cols-6 gap-2 items-end text-sm">
            {c && <input type="hidden" name="id" value={c.id} />}
            <div><label className="label">কোড</label><input name="code" defaultValue={c?.code} className="input uppercase" required /></div>
            <div><label className="label">টাইপ</label><select name="type" defaultValue={c?.type ?? "fixed"} className="input"><option value="fixed">ফিক্সড ৳</option><option value="percent">পার্সেন্ট %</option></select></div>
            <div><label className="label">মান</label><input name="value" type="number" defaultValue={c?.value} className="input" required /></div>
            <div><label className="label">মিনিমাম অর্ডার</label><input name="min_order" type="number" defaultValue={c?.min_order ?? 0} className="input" /></div>
            <div><label className="label">সর্বোচ্চ ছাড়</label><input name="max_discount" type="number" defaultValue={c?.max_discount ?? ""} className="input" /></div>
            <div><label className="label">মোট ব্যবহার সীমা</label><input name="usage_limit" type="number" defaultValue={c?.usage_limit ?? ""} className="input" /></div>
            <div><label className="label">প্রতি ফোনে সীমা</label><input name="per_phone_limit" type="number" defaultValue={c?.per_phone_limit ?? ""} className="input" /></div>
            <div><label className="label">শুরু</label><input name="starts_at" type="datetime-local" defaultValue={toLocalInput(c?.starts_at)} className="input" /></div>
            <div><label className="label">শেষ</label><input name="ends_at" type="datetime-local" defaultValue={toLocalInput(c?.ends_at)} className="input" /></div>
            <label className="flex items-center gap-2 pb-2"><input type="checkbox" name="free_shipping" defaultChecked={c?.free_shipping} /> ফ্রি ডেলিভারি</label>
            <label className="flex items-center gap-2 pb-2"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> চালু</label>
            <Submit className="btn btn-brand py-2">{c ? "আপডেট" : "তৈরি করুন"}</Submit>
          </form>
          {c && <form action={deleteCoupon} className="mt-2"><input type="hidden" name="id" value={c.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
