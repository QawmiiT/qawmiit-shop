"use client";
import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import type { PickProduct } from "@/lib/admin-data";
import { tk } from "@/lib/format";

type Line = { productId: number; variantId: number | null; name: string; qty: number; cost: number };

/** Client part of the purchase form: pick products, enter qty and unit cost. */
export function PurchaseBuilder({ products }: { products: (PickProduct & { cost: number | null })[] }) {
  const [term, setTerm] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const found = useMemo(() => (term ? products.filter((p) => p.name.toLowerCase().includes(term.toLowerCase()) || p.sku?.toLowerCase().includes(term.toLowerCase())).slice(0, 8) : []), [term, products]);
  const add = (p: PickProduct & { cost: number | null }, v?: PickProduct["variants"][number]) => {
    setLines((l) => [...l, { productId: p.id, variantId: v?.id ?? null, name: v ? `${p.name} (${v.name})` : p.name, qty: 1, cost: p.cost ?? 0 }]);
    setTerm("");
  };
  const set = (i: number, k: "qty" | "cost", v: number) => setLines((l) => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="space-y-2">
      <input type="hidden" name="items" value={JSON.stringify(lines)} />
      <input className="input" placeholder="প্রোডাক্ট খুঁজে যোগ করুন..." value={term} onChange={(e) => setTerm(e.target.value)} aria-label="প্রোডাক্ট খুঁজুন" />
      {found.length > 0 && (
        <div className="border rounded-lg divide-y bg-white">
          {found.map((p) => (
            <div key={p.id} className="p-2 text-sm flex flex-wrap gap-2 items-center">
              <span className="flex-1">{p.name}</span>
              {p.variants.length ? p.variants.map((v) => <button type="button" key={v.id} className="btn btn-ghost py-0.5 text-xs" onClick={() => add(p, v)}>{v.name}</button>) : <button type="button" className="btn btn-ghost py-0.5 text-xs" onClick={() => add(p)}>+ যোগ</button>}
            </div>
          ))}
        </div>
      )}
      <table className="admin">
        <thead><tr><th>প্রোডাক্ট</th><th>পরিমাণ</th><th>একক ক্রয় মূল্য</th><th>মোট</th><th></th></tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td>{l.name}</td>
              <td><input type="number" min={1} className="input py-1 w-20" value={l.qty} onChange={(e) => set(i, "qty", Number(e.target.value))} aria-label="পরিমাণ" /></td>
              <td><input type="number" min={0} className="input py-1 w-28" value={l.cost} onChange={(e) => set(i, "cost", Number(e.target.value))} aria-label="ক্রয় মূল্য" /></td>
              <td>{tk(l.qty * l.cost)}</td>
              <td><button type="button" onClick={() => setLines((x) => x.filter((_, j) => j !== i))} aria-label="মুছুন"><Trash2 size={16} className="text-rose-500" /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-right font-bold">মোট: {tk(lines.reduce((a, b) => a + b.qty * b.cost, 0))}</p>
    </div>
  );
}
