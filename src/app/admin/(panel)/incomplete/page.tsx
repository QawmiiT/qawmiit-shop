import Link from "next/link";
import { ShoppingCart, Phone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate, tk } from "@/lib/format";
import { PageHead, Empty, Pager } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { incompleteAction, convertIncomplete } from "../../actions/orders";

export const metadata = { title: "ইনকমপ্লিট অর্ডার" };
const TABS = [["new", "নতুন"], ["called", "কল করা হয়েছে"], ["converted", "কনভার্টেড"], ["cancelled", "বাতিল"]];

export default async function Page({ searchParams }: PageProps<"/admin/incomplete">) {
  await requireAdmin("incomplete");
  const sp = await searchParams;
  const st = String(sp.status || "new");
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, zones, counts] = await Promise.all([
    q<{ id: number; name: string | null; phone: string; address: string | null; cart: { name: string; variantName?: string; qty: number }[]; total: number; status: string; note: string | null; updated_at: string; n: number }>(
      "SELECT *, count(*) OVER()::int n FROM incomplete_orders WHERE status = $1 ORDER BY updated_at DESC LIMIT 50 OFFSET $2",
      [st, (page - 1) * 50],
    ),
    q<{ id: number; name: string }>("SELECT id, name FROM shipping_zones WHERE active ORDER BY sort"),
    q<{ status: string; n: number }>("SELECT status, count(*)::int n FROM incomplete_orders GROUP BY status"),
  ]);
  return (
    <div>
      <PageHead title="ইনকমপ্লিট অর্ডার" icon={ShoppingCart} />
      <p className="text-sm text-slate-600 mb-3">যারা চেকআউটে ফোন নম্বর দিয়ে অর্ডার শেষ করেননি। কল করে অর্ডার কনফার্ম করুন।</p>
      <div className="flex gap-2 mb-3 text-sm">
        {TABS.map(([k, l]) => <Link key={k} href={`?status=${k}`} className={`px-3 py-1.5 rounded-full border ${st === k ? "bg-slate-900 text-white" : "bg-white"}`}>{l} ({counts.find((c) => c.status === k)?.n ?? 0})</Link>)}
      </div>
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin">
            <thead><tr><th>কাস্টমার</th><th>কার্ট</th><th>মোট</th><th>সময়</th><th>অ্যাকশন</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="min-w-44"><p className="font-medium">{r.name || "—"}</p><a href={`tel:${r.phone}`} className="text-brand text-sm flex items-center gap-1"><Phone size={12} /> {r.phone}</a><p className="text-xs text-slate-500">{r.address}</p>{r.note && <p className="text-xs bg-amber-50 rounded px-1 mt-1">{r.note}</p>}</td>
                  <td className="text-xs">{r.cart.map((c, i) => <p key={i}>{c.name}{c.variantName ? ` (${c.variantName})` : ""} x{c.qty}</p>)}</td>
                  <td>{tk(r.total)}</td>
                  <td className="text-xs whitespace-nowrap">{fmtDate(r.updated_at)}</td>
                  <td className="space-y-2 min-w-56">
                    {r.status !== "converted" && (
                      <form action={convertIncomplete} className="flex gap-1">
                        <input type="hidden" name="id" value={r.id} />
                        <select name="zoneId" className="input py-1 text-xs" aria-label="জোন">{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select>
                        <Submit className="btn btn-brand py-1 text-xs">অর্ডার বানান</Submit>
                      </form>
                    )}
                    <form action={incompleteAction} className="flex gap-1">
                      <input type="hidden" name="id" value={r.id} />
                      <input name="note" className="input py-1 text-xs" placeholder="নোট" aria-label="নোট" />
                      <select name="op" className="input py-1 text-xs w-auto" aria-label="স্ট্যাটাস"><option value="called">কল করা হয়েছে</option><option value="cancelled">বাতিল</option><option value="new">নতুন</option><option value="delete">ডিলিট</option></select>
                      <Submit className="btn btn-ghost py-1 text-xs">OK</Submit>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Pager page={page} pages={Math.ceil((rows[0]?.n ?? 0) / 50)} href={(p) => `?status=${st}&page=${p}`} />
    </div>
  );
}
