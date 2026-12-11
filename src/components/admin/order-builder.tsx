"use client";
import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Trash2, Printer } from "lucide-react";
import { adminCreateOrder } from "@/app/admin/actions/orders";
import { tk } from "@/lib/format";
import type { PickProduct } from "@/lib/admin-data";

type Line = { productId: number; variantId: number | null; name: string; price: number; qty: number };

export function OrderBuilder({ products, zones, mode }: { products: PickProduct[]; zones: { id: number; name: string; charge: number }[]; mode: "pos" | "manual" }) {
  const [term, setTerm] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [zoneId, setZoneId] = useState<number | null>(mode === "manual" ? zones[0]?.id ?? null : null);
  const [state, action, pending] = useActionState(adminCreateOrder, null);
  const found = useMemo(() => {
    const t = term.toLowerCase();
    return t ? products.filter((p) => p.name.toLowerCase().includes(t) || p.sku?.toLowerCase().includes(t)).slice(0, 12) : products.slice(0, 12);
  }, [term, products]);
  const add = (p: PickProduct, v?: PickProduct["variants"][number]) =>
    setLines((l) => {
      const ex = l.find((x) => x.productId === p.id && x.variantId === (v?.id ?? null));
      if (ex) return l.map((x) => (x === ex ? { ...x, qty: x.qty + 1 } : x));
      return [...l, { productId: p.id, variantId: v?.id ?? null, name: v ? `${p.name} (${v.name})` : p.name, price: v?.price ?? p.price, qty: 1 }];
    });
  const subtotal = lines.reduce((a, b) => a + b.price * b.qty, 0);
  const ship = mode === "pos" ? 0 : zones.find((z) => z.id === zoneId)?.charge ?? 0;

  if (state?.orderNo)
    return (
      <div className="card p-8 text-center">
        <p className="text-2xl font-bold text-emerald-700">অর্ডার #{state.orderNo} তৈরি হয়েছে</p>
        <div className="flex gap-3 justify-center mt-4">
          <Link className="btn btn-ghost" href={`/admin/orders?q=${state.orderNo}`}>অর্ডার দেখুন</Link>
          <Link className="btn btn-ghost" href={`/admin/invoices?no=${state.orderNo}`}><Printer size={16} /> প্রিন্ট</Link>
          <button className="btn btn-brand" onClick={() => location.reload()}>নতুন অর্ডার</button>
        </div>
      </div>
    );

  return (
    <div className="grid lg:grid-cols-5 gap-4">
      <div className="lg:col-span-3 card p-4">
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input className="input pl-9" placeholder="প্রোডাক্ট নাম / SKU" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="প্রোডাক্ট খুঁজুন" autoFocus />
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2">
          {found.map((p) => (
            <div key={p.id} className="border rounded-lg p-2 text-sm">
              <p className="font-medium line-clamp-2">{p.name}</p>
              <p className="text-xs text-slate-500">{tk(p.price)} · স্টক {p.stock}</p>
              {p.variants.length ? (
                <div className="flex flex-wrap gap-1 mt-2">{p.variants.map((v) => <button type="button" key={v.id} onClick={() => add(p, v)} disabled={v.stock <= 0} className="text-xs border rounded px-2 py-1 hover:bg-teal-50 disabled:opacity-40">{v.name}</button>)}</div>
              ) : (
                <button type="button" onClick={() => add(p)} className="btn btn-ghost py-1 text-xs mt-2 w-full">+ যোগ করুন</button>
              )}
            </div>
          ))}
        </div>
      </div>
      <form action={action} className="lg:col-span-2 card p-4 space-y-3 h-fit">
        <input type="hidden" name="source" value={mode} />
        <input type="hidden" name="items" value={JSON.stringify(lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: l.qty })))} />
        <input type="hidden" name="zoneId" value={zoneId ?? ""} />
        <ul className="divide-y text-sm">
          {lines.map((l, i) => (
            <li key={i} className="py-2 flex items-center gap-2">
              <span className="flex-1">{l.name}</span>
              <input type="number" min={1} value={l.qty} onChange={(e) => setLines((ls) => ls.map((x, k) => (k === i ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x)))} className="input w-16 py-1" aria-label="পরিমাণ" />
              <span className="w-20 text-right">{tk(l.price * l.qty)}</span>
              <button type="button" onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))} aria-label="মুছুন"><Trash2 size={16} className="text-rose-500" /></button>
            </li>
          ))}
          {!lines.length && <li className="py-6 text-center text-slate-400">বাম পাশ থেকে প্রোডাক্ট যোগ করুন</li>}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <input name="name" className="input" placeholder="কাস্টমারের নাম" required={mode === "manual"} aria-label="নাম" />
          <input name="phone" className="input" placeholder="মোবাইল" required aria-label="মোবাইল" />
        </div>
        {mode === "manual" && (
          <>
            <textarea name="address" className="input" rows={2} placeholder="ঠিকানা" required aria-label="ঠিকানা" />
            <select className="input" value={zoneId ?? ""} onChange={(e) => setZoneId(Number(e.target.value) || null)} aria-label="ডেলিভারি জোন">
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name} ({tk(z.charge)})</option>)}
            </select>
          </>
        )}
        <div className="grid grid-cols-2 gap-2">
          <select name="paymentMethod" className="input" aria-label="পেমেন্ট">
            {mode === "pos" ? <><option value="cod">ক্যাশ</option><option value="bkash_manual">বিকাশ</option><option value="nagad_manual">নগদ</option></> : <><option value="cod">COD</option><option value="bkash_manual">বিকাশ (অগ্রিম)</option></>}
          </select>
          <input name="coupon" className="input" placeholder="কুপন (ঐচ্ছিক)" aria-label="কুপন" />
        </div>
        <input name="note" className="input" placeholder="নোট" aria-label="নোট" />
        <div className="text-sm space-y-1 border-t pt-2">
          <p className="flex justify-between"><span>সাবটোটাল</span><span>{tk(subtotal)}</span></p>
          {mode === "manual" && <p className="flex justify-between"><span>ডেলিভারি</span><span>{tk(ship)}</span></p>}
          <p className="flex justify-between font-bold text-lg"><span>মোট</span><span>{tk(subtotal + ship)}</span></p>
        </div>
        {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
        <button className="btn btn-brand w-full" disabled={pending || !lines.length}>{pending ? "অপেক্ষা করুন..." : mode === "pos" ? "বিক্রি সম্পন্ন" : "অর্ডার তৈরি করুন"}</button>
      </form>
    </div>
  );
}
