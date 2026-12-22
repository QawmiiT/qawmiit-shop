import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { tk, effectivePrice } from "@/lib/format";
import type { Product } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { sfReader, type SfReader } from "@/lib/storefront";
import { CardButtons, type CardBtn } from "./card-buttons";
import { unitAdvance } from "@/lib/advance";

/** Stock the shopper can buy: unlimited for pre-order / untracked, 0 when marked out of stock. */
function sellable(p: Product) {
  if (p.availability === "out_of_stock") return 0;
  if (p.availability === "pre_order" || p.availability === "in_stock" || p.is_digital || (p.track_inventory != null && !Number(p.track_inventory))) return Math.max(p.stock, 9999);
  return p.stock;
}

export type CardOpts = {
  ratio: string; freeShipTag: boolean; discountPct: boolean; rating: boolean; maxPrice: boolean; sku: boolean; sold: boolean;
  freeShipBg: string; offBg: string; btn: CardBtn;
};

export function cardOpts(sf: SfReader): CardOpts {
  return {
    ratio: sf.str("list", "ratio") || "1/1",
    freeShipTag: sf.bool("card", "freeShipTag"),
    discountPct: sf.bool("card", "discountPct"),
    rating: sf.bool("card", "rating"),
    maxPrice: sf.bool("card", "maxPrice"),
    sku: sf.bool("card", "sku"),
    sold: sf.bool("card", "sold"),
    freeShipBg: sf.str("card", "freeShipBg"),
    offBg: sf.str("card", "offBg"),
    btn: {
      mode: sf.str("card", "buttons"), cartText: sf.str("card", "cartText"), buyText: sf.str("card", "buyText"),
      cartBg: sf.str("card", "cartBg"), cartColor: sf.str("card", "cartColor"), buyBg: sf.str("card", "buyBg"), buyColor: sf.str("card", "buyColor"),
      full: sf.bool("card", "fullBlock"),
    },
  };
}

/** Responsive column classes for the grid (Storefront Builder › Products). */
export function gridCols(sf: SfReader) {
  const c = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n || min));
  const m = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" }[c(sf.num("list", "colsMobile"), 1, 3)];
  const t = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" }[c(sf.num("list", "colsTablet"), 2, 4)];
  const d = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" }[c(sf.num("list", "colsDesktop"), 3, 6)];
  return `grid ${m} ${t} ${d} gap-3 sm:gap-4`;
}

export function ProductCard({ p, priority = false, o }: { p: Product; priority?: boolean; o: CardOpts }) {
  const price = effectivePrice(p);
  const off = price < p.price ? Math.round(((p.price - price) / p.price) * 100) : 0;
  return (
    <div className="card overflow-hidden group flex flex-col hover:shadow-md transition-shadow">
      <Link href={`/product/${p.slug}`} prefetch={false} className="flex flex-col flex-1">
        <div className="relative bg-slate-100" style={{ aspectRatio: o.ratio }}>
          {p.images?.[0] && (
            <Image
              src={p.images[0]}
              alt={p.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
            />
          )}
          {o.discountPct && off > 0 && <span className="absolute top-2 left-2 rounded text-white text-xs font-bold px-2 py-0.5" style={{ background: o.offBg }}>-{off}%</span>}
          {o.freeShipTag && p.free_shipping && <span className="absolute top-2 right-2 rounded text-white text-[10px] font-bold px-1.5 py-0.5" style={{ background: o.freeShipBg }}>ফ্রি ডেলিভারি</span>}
          {(p.hot_deal || p.special_deal) && <span className="absolute top-2 right-2 bg-amber-500 text-white text-[10px] font-bold rounded px-1.5 py-0.5">{p.hot_deal ? "HOT" : "SPECIAL"}</span>}
          {sellable(p) <= 0 && <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-xs text-center py-1">স্টক শেষ</span>}
        </div>
        <div className="p-3 pb-2 flex flex-col gap-1 flex-1">
          <p className="text-sm font-medium line-clamp-2 min-h-10 text-center">{p.name}</p>
          {o.sku && p.sku && <p className="text-[11px] text-slate-500 text-center">SKU: {p.sku}</p>}
          <div className="mt-auto flex items-baseline justify-center gap-2">
            <span className="text-brand font-bold">{tk(price)}</span>
            {o.maxPrice && off > 0 && <span className="text-xs text-slate-500 line-through">{tk(p.price)}</span>}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            {o.rating && p.rating ? (
              <span className="flex items-center gap-1"><Star size={12} className="fill-amber-400 text-amber-400" /> {p.rating}</span>
            ) : <span />}
            {o.sold && p.sold > 0 && <span>{p.sold} বিক্রি</span>}
          </div>
        </div>
      </Link>
      {o.btn.mode !== "none" && (
        <div className="px-3 pb-3">
          <CardButtons p={{ id: p.id, name: p.name, slug: p.slug, price, image: p.images?.[0], hasVariants: !!Number(p.has_variants), stock: sellable(p), kg: p.delivery_type === "weight" ? Number(p.weight ?? 0) : 0, free: !!p.free_shipping || p.delivery_type === "free", adv: unitAdvance(p.advance_type, p.advance_value, price) }} o={o.btn} />
        </div>
      )}
    </div>
  );
}

export async function ProductGrid({ items, priorityCount = 0, slider = false }: { items: Product[]; priorityCount?: number; slider?: boolean }) {
  const sf = sfReader((await getPublicSettings()).sf);
  const o = cardOpts(sf);
  if (slider)
    return (
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-none pb-1">
        {items.map((p, i) => (
          <div key={p.id} className="w-[46%] sm:w-[30%] lg:w-[19%] shrink-0 snap-start"><ProductCard p={p} priority={i < priorityCount} o={o} /></div>
        ))}
      </div>
    );
  return (
    <div className={gridCols(sf)}>
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} o={o} />
      ))}
    </div>
  );
}
