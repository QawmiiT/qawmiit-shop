import { CatSlider } from "@/components/shop/cat-slider";
import { menuCategorySlugs } from "@/lib/menu";
import Link from "next/link";
import Image from "next/image";
import { Truck, ShieldCheck, RotateCcw, Zap } from "lucide-react";
import { getHomeData, getCategories, getHomeExtras, getLanding } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { ProductGrid } from "@/components/shop/product-card";
import { Countdown } from "@/components/shop/countdown";
import { LandingView } from "@/components/shop/landing-view";

export default async function Home() {
  const s = await getPublicSettings();
  const sf = sfReader(s.sf);
  const lpHome = sf.str("home", "landingHome");
  if (lpHome && (await getLanding(lpHome))) return <LandingView slug={lpHome} />;
  const H = (k: string) => sf.str("home", k);
  const order = H("order").split(",").map((x) => x.trim()).filter(Boolean);
  const slugs = H("byCategorySlugs").split(",").map((x) => x.trim()).filter(Boolean);
  const [{ banners, featured, latest, bestsellers, flash, hot, special }, cats, extras] = await Promise.all([
    getHomeData(),
    getCategories(),
    order.some((k) => ["bycategory", "brands", "blog"].includes(k)) ? getHomeExtras(slugs, sf.num("home", "productsLimit") || 10) : Promise.resolve({ byCategory: [], brands: [], posts: [] }),
  ]);
  const hero = banners.filter((b) => b.position === "hero");
  const promo = banners.filter((b) => b.position === "promo");
  const menuSlugs = menuCategorySlugs(sf.str("header", "menu"));
  const top = menuSlugs.length
    ? menuSlugs.map((slug) => cats.find((c) => c.slug === slug)).filter((c): c is (typeof cats)[number] => !!c)
    : cats.filter((c) => !c.parent_id);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: s.store.name,
    telephone: s.store.phone,
    address: s.store.address,
    url: process.env.NEXT_PUBLIC_SITE_URL,
  };
  const catLayout = H("catLayout");
  const round = catLayout.endsWith("round") ? "rounded-full" : "rounded-lg";
  const align = { left: "text-left", right: "text-right" }[H("catAlign")] ?? "text-center";

  const sections: Record<string, React.ReactNode> = {
    slider: hero.length > 0 ? (
      <section key="slider" className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none rounded-[var(--radius)]" aria-label="ব্যানার">
        {hero.map((b, i) => (
          <Link key={b.id} href={b.link || "/products"} className={`relative snap-start shrink-0 w-full bg-slate-200 ${sf.bool("home", "sliderFullHeight") ? "aspect-[16/9] sm:aspect-[16/7]" : "aspect-[16/7] sm:aspect-[16/5]"}`}>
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
      <section key="slider" className="rounded-[var(--radius)] bg-brand text-white p-8 sm:p-14">
        <h1 className="text-3xl sm:text-5xl font-extrabold">{s.store.name}</h1>
        <p className="mt-3 text-lg opacity-90">{s.store.tagline}</p>
        <Link href="/products" className="btn btn-accent mt-6">কেনাকাটা শুরু করুন</Link>
      </section>
    ),
    features: sf.bool("home", "features") && (
      <section key="features" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {([[Truck, "f1"], [ShieldCheck, "f2"], [RotateCcw, "f3"]] as const).map(([I, k]) =>
          H(`${k}Title`) ? (
            <div key={k} className="card p-3 sm:p-4 flex items-center gap-3">
              <I className="text-brand shrink-0" size={26} />
              <div>
                <p className="font-semibold text-sm">{H(`${k}Title`)}</p>
                <p className="text-xs text-slate-600">{H(`${k}Desc`)}</p>
              </div>
            </div>
          ) : null,
        )}
      </section>
    ),
    categories: top.length > 0 && (
      <section key="categories">
        <h2 className="text-xl font-bold mb-4">{H("catTitle") || "ক্যাটাগরি"}</h2>
        <CatSlider slider={catLayout.startsWith("slider") || top.length > 8}>
          {top.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className={`p-2 hover:text-brand ${align} ${catLayout.startsWith("slider") || top.length > 8 ? "w-24 sm:w-28 shrink-0 snap-start" : ""}`}>
              <div className={`relative aspect-square ${round} bg-slate-100 overflow-hidden border`}>
                {c.image && <Image src={c.image} alt="" fill sizes="120px" className="object-cover" />}
              </div>
              <p className="text-xs sm:text-sm font-medium mt-2 line-clamp-1">{c.name}</p>
            </Link>
          ))}
        </CatSlider>
      </section>
    ),
    flash: flash && (flash.products.length > 0 || flash.config?.banner) && (
      <section key="flash" className="card p-4 sm:p-6 border-rose-200 bg-rose-50/40">
        {flash.config?.banner && (
          <Link href={flash.config.link || "/products"} aria-label={flash.title} className="block relative aspect-[1400/550] rounded-[var(--radius)] overflow-hidden bg-slate-200 mb-4">
            <Image src={flash.config.banner} alt={flash.title} fill sizes="(max-width:1280px) 100vw, 1280px" className="object-cover" />
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-3 justify-between mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2"><Zap className="text-rose-600 fill-rose-600" size={22} /> {flash.title}</h2>
          <Countdown to={flash.ends_at} />
        </div>
        {flash.products.length > 0 && <ProductGrid items={flash.products} />}
      </section>
    ),
    offers: promo.length > 0 && (
      <section key="offers" className="grid sm:grid-cols-2 gap-4">
        {promo.slice(0, 4).map((b) => (
          <Link key={b.id} href={b.link || "/products"} aria-label={b.title || "অফার দেখুন"} className="relative aspect-[2/1] rounded-[var(--radius)] overflow-hidden bg-slate-200">
            <Image src={b.image} alt={b.title || "অফার ব্যানার"} fill sizes="(max-width:640px) 100vw, 50vw" className="object-cover" />
          </Link>
        ))}
      </section>
    ),
    hot: hot.length > 0 && <Block key="hot" title="🔥 হট ডিল" items={hot} href="/products" />,
    special: special.length > 0 && <Block key="special" title="✨ স্পেশাল ডিল" items={special} href="/products" />,
    featured: featured.length > 0 && <Block key="featured" title="বিশেষ পণ্য" items={featured} href="/products" />,
    bestsellers: bestsellers.length > 0 && <Block key="bestsellers" title="সর্বাধিক বিক্রিত" items={bestsellers} href="/products" />,
    latest: latest.length > 0 && <Block key="latest" title="নতুন পণ্য" items={latest} href="/products" />,
    bycategory: extras.byCategory.length > 0 && (
      <div key="bycategory" className="space-y-10">
        {extras.byCategory.map((c) => <Block key={c.id} title={c.name} items={c.products} href={`/category/${c.slug}`} />)}
      </div>
    ),
    custom: (H("customTitle") || H("customHtml") || H("customImage")) && (
      <section key="custom" className="card p-5 grid md:grid-cols-2 gap-5 items-center">
        {H("customImage") && (
          <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100">
            <Image src={H("customImage")} alt={H("customTitle") || s.store.name} fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
          </div>
        )}
        <div className={H("customImage") ? "" : "md:col-span-2"}>
          {H("customTitle") && <h2 className="text-xl font-bold mb-2">{H("customTitle")}</h2>}
          <p className="whitespace-pre-line text-slate-700">{H("customHtml")}</p>
        </div>
      </section>
    ),
    brands: extras.brands.length > 0 && (
      <section key="brands">
        <h2 className="text-xl font-bold mb-4">{H("brandsTitle") || "ব্র্যান্ড"}</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {extras.brands.map((b) => (
            <Link key={b.id} href={`/search?q=${encodeURIComponent(b.name)}`} prefetch={false} className="card p-3 grid place-items-center h-20">
              {b.logo ? <Image src={b.logo} alt={b.name} width={120} height={48} className="max-h-12 w-auto object-contain" /> : <span className="font-semibold text-sm">{b.name}</span>}
            </Link>
          ))}
        </div>
      </section>
    ),
    blog: extras.posts.length > 0 && (
      <section key="blog">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{H("blogTitle") || "ব্লগ"}</h2>
          <Link href="/blog" className="text-sm font-semibold text-brand">সব দেখুন →</Link>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {extras.posts.map((p) => (
            <Link key={p.id} href={`/blog/${p.slug}`} prefetch={false} className="card overflow-hidden">
              <div className="relative aspect-video bg-slate-100">{p.cover && <Image src={p.cover} alt={p.title} fill sizes="(max-width:640px) 100vw, 33vw" className="object-cover" />}</div>
              <p className="p-3 font-semibold line-clamp-2">{p.title}</p>
            </Link>
          ))}
        </div>
      </section>
    ),
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-4 space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {order.map((k) => sections[k] || null)}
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
