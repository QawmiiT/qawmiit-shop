import Link from "next/link";
import Image from "next/image";
import { Truck, ShieldCheck, RotateCcw, Headphones, Zap } from "lucide-react";
import { getHomeData, getCategories } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { ProductGrid } from "@/components/shop/product-card";
import { Countdown } from "@/components/shop/countdown";

export default async function Home() {
  const [{ banners, featured, latest, bestsellers, flash }, cats, s] = await Promise.all([getHomeData(), getCategories(), getPublicSettings()]);
  const hero = banners.filter((b) => b.position === "hero");
  const promo = banners.filter((b) => b.position === "promo");
  const top = cats.filter((c) => !c.parent_id);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: s.store.name,
    telephone: s.store.phone,
    address: s.store.address,
    url: process.env.NEXT_PUBLIC_SITE_URL,
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-4 space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {hero.length > 0 ? (
        <section className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none rounded-[var(--radius)]" aria-label="ব্যানার">
          {hero.map((b, i) => (
            <Link key={b.id} href={b.link || "/products"} className="relative snap-start shrink-0 w-full aspect-[16/7] sm:aspect-[16/5] bg-slate-200">
              <Image src={b.image} alt={b.title || s.store.name} fill sizes="(max-width: 1280px) 100vw, 1280px" preload={i === 0} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} className="object-cover" />
              {b.title && (
                <div className="absolute inset-0 bg-gradient-to-r from-black/55 to-transparent flex flex-col justify-center p-6 sm:p-12 text-white">
                  <h2 className="text-2xl sm:text-4xl font-extrabold max-w-md">{b.title}</h2>
                  {b.subtitle && <p className="mt-2 max-w-md sm:text-lg">{b.subtitle}</p>}
                </div>
              )}
            </Link>
          ))}
        </section>
      ) : (
        <section className="rounded-[var(--radius)] bg-brand text-white p-8 sm:p-14">
          <h1 className="text-3xl sm:text-5xl font-extrabold">{s.store.name}</h1>
          <p className="mt-3 text-lg opacity-90">{s.store.tagline}</p>
          <Link href="/products" className="btn btn-accent mt-6">কেনাকাটা শুরু করুন</Link>
        </section>
      )}

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          [Truck, "দ্রুত ডেলিভারি", "সারা দেশে"],
          [ShieldCheck, "ক্যাশ অন ডেলিভারি", "পণ্য হাতে পেয়ে টাকা"],
          [RotateCcw, "সহজ রিটার্ন", "৭ দিনের মধ্যে"],
          [Headphones, "কাস্টমার সাপোর্ট", s.store.phone],
        ].map(([Icon, t, d]) => {
          const I = Icon as typeof Truck;
          return (
            <div key={t as string} className="card p-3 sm:p-4 flex items-center gap-3">
              <I className="text-brand shrink-0" size={26} />
              <div>
                <p className="font-semibold text-sm">{t as string}</p>
                <p className="text-xs text-slate-500">{d as string}</p>
              </div>
            </div>
          );
        })}
      </section>

      {top.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-4">ক্যাটাগরি</h2>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3">
            {top.map((c) => (
              <Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className="card p-2 text-center hover:border-brand">
                <div className="relative aspect-square rounded-lg bg-slate-100 overflow-hidden">
                  {c.image && <Image src={c.image} alt="" fill sizes="120px" className="object-cover" />}
                </div>
                <p className="text-xs sm:text-sm font-medium mt-2 line-clamp-1">{c.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {flash && flash.products.length > 0 && (
        <section className="card p-4 sm:p-6 border-rose-200 bg-rose-50/40">
          <div className="flex flex-wrap items-center gap-3 justify-between mb-4">
            <h2 className="text-xl font-bold flex items-center gap-2"><Zap className="text-rose-600 fill-rose-600" size={22} /> {flash.title}</h2>
            <Countdown to={flash.ends_at} />
          </div>
          <ProductGrid items={flash.products} />
        </section>
      )}

      {featured.length > 0 && <Block title="বিশেষ পণ্য" items={featured} href="/products" />}
      {promo.length > 0 && (
        <section className="grid sm:grid-cols-2 gap-4">
          {promo.slice(0, 2).map((b) => (
            <Link key={b.id} href={b.link || "/products"} aria-label={b.title || "অফার দেখুন"} className="relative aspect-[2/1] rounded-[var(--radius)] overflow-hidden bg-slate-200">
              <Image src={b.image} alt={b.title || "অফার ব্যানার"} fill sizes="(max-width:640px) 100vw, 50vw" className="object-cover" />
            </Link>
          ))}
        </section>
      )}
      {bestsellers.length > 0 && <Block title="সর্বাধিক বিক্রিত" items={bestsellers} href="/products" />}
      {latest.length > 0 && <Block title="নতুন পণ্য" items={latest} href="/products" />}
    </div>
  );
}

function Block({ title, items, href }: { title: string; items: Parameters<typeof ProductGrid>[0]["items"]; href: string }) {
  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-brand">সব দেখুন →</Link>
      </div>
      <ProductGrid items={items} />
    </section>
  );
}
