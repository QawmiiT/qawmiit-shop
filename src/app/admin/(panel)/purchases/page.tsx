import Link from "next/link";
import { Printer } from "lucide-react";
import { Truck as TruckIcon, ClipboardList } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { productsForPicker } from "@/lib/admin-data";
import { tk } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { PurchaseBuilder } from "@/components/admin/purchase-builder";
import { savePurchase, payPurchase } from "../../actions/extra";

export const metadata = { title: "পারচেজ (স্টক ইন)" };

export default async function Page({ searchParams }: PageProps<"/admin/purchases">) {
  await requireAdmin("products");
  const saved = (await searchParams).saved;
  const [suppliers, picker, costs, rows] = await Promise.all([
    q<{ id: number; name: string }>("SELECT id, name FROM suppliers ORDER BY name"),
    productsForPicker(),
    q<{ id: number; cost_price: number | null }>("SELECT id, cost_price FROM products"),
    q<{ id: number; ref: string | null; total: number; paid: number; date: string; supplier: string | null; items: string }>(
      `SELECT p.id, p.ref, p.total, p.paid, DATE_FORMAT(p.date,'%d %b %Y') date, s.name supplier,
        (SELECT GROUP_CONCAT(pr.name || ' x' || i.qty SEPARATOR ', ') FROM purchase_items i LEFT JOIN products pr ON pr.id=i.product_id WHERE i.purchase_id=p.id) items
       FROM purchases p LEFT JOIN suppliers s ON s.id=p.supplier_id ORDER BY p.id DESC LIMIT 100`,
    ),
  ]);
  const products = picker.map((p) => ({ ...p, cost: costs.find((c) => c.id === p.id)?.cost_price ?? null }));
  return (
    <div className="space-y-4">
      <PageHead title="পারচেজ (স্টক ইন)" icon={ClipboardList} />
      {saved && <p className="card p-3 bg-emerald-50 text-emerald-800 text-sm">✓ পারচেজ সেভ হয়েছে, স্টক বেড়েছে।</p>}
      <Panel title="নতুন পারচেজ">
        <form action={savePurchase} className="space-y-3 text-sm">
          <div className="grid sm:grid-cols-4 gap-2">
            <div><label className="label">সাপ্লায়ার</label><select name="supplier_id" className="input"><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            <div><label className="label">রেফারেন্স/চালান নং</label><input name="ref" className="input" /></div>
            <div><label className="label">তারিখ</label><input name="date" type="date" className="input" /></div>
            <div><label className="label">পরিশোধ করেছেন ৳</label><input name="paid" type="number" className="input" defaultValue={0} /></div>
          </div>
          <PurchaseBuilder products={products} />
          <input name="note" className="input" placeholder="নোট" aria-label="নোট" />
          <Submit className="btn btn-brand"><TruckIcon size={16} /> পারচেজ সেভ ও স্টক আপডেট</Submit>
        </form>
      </Panel>
      <Panel title="পারচেজ হিস্টোরি">
        <table className="admin"><thead><tr><th>#</th><th>তারিখ</th><th>সাপ্লায়ার</th><th>পণ্য</th><th>মোট</th><th>বাকি</th><th></th></tr></thead><tbody>
          {rows.map((r) => (
            <tr key={r.id}><td>{r.id}{r.ref && <p className="text-xs text-slate-500">{r.ref}</p>}</td><td className="text-xs">{r.date}</td><td>{r.supplier ?? "—"}</td><td className="text-xs max-w-64">{r.items}</td><td>{tk(r.total)}</td><td className={r.total > r.paid ? "text-rose-600" : ""}>{tk(r.total - r.paid)}</td>
              <td className="flex gap-1"><Link href={`/admin/purchases/print?id=${r.id}`} className="btn btn-ghost py-1 text-xs" title="ভাউচার প্রিন্ট"><Printer size={14} /> ভাউচার</Link>{r.total > r.paid && <form action={payPurchase} className="flex gap-1"><input type="hidden" name="id" value={r.id} /><input name="amount" type="number" className="input py-1 w-24 text-xs" placeholder="৳" aria-label="পরিশোধ" /><Submit className="btn btn-ghost py-1 text-xs">পরিশোধ</Submit></form>}</td></tr>
          ))}
        </tbody></table>
      </Panel>
    </div>
  );
}
