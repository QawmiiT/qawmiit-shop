import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { tk, effectivePrice } from "@/lib/format";
import type { Product } from "@/lib/catalog";

export function ProductCard({ p, priority = false, showSold = true }: { p: Product; priority?: boolean; showSold?: boolean }) {
  const price = effectivePrice(p);
  const off = price < p.price ? Math.round(((p.price - price) / p.price) * 100) : 0;
  return (
    <Link href={`/product/${p.slug}`} prefetch={false} className="card overflow-hidden group flex flex-col hover:shadow-md transition-shadow">
      <div className="relative aspect-square bg-slate-100">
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
        {off > 0 && <span className="absolute top-2 left-2 rounded bg-rose-600 text-white text-xs font-bold px-2 py-0.5">-{off}%</span>}
        {p.stock <= 0 && <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-xs text-center py-1">স্টক শেষ</span>}
      </div>
      <div className="p-3 flex flex-col gap-1 flex-1">
        <p className="text-sm font-medium line-clamp-2 min-h-10">{p.name}</p>
        <div className="mt-auto flex items-baseline gap-2">
          <span className="text-brand font-bold">{tk(price)}</span>
          {off > 0 && <span className="text-xs text-slate-500 line-through">{tk(p.price)}</span>}
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500">
          {p.rating ? (
            <span className="flex items-center gap-1"><Star size={12} className="fill-amber-400 text-amber-400" /> {p.rating}</span>
          ) : <span />}
          {showSold && p.sold > 0 && <span>{p.sold} বিক্রি</span>}
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ items, priorityCount = 0 }: { items: Product[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
