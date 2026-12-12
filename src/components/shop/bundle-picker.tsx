"use client";
import { useState } from "react";
import Image from "next/image";
import { Minus, Plus, Check } from "lucide-react";
import { CheckoutForm } from "./checkout-form";
import type { CartItem } from "./cart";
import type { BundleProduct } from "@/lib/catalog";
import type { PublicSettings } from "@/lib/settings";
import { tk } from "@/lib/format";

export function BundlePicker({ bundle, products, zones, settings: s }: {
  bundle: { id: number; price: number; count: number; name: string };
  products: BundleProduct[];
  zones: { id: number; name: string; charge: number }[];
  settings: PublicSettings;
}) {
  const [pick, setPick] = useState<Record<number, number>>({});
  const chosen = Object.values(pick).reduce((a, b) => a + b, 0);
  const left = bundle.count - chosen;
  const change = (id: number, d: number) =>
    setPick((p) => {
      const n = Math.max(0, (p[id] ?? 0) + d);
      if (d > 0 && left <= 0) return p;
      const next = { ...p, [id]: n };
      if (!n) delete next[id];
      return next;
    });
  const items: CartItem[] = products
    .filter((p) => pick[p.id])
    .map((p) => ({ productId: p.id, name: p.name, slug: p.slug, image: p.image ?? undefined, price: 0, qty: pick[p.id] }));
  const worth = products.reduce((a, p) => a + (pick[p.id] ?? 0) * p.price, 0);

  return (
    <div className="space-y-6">
      <div className="sticky top-14 z-10 card px-4 py-3 flex items-center justify-between text-sm">
        <span>বাছাই করা হয়েছে <b>{chosen}/{bundle.count}</b>{left > 0 ? ` · আরও ${left}টি বাছাই করুন` : " · বক্স পূর্ণ ✓"}</span>
        {worth > bundle.price && <span className="text-emerald-700 font-semibold">সাশ্রয় {tk(worth - bundle.price)}</span>}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {products.map((p) => {
          const n = pick[p.id] ?? 0;
          const out = p.stock <= 0;
          return (
            <div key={p.id} className={`card overflow-hidden ${n ? "ring-2 ring-brand" : ""} ${out ? "opacity-50" : ""}`}>
              <div className="relative aspect-square bg-slate-100">
                {p.image && <Image src={p.image} alt={p.name} fill sizes="(max-width:640px) 50vw, 25vw" className="object-cover" />}
                {n > 0 && <span className="absolute top-2 right-2 rounded-full bg-brand text-white w-7 h-7 flex items-center justify-center text-sm font-bold"><Check size={16} /></span>}
              </div>
              <div className="p-3">
                <p className="text-sm line-clamp-2 min-h-10">{p.name}</p>
                <p className="text-xs text-slate-500 line-through">{tk(p.price)}</p>
                {out ? <p className="text-xs text-rose-600 mt-2">স্টক শেষ</p> : n === 0 ? (
                  <button type="button" disabled={left <= 0} onClick={() => change(p.id, 1)} className="btn btn-brand w-full mt-2 py-1.5 text-sm disabled:opacity-40">বক্সে নিন</button>
                ) : (
                  <div className="flex items-center justify-between mt-2">
                    <button type="button" aria-label="কমান" onClick={() => change(p.id, -1)} className="border rounded p-1"><Minus size={14} /></button>
                    <span className="font-bold">{n}</span>
                    <button type="button" aria-label="বাড়ান" disabled={left <= 0 || n >= p.stock} onClick={() => change(p.id, 1)} className="border rounded p-1 disabled:opacity-40"><Plus size={14} /></button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {left === 0 ? (
        <div>
          <h2 className="text-xl font-bold mb-3">অর্ডার করতে তথ্য দিন</h2>
          <CheckoutForm zones={zones} payments={s.payments} checkout={s.checkout} discounts={s.discounts} requireDistrict={s.requireDistrict} fixedItems={items} bundle={{ id: bundle.id, price: bundle.price }} sf={s.sf.checkout} />
        </div>
      ) : (
        <p className="text-center text-sm text-slate-500">বক্সে {bundle.count}টি পণ্য বাছাই করলে অর্ডার ফর্ম আসবে।</p>
      )}
    </div>
  );
}
