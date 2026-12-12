"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { useCart } from "./cart";
import { track } from "./tracking";
import { tk } from "@/lib/format";

type V = { id: number; name: string; price: number | null; sale_price: number | null; stock: number };

export function AddToCart({
  product,
  variants,
}: {
  product: { id: number; name: string; slug: string; price: number; sale_price: number | null; stock: number; image?: string };
  variants: V[];
}) {
  const cart = useCart();
  const router = useRouter();
  const [vid, setVid] = useState<number | null>(variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.id === vid);
  const base = v?.price ?? product.price;
  const sale = v ? v.sale_price : product.sale_price;
  const price = sale && sale > 0 && sale < base ? sale : base;
  const stock = v ? v.stock : product.stock;

  const payload = useMemo(
    () => ({ content_ids: [String(product.id)], content_name: product.name, content_type: "product", value: price, currency: "BDT" }),
    [product.id, product.name, price],
  );
  useEffect(() => {
    track("ViewContent", payload);
  }, [payload]);

  const add = () => {
    cart.add({ productId: product.id, variantId: vid, name: product.name, variantName: v?.name, slug: product.slug, image: product.image, price, qty });
    track("AddToCart", { ...payload, value: price * qty });
  };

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
                disabled={x.stock <= 0}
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
        <span className={`text-sm ${stock > 0 ? "text-emerald-700" : "text-rose-600"}`}>{stock > 0 ? "স্টকে আছে" : "স্টক শেষ"}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={stock <= 0}
          className="btn btn-ghost"
          onClick={() => {
            add();
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
        >
          <ShoppingCart size={18} /> {added ? "যোগ হয়েছে ✓" : "কার্টে যোগ করুন"}
        </button>
        <button
          type="button"
          disabled={stock <= 0}
          className="btn btn-brand"
          onClick={() => {
            add();
            router.push("/checkout");
          }}
        >
          <Zap size={18} /> এখনই অর্ডার করুন
        </button>
      </div>
    </div>
  );
}
