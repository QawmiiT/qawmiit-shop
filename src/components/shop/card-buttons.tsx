"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./cart";
import { track } from "./tracking";

type P = { id: number; name: string; slug: string; price: number; image?: string; hasVariants: boolean; stock: number; kg?: number; free?: boolean; adv?: number };
export type CardBtn = { mode: string; cartText: string; buyText: string; cartBg: string; cartColor: string; buyBg: string; buyColor: string; full: boolean };

/** Add to cart / Buy now on product cards. Products with variants open the product page to pick one. */
export function CardButtons({ p, o }: { p: P; o: CardBtn }) {
  const cart = useCart();
  const router = useRouter();
  if (o.mode === "none") return null;
  const cls = "text-xs sm:text-sm font-semibold rounded py-2 px-2 text-center";
  const add = (go: boolean) => {
    if (p.hasVariants) return router.push(`/product/${p.slug}`);
    cart.add({ productId: p.id, variantId: null, name: p.name, slug: p.slug, image: p.image, price: p.price, qty: 1, kg: p.kg || undefined, free: p.free || undefined, adv: p.adv || undefined }, !go);
    track("AddToCart", { content_ids: [String(p.id)], content_name: p.name, content_type: "product", value: p.price, currency: "BDT" });
    if (go) router.push("/checkout");
  };
  if (p.stock <= 0) return <Link href={`/product/${p.slug}`} prefetch={false} className={`${cls} bg-slate-200 text-slate-600 ${o.full ? "w-full" : ""}`}>স্টক শেষ</Link>;
  return (
    <div className={`grid gap-1.5 ${o.mode === "both" && !o.full ? "grid-cols-2" : "grid-cols-1"}`}>
      {(o.mode === "both" || o.mode === "cart") && (
        <button type="button" onClick={() => add(false)} className={cls} style={{ background: o.cartBg, color: o.cartColor }}>{o.cartText}</button>
      )}
      {(o.mode === "both" || o.mode === "buy") && (
        <button type="button" onClick={() => add(true)} className={cls} style={{ background: o.buyBg, color: o.buyColor }}>{o.buyText}</button>
      )}
    </div>
  );
}
