import Link from "next/link";
import { Boxes } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { tk } from "@/lib/format";
import { PageHead, Stat } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { quickStock } from "../../actions/catalog";

export const metadata = { title: "স্টক / ইনভেন্টরি" };

export default async function Page({ searchParams }: PageProps<"/admin/inventory">) {
  await requireAdmin("products");
  const low = (await searchParams).low === "1";
  const [rows, sum] = await Promise.all([
    q<{ id: number; name: string; price: number; sale_price: number | null; stock: number; low_stock_alert: number; variants: { id: number; name: string; stock: number }[] }>(
      `SELECT p.id, p.name, p.price, p.sale_price, p.stock, p.low_stock_alert,
        COALESCE((SELECT json_agg(json_build_object('id', v.id, 'name', v.name, 'stock', v.stock) ORDER BY v.id) FROM product_variants v WHERE v.product_id = p.id), '[]') variants
       FROM products p WHERE NOT p.is_digital ${low ? "AND p.stock <= p.low_stock_alert" : ""} ORDER BY p.stock, p.name LIMIT 500`,
    ),
    q<{ units: number; value: number; cost: number; low: number }>("SELECT COALESCE(sum(stock),0)::int units, COALESCE(sum(stock*price),0)::bigint::int value, COALESCE(sum(stock*COALESCE(cost_price,0)),0)::bigint::int cost, count(*) FILTER (WHERE stock <= low_stock_alert)::int low FROM products WHERE NOT is_digital AND active"),
  ]);
  const s = sum[0];
  return (
    <div>
      <PageHead title="স্টক / ইনভেন্টরি" icon={Boxes}>
        <Link href={low ? "?" : "?low=1"} className="btn btn-ghost">{low ? "সব দেখুন" : "শুধু লো স্টক"}</Link>
      </PageHead>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat label="মোট ইউনিট" value={s.units} />
        <Stat label="স্টক ভ্যালু (বিক্রয় মূল্যে)" value={tk(s.value)} />
        <Stat label="স্টক ভ্যালু (ক্রয় মূল্যে)" value={tk(s.cost)} />
        <Stat label="লো স্টক প্রোডাক্ট" value={s.low} />
      </div>
      <div className="card overflow-x-auto">
        <table className="admin">
          <thead><tr><th>প্রোডাক্ট</th><th>স্টক / দাম আপডেট</th></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id} className={p.stock <= p.low_stock_alert ? "bg-rose-50/50" : ""}>
              <td><Link href={`/admin/products/${p.id}`} className="font-medium">{p.name}</Link></td>
              <td>
                {p.variants.length ? (
                  <div className="flex flex-wrap gap-2">{p.variants.map((v) => (
                    <form key={v.id} action={quickStock} className="flex items-center gap-1 text-xs">
                      <input type="hidden" name="variant_id" value={v.id} />{v.name}
                      <input name="stock" type="number" defaultValue={v.stock} className="input py-1 w-16" aria-label="স্টক" />
                      <Submit className="btn btn-ghost py-1 px-2 text-xs">✓</Submit>
                    </form>
                  ))}</div>
                ) : (
                  <form action={quickStock} className="flex items-center gap-1 text-xs">
                    <input type="hidden" name="id" value={p.id} />
                    স্টক <input name="stock" type="number" defaultValue={p.stock} className="input py-1 w-20" aria-label="স্টক" />
                    দাম <input name="price" type="number" defaultValue={p.price} className="input py-1 w-24" aria-label="দাম" />
                    অফার <input name="sale_price" type="number" defaultValue={p.sale_price ?? ""} className="input py-1 w-24" aria-label="অফার দাম" />
                    <Submit className="btn btn-ghost py-1 px-2 text-xs">✓</Submit>
                  </form>
                )}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
