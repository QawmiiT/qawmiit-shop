import { Star } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { moderateReview } from "../../actions/catalog";

export const metadata = { title: "রিভিউ" };

export default async function Page() {
  await requireAdmin("products");
  const rows = await q<{ id: number; name: string; phone: string | null; rating: number; comment: string; approved: boolean; created_at: string; product: string }>(
    "SELECT r.*, p.name product FROM reviews r JOIN products p ON p.id=r.product_id ORDER BY r.approved, r.id DESC LIMIT 200",
  );
  return (
    <div>
      <PageHead title="রিভিউ" icon={Star} />
      <div className="card overflow-x-auto">
        {!rows.length ? <Empty /> : (
          <table className="admin"><thead><tr><th>প্রোডাক্ট</th><th>রিভিউ</th><th>স্ট্যাটাস</th><th></th></tr></thead><tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="text-xs">{r.product}</td>
                <td><p className="font-semibold text-sm">{r.name} <span className="text-amber-500">{"★".repeat(r.rating)}</span> <span className="text-xs text-slate-400">{r.phone} · {fmtDate(r.created_at)}</span></p><p className="text-sm">{r.comment}</p></td>
                <td>{r.approved ? "✅ প্রকাশিত" : "⏳ অপেক্ষমাণ"}</td>
                <td className="flex gap-1">
                  <form action={moderateReview}><input type="hidden" name="id" value={r.id} /><Submit className="btn btn-ghost py-1 text-xs">{r.approved ? "লুকান" : "অ্যাপ্রুভ"}</Submit></form>
                  <form action={moderateReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="delete" /><Submit className="btn btn-ghost py-1 text-xs text-rose-600">ডিলিট</Submit></form>
                </td>
              </tr>
            ))}
          </tbody></table>
        )}
      </div>
    </div>
  );
}
