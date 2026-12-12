import { UserCog } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { PERMISSIONS } from "@/components/admin/nav";
import { saveEmployee, deleteEmployee } from "../../actions/misc";

export const metadata = { title: "এমপ্লয়ী" };
type A = { id: number; name: string; phone: string; email: string | null; role: string; permissions: string[]; active: boolean; last_login_at: string | null };

export default async function Page() {
  await requireAdmin("employees");
  const rows = await q<A>("SELECT * FROM admins ORDER BY active DESC, id");
  return (
    <div className="space-y-4">
      <PageHead title="এমপ্লয়ী ম্যানেজমেন্ট" icon={UserCog} />
      <p className="text-sm text-slate-600">Owner ও Manager সব দেখতে পারে। Staff শুধু টিক দেওয়া মডিউলগুলো দেখবে। পারফরম্যান্স দেখুন রিপোর্ট পেজে।</p>
      {[undefined, ...rows].map((a) => (
        <Panel key={a?.id ?? "new"} title={a ? `${a.name}${a.last_login_at ? ` · শেষ লগইন ${fmtDate(a.last_login_at)}` : ""}` : "নতুন এমপ্লয়ী"}>
          <form action={saveEmployee} className="grid sm:grid-cols-5 gap-2 text-sm items-end">
            {a && <input type="hidden" name="id" value={a.id} />}
            <div><label className="label">নাম</label><input name="name" defaultValue={a?.name} className="input" required /></div>
            <div><label className="label">মোবাইল (লগইন)</label><input name="phone" defaultValue={a?.phone} className="input" required /></div>
            <div><label className="label">ইমেইল</label><input name="email" defaultValue={a?.email ?? ""} className="input" /></div>
            <div><label className="label">রোল</label><select name="role" defaultValue={a?.role ?? "staff"} className="input"><option value="staff">Staff</option><option value="manager">Manager</option><option value="owner">Owner</option></select></div>
            <div><label className="label">{a ? "নতুন পাসওয়ার্ড" : "পাসওয়ার্ড"}</label><input name="password" type="password" className="input" required={!a} autoComplete="new-password" /></div>
            <div className="sm:col-span-5 flex flex-wrap gap-3">
              {PERMISSIONS.map(([k, l]) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name="permissions" value={k} defaultChecked={a?.permissions.includes(k)} /> {l}</label>)}
            </div>
            <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={a?.active ?? true} /> একটিভ</label>
            <Submit className="btn btn-brand py-2">{a ? "আপডেট" : "যোগ করুন"}</Submit>
          </form>
          {a && a.role !== "owner" && a.active && <form action={deleteEmployee} className="mt-2"><input type="hidden" name="id" value={a.id} /><Submit className="text-xs text-rose-600" confirm="নিষ্ক্রিয় করবেন?">নিষ্ক্রিয় করুন</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
