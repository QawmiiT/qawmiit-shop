import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Star, Truck, Phone } from "lucide-react";
import { getProduct, getPopularSlugs } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { AddToCart } from "@/components/shop/add-to-cart";
import { ProductGrid } from "@/components/shop/product-card";
import { ReviewForm } from "@/components/shop/review-form";
import { effectivePrice, tk } from "@/lib/format";

export async function generateStaticParams() {
  return getPopularSlugs();
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = await getProduct(decodeURIComponent(slug));
  if (!d) return { title: "পণ্য পাওয়া যায়নি" };
  const p = d.product;
  return {
    title: p.seo_title || p.name,
    description: p.seo_desc || p.short_desc || undefined,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, images: p.images.slice(0, 1), type: "website" },
  };
}

export default function ProductPage(props: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><div className="grid md:grid-cols-2 gap-8"><div className="aspect-square card animate-pulse" /><div className="space-y-3"><div className="h-8 bg-slate-200 rounded w-3/4" /><div className="h-6 bg-slate-200 rounded w-1/3" /></div></div></div>}>
      <ProductDetails {...props} />
    </Suspense>
  );
}

async function ProductDetails({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const [d, s] = await Promise.all([getProduct(decodeURIComponent(slug)), getPublicSettings()]);
  if (!d) notFound();
  const { product: p, variants, reviews, related } = d;
  const price = effectivePrice(p);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.images,
    description: p.short_desc || p.seo_desc || p.name,
    sku: p.sku || String(p.id),
    brand: p.brand_name ? { "@type": "Brand", name: p.brand_name } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    aggregateRating: p.rating && p.review_count ? { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.review_count } : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-sm text-slate-500 mb-4" aria-label="Breadcrumb">
        <Link href="/">হোম</Link>
        {p.category_slug && <> / <Link href={`/category/${p.category_slug}`}>{p.category_name}</Link></>}
        {" / "}<span className="text-slate-700">{p.name}</span>
      </nav>
      <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
        <div>
          <div className="relative aspect-square card overflow-hidden">
            {p.images[0] && <Image src={p.images[0]} alt={p.name} fill preload fetchPriority="high" sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />}
          </div>
          {p.images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto scrollbar-none">
              {p.images.slice(1, 8).map((src, i) => (
                <a key={i} href={src} target="_blank" className="relative w-20 h-20 shrink-0 card overflow-hidden">
                  <Image src={src} alt={`${p.name} ${i + 2}`} fill sizes="80px" className="object-cover" />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{p.name}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
              {p.rating ? <span className="flex items-center gap-1"><Star size={14} className="fill-amber-400 text-amber-400" /> {p.rating} ({p.review_count})</span> : null}
              {p.sku && <span>SKU: {p.sku}</span>}
              {p.brand_name && <span>ব্র্যান্ড: {p.brand_name}</span>}
            </div>
          </div>
          {p.short_desc && <p className="text-slate-700 whitespace-pre-line">{p.short_desc}</p>}
          <AddToCart product={{ id: p.id, name: p.name, slug: p.slug, price: p.price, sale_price: p.sale_price, stock: p.stock, image: p.images[0] }} variants={variants} />
          <div className="card p-4 text-sm space-y-2">
            <p className="flex items-center gap-2"><Truck size={18} className="text-brand" /> {p.free_shipping ? "ফ্রি ডেলিভারি" : "সারা দেশে হোম ডেলিভারি"}</p>
            <p className="flex items-center gap-2"><Phone size={18} className="text-brand" /> ফোনে অর্ডার: <a className="font-semibold" href={`tel:${s.store.phone}`}>{s.store.phone}</a></p>
          </div>
        </div>
      </div>

      {(p.description || p.video_url) && (
        <section className="card p-5 mt-8">
          <h2 className="text-lg font-bold mb-3">পণ্যের বিবরণ</h2>
          {p.description && <div className="prose-shop whitespace-pre-line">{p.description}</div>}
          {p.video_url && <VideoEmbed url={p.video_url} />}
        </section>
      )}

      <section className="card p-5 mt-6">
        <h2 className="text-lg font-bold mb-3">রিভিউ ({reviews.length})</h2>
        {reviews.length === 0 && <p className="text-slate-500 text-sm">এখনো কোনো রিভিউ নেই।</p>}
        <ul className="divide-y divide-slate-100">
          {reviews.map((r) => (
            <li key={r.id} className="py-3">
              <p className="font-semibold text-sm">{r.name} <span className="text-amber-500">{"★".repeat(r.rating)}</span></p>
              <p className="text-sm text-slate-700 mt-1">{r.comment}</p>
            </li>
          ))}
        </ul>
        <ReviewForm productId={p.id} />
      </section>

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold mb-4">সম্পর্কিত পণ্য</h2>
          <ProductGrid items={related} />
        </section>
      )}
      <p className="sr-only">{tk(price)}</p>
    </div>
  );
}

function VideoEmbed({ url }: { url: string }) {
  const yt = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];
  if (!yt) return <a href={url} className="text-brand underline" target="_blank" rel="noopener">ভিডিও দেখুন</a>;
  return (
    <div className="mt-4 aspect-video">
      <iframe className="w-full h-full rounded-lg" src={`https://www.youtube-nocookie.com/embed/${yt}`} title="Product video" loading="lazy" allowFullScreen />
    </div>
  );
}
