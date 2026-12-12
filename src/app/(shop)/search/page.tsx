import { Suspense } from "react";
import { Search } from "lucide-react";
import { searchProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/shop/product-card";
import { ListingSkeleton } from "@/components/shop/listing";

export const metadata = { title: "খুঁজুন", robots: { index: false } };

export default function Page(props: PageProps<"/search">) {
  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-6">
      <form action="/search" className="flex max-w-xl mb-6">
        <label htmlFor="sq" className="sr-only">পণ্য খুঁজুন</label>
        <input id="sq" name="q" className="input rounded-r-none" placeholder="পণ্য খুঁজুন..." autoFocus />
        <button className="btn btn-brand rounded-l-none" aria-label="Search"><Search size={18} /></button>
      </form>
      <Suspense fallback={<ListingSkeleton />}>
        <Results {...props} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: PageProps<"/search">) {
  const term = String((await searchParams).q || "").trim();
  if (!term) return null;
  const items = await searchProducts(term.slice(0, 80));
  return (
    <>
      <h1 className="text-xl font-bold mb-4">&ldquo;{term}&rdquo; এর ফলাফল ({items.length})</h1>
      {items.length ? <ProductGrid items={items} /> : <p className="text-slate-500">কিছু পাওয়া যায়নি।</p>}
    </>
  );
}
