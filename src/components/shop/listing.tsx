import type { Product } from "@/lib/catalog";
import { ProductCard, cardOpts, gridCols } from "./product-card";
import { getPublicSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { SortableGrid } from "./sortable-grid";

/**
 * Fully static listing: all products are rendered on the server (great for SEO and PageSpeed);
 * sorting and "load more" happen in the browser without a round trip.
 */
export async function Listing({ title, items, subs = [] }: { title: string; items: (Product & { created_ts: number })[]; subs?: { name: string; slug: string }[] }) {
  const sf = sfReader((await getPublicSettings()).sf);
  const o = cardOpts(sf);
  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-6">
      {items.length ? (
        <SortableGrid
          title={title}
          total={items.length}
          grid={gridCols(sf)}
          perPage={Number(sf.str("list", "perPage")) || 24}
          sortable={sf.bool("list", "sortBy")}
          showTitle={sf.bool("list", "categoryTitle")}
          filter={sf.bool("list", "filterSidebar")}
          subs={sf.bool("list", "subCategories") ? subs : []}
          meta={items.map((p) => ({ id: p.id, price: p.sale_price && p.sale_price < p.price ? p.sale_price : p.price, sold: p.sold, created: p.created_ts }))}
        >
          {items.map((p, i) => (
            <ProductCard key={p.id} p={p} priority={i < 2} o={o} />
          ))}
        </SortableGrid>
      ) : (
        <>
          <h1 className="text-2xl font-bold mb-5">{title}</h1>
          <p className="text-slate-500">কোনো পণ্য পাওয়া যায়নি।</p>
        </>
      )}
    </div>
  );
}

export function ListingSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="h-8 w-48 bg-slate-200 rounded mb-5" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => <div key={i} className="card aspect-[3/4] animate-pulse" />)}
      </div>
    </div>
  );
}
