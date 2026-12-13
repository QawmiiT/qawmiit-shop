import { UserCog } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { ImageInput } from "@/components/admin/image-input";
import { PERMISSIONS } from "@/components/admin/nav";
import { saveEmployee, deleteEmployee } from "../../actions/misc";

export const metadata = { title: "এমপ্লয়ী" };
type A = {
  id: number; name: string; phone: string; email: string | null; role: string; permissions: string[]; active: boolean; last_login_at: string | null;
  designation: string | null; photo: string | null; commission: number;
};

const ACTS = [["view", "দেখা"], ["add", "যোগ"], ["edit", "এডিট"], ["delete", "ডিলিট"]] as const;

/** Old style grants ("orders") mean full access to that module. */
const has = (perms: string[] | undefined, mod: string, act: string) => !!perms && (perms.includes(mod) || perms.includes(`${mod}:${act}`));

export default async function Page() {
  await requireAdmin("employees");
  const rows = await q<A>("SELECT * FROM admins ORDER BY active DESC, id");
  return (
    <div className="space-y-4">
      <PageHead title="এমপ্লয়ী ম্যানেজমেন্ট" icon={UserCog} />
      <p className="text-sm text-slate-600">Owner ও Manager সব করতে পারে। Staff শুধু টিক দেওয়া কাজগুলো করতে পারবে। কমিশন হিসাব হয় ডেলিভারড (Paid) অর্ডার থেকে, দেখুন Staff Reports পেজে।</p>
      {[undefined, ...rows].map((a) => (
        <Panel key={a?.id ?? "new"} title={a ? `${a.name}${a.designation ? ` (${a.designation})` : ""}${a.last_login_at ? ` · শেষ লগইন ${fmtDate(a.last_login_at)}` : ""}` : "নতুন এমপ্লয়ী"}>
          <form action={saveEmployee} className="grid sm:grid-cols-4 gap-2 text-sm items-end">
            {a && <input type="hidden" name="id" value={a.id} />}
            <div className="sm:row-span-2"><ImageInput name="photo" multiple={false} label="ছবি" defaultValue={a?.photo ? [a.photo] : []} /></div>
            <div><label className="label">নাম</label><input name="name" defaultValue={a?.name} className="input" required /></div>
            <div><label className="label">পদবি (Designation)</label><input name="designation" defaultValue={a?.designation ?? ""} className="input" placeholder="যেমন: Order Manager" /></div>
            <div><label className="label">মোবাইল (লগইন)</label><input name="phone" defaultValue={a?.phone} className="input" required /></div>
            <div><label className="label">ইমেইল</label><input name="email" defaultValue={a?.email ?? ""} className="input" /></div>
            <div><label className="label">রোল</label><select name="role" defaultValue={a?.role ?? "staff"} className="input"><option value="staff">Staff</option><option value="manager">Manager</option><option value="owner">Owner</option></select></div>
            <div><label className="label">কমিশন / অর্ডার ৳</label><input name="commission" type="number" min={0} defaultValue={a?.commission ?? 0} className="input" /></div>
            <div><label className="label">{a ? "নতুন পাসওয়ার্ড" : "পাসওয়ার্ড"}</label><input name="password" type="password" className="input" required={!a} autoComplete="new-password" /></div>
            <details className="sm:col-span-4 border rounded-lg p-2" open={!a}>
              <summary className="cursor-pointer font-semibold">পারমিশন (Staff এর জন্য)</summary>
              <div className="overflow-x-auto mt-2">
                <table className="admin text-xs">
                  <thead><tr><th>মডিউল</th>{ACTS.map(([k, l]) => <th key={k} className="text-center">{l}</th>)}</tr></thead>
                  <tbody>
                    {PERMISSIONS.map(([mod, l]) => (
                      <tr key={mod}>
                        <td>{l}</td>
                        {ACTS.map(([act]) => (
                          <td key={act} className="text-center">
                            <input type="checkbox" name="permissions" value={`${mod}:${act}`} defaultChecked={has(a?.permissions, mod, act)} aria-label={`${l} ${act}`} className="accent-teal-600" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
            <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={a?.active ?? true} /> একটিভ</label>
            <Submit className="btn btn-brand py-2">{a ? "আপডেট" : "যোগ করুন"}</Submit>
          </form>
          {a && a.role !== "owner" && a.active && <form action={deleteEmployee} className="mt-2"><input type="hidden" name="id" value={a.id} /><Submit className="text-xs text-rose-600" confirm="নিষ্ক্রিয় করবেন?">নিষ্ক্রিয় করুন</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
