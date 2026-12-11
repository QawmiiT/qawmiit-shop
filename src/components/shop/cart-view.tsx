"use client";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "./cart";
import { tk } from "@/lib/format";

export function CartView() {
  const { items, subtotal, setQty, remove, ready } = useCart();
  if (!ready) return <div className="mx-auto max-w-4xl px-4 py-10" />;
  if (!items.length)
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-lg">আপনার কার্ট খালি।</p>
        <Link href="/products" className="btn btn-brand mt-4">কেনাকাটা করুন</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-4 py-6 grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 card divide-y divide-slate-100">
        <h1 className="text-xl font-bold p-4">শপিং কার্ট</h1>
        {items.map((i) => (
          <div key={`${i.productId}-${i.variantId}`} className="p-4 flex gap-3">
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-slate-100 shrink-0">
              {i.image && <Image src={i.image} alt={i.name} fill sizes="80px" className="object-cover" />}
            </div>
            <div className="flex-1 min-w-0">
              <Link href={`/product/${i.slug}`} className="font-medium line-clamp-2">{i.name}</Link>
              {i.variantName && <p className="text-xs text-slate-500">{i.variantName}</p>}
              <p className="text-brand font-semibold mt-1">{tk(i.price)}</p>
            </div>
            <div className="flex flex-col items-end justify-between">
              <button onClick={() => remove(i.productId, i.variantId)} aria-label="মুছুন" className="text-slate-400 hover:text-rose-600"><Trash2 size={18} /></button>
              <div className="flex items-center border rounded-lg">
                <button className="p-1.5" onClick={() => setQty(i.productId, i.variantId, i.qty - 1)} aria-label="কমান"><Minus size={14} /></button>
                <span className="w-8 text-center text-sm">{i.qty}</span>
                <button className="p-1.5" onClick={() => setQty(i.productId, i.variantId, i.qty + 1)} aria-label="বাড়ান"><Plus size={14} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="card p-5 h-fit space-y-3">
        <div className="flex justify-between"><span>সাবটোটাল</span><span className="font-semibold">{tk(subtotal)}</span></div>
        <p className="text-xs text-slate-500">ডেলিভারি চার্জ চেকআউটে যোগ হবে।</p>
        <Link href="/checkout" className="btn btn-brand w-full">চেকআউট করুন</Link>
      </div>
    </div>
  );
}
