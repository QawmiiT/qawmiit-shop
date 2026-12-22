"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { useCart } from "./cart";
import { track } from "./tracking";
import { tk } from "@/lib/format";
import { unitAdvance } from "@/lib/advance";

type V = { id: number; name: string; price: number | null; sale_price: number | null; stock: number };

export type BuyOpts = { cartText: string; buyText: string; cartBg: string; cartColor: string; buyBg: string; buyColor: string; round: number; sticky: boolean; full: boolean; defaultVariant: boolean };

export function AddToCart({
  product,
  variants,
  o,
}: {
  product: {
    id: number; name: string; slug: string; price: number; sale_price: number | null; stock: number; image?: string;
    /** kg per unit for "rate by weight" delivery; free = ships free. */
    kg?: number; free?: boolean; advType?: string | null; advValue?: number | null;
    /** untracked = stock not counted; pre = pre-order; out = marked out of stock. */
    untracked?: boolean; pre?: boolean; out?: boolean; preNote?: string | null; unit?: string | null;
  };
  variants: V[];
  o?: BuyOpts;
}) {
  const cart = useCart();
  const router = useRouter();
  const [vid, setVid] = useState<number | null>(o && !o.defaultVariant ? null : (variants.find((x) => x.stock > 0) ?? variants[0])?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.id === vid);
  const base = v?.price ?? product.price;
  // A variant without its own price uses the product's offer price (same rule as the server).
  const sale = v ? v.sale_price ?? (v.price ? null : product.sale_price) : product.sale_price;
  const price = sale && sale > 0 && sale < base ? sale : base;
  const rawStock = v ? v.stock : product.stock;
  const stock = product.out ? 0 : product.untracked || product.pre ? Math.max(rawStock, 9999) : rawStock;

  const payload = useMemo(
    () => ({ content_ids: [String(product.id)], content_name: product.name, content_type: "product", value: price, currency: "BDT" }),
    [product.id, product.name, price],
  );
  useEffect(() => {
    track("ViewContent", payload);
  }, [payload]);

  const needPick = variants.length > 0 && !vid;
  const add = (open = true) => {
    if (needPick) return false;
    cart.add({ productId: product.id, variantId: vid, name: product.name, variantName: v?.name, slug: product.slug, image: product.image, price, qty, kg: product.kg || undefined, free: product.free || undefined, adv: unitAdvance(product.advType, product.advValue, price) || undefined }, open);
    track("AddToCart", { ...payload, value: price * qty });
    return true;
  };
  const bs = (bg?: string, color?: string) => (o ? { background: bg, color, borderRadius: o.round, borderColor: o.buyBg } : undefined);

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-extrabold text-brand">{tk(price)}</span>
        {price < base && <span className="text-lg text-slate-500 line-through">{tk(base)}</span>}
      </div>
      {variants.length > 0 && (
        <div>
          <p className="label">ভ্যারিয়েন্ট বাছাই করুন</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setVid(x.id)}
                disabled={x.stock <= 0 && !product.untracked && !product.pre}
                className={`px-3 py-1.5 rounded-lg border text-sm ${vid === x.id ? "border-brand bg-brand text-white" : "border-slate-300 bg-white"} disabled:opacity-40 disabled:line-through`}
              >
                {x.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex items-center gap-3">
        <span className="label mb-0">পরিমাণ</span>
        <div className="flex items-center border border-slate-300 rounded-lg bg-white">
          <button type="button" className="p-2" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="কমান"><Minus size={16} /></button>
          <span className="w-10 text-center font-semibold">{qty}</span>
          <button type="button" className="p-2" onClick={() => setQty((q) => q + 1)} aria-label="বাড়ান"><Plus size={16} /></button>
        </div>
        <span className={`text-sm ${stock > 0 ? (product.pre ? "text-amber-700" : "text-emerald-700") : "text-rose-600"}`}>{product.pre ? "প্রি-অর্ডার" : stock > 0 ? "স্টকে আছে" : "স্টক শেষ"}{product.unit ? ` · প্রতি ${product.unit}` : ""}</span>
      </div>
      {unitAdvance(product.advType, product.advValue, price) > 0 && <p className="text-sm text-sky-800 bg-sky-50 rounded-lg px-3 py-2">এই পণ্যে অর্ডারের সময় প্রতি পিস {tk(unitAdvance(product.advType, product.advValue, price))} অগ্রিম দিতে হবে।</p>}
      {product.pre && product.preNote && <p className="text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2">{product.preNote}</p>}
      {needPick && <p className="text-sm text-amber-700">অর্ডার করতে একটি ভ্যারিয়েন্ট বাছাই করুন।</p>}
      <div className={`grid ${o?.full ? "grid-cols-1" : "grid-cols-2"} gap-3 ${o?.sticky ? "max-md:fixed max-md:bottom-[var(--bn,0px)] max-md:inset-x-0 max-md:z-40 max-md:bg-white max-md:p-3 max-md:border-t max-md:shadow-[0_-4px_12px_rgba(0,0,0,.06)]" : ""}`}>
        <button
          type="button"
          disabled={stock <= 0 || needPick}
          className="btn btn-ghost border"
          style={bs(o?.cartBg, o?.cartColor)}
          onClick={() => {
            if (!add()) return;
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
        >
          <ShoppingCart size={18} /> {added ? "যোগ হয়েছে ✓" : o?.cartText || "কার্টে যোগ করুন"}
        </button>
        <button
          type="button"
          disabled={stock <= 0 || needPick}
          className="btn btn-brand"
          style={bs(o?.buyBg, o?.buyColor)}
          onClick={() => {
            if (!add(false)) return;
            router.push("/checkout");
          }}
        >
          <Zap size={18} /> {o?.buyText || "এখনই অর্ডার করুন"}
        </button>
      </div>
    </div>
  );
}
