import { CatSlider } from "@/components/shop/cat-slider";
import { menuCategorySlugs } from "@/lib/menu";
import Link from "next/link";
import Image from "next/image";
import { Truck, ShieldCheck, RotateCcw, Zap, Banknote, Phone, PackageSearch, Gift, Star } from "lucide-react";
import { getHomeData, getCategories, getHomeExtras, getLanding, getRail, getHomeReviews } from "@/lib/catalog";
import { homeBlocks, type HomeBlock } from "@/lib/home-blocks";
import { ContactForm } from "@/components/shop/contact-form";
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
  const blocks = homeBlocks(sf).filter((b) => !b.hidden);
  const needExtras = blocks.some((b) => b.type === "brands" || b.type === "blog" || (b.type === "products" && b.source === "category" && !b.category));
  const [{ banners, flash }, cats, extras, reviews] = await Promise.all([
    getHomeData(),
    getCategories(),
    needExtras ? getHomeExtras([], sf.num("home", "productsLimit") || 10) : Promise.resolve({ byCategory: [], brands: [], posts: [] }),
    blocks.some((b) => b.type === "reviews") ? getHomeReviews() : Promise.resolve([]),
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
  const align = { left: "text-left", right: "text-right" }[sf.str("home", "catAlign")] ?? "text-center";
  const ICON: Record<string, typeof Truck> = { truck: Truck, shield: ShieldCheck, return: RotateCcw, cash: Banknote, phone: Phone, track: PackageSearch, gift: Gift, star: Star };

  const render = (b: HomeBlock, idx: number): React.ReactNode => {
   switch (b.type) {
    case "slider": return hero.length > 0 ? (
      <section key={b.id} className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none rounded-[var(--radius)]" aria-label="ব্যানার">
        {hero.map((hb, i) => (
          <Link key={hb.id} href={hb.link || "/products"} className={`relative snap-start shrink-0 w-full bg-slate-200 ${b.full ? "aspect-[16/9] sm:aspect-[16/7]" : "aspect-[16/7] sm:aspect-[16/5]"}`}>
            <Image src={hb.image} alt={hb.title || s.store.name} fill sizes="(max-width: 1280px) 100vw, 1280px" preload={i === 0 && idx < 2} loading={i === 0 && idx < 2 ? "eager" : "lazy"} fetchPriority={i === 0 && idx < 2 ? "high" : "auto"} className="object-cover" />
            {hb.title && (
              <div className="absolute inset-0 bg-gradient-to-r from-black/55 to-transparent flex flex-col justify-center p-6 sm:p-12 text-white">
                <h2 className="text-2xl sm:text-4xl font-extrabold max-w-md">{hb.title}</h2>
                {hb.subtitle && <p className="mt-2 max-w-md sm:text-lg">{hb.subtitle}</p>}
              </div>
            )}
          </Link>
        ))}
      </section>
    ) : (
      <section key={b.id} className="rounded-[var(--radius)] bg-brand text-white p-8 sm:p-14">
        <h1 className="text-3xl sm:text-5xl font-extrabold">{s.store.name}</h1>
        <p className="mt-3 text-lg opacity-90">{s.store.tagline}</p>
        <Link href="/products" className="btn btn-accent mt-6">কেনাকাটা শুরু করুন</Link>
      </section>
    );
    case "iconbox": return b.items.length > 0 && (
      <section key={b.id} className={`grid grid-cols-2 ${b.items.length >= 4 ? "lg:grid-cols-4" : "sm:grid-cols-3"} gap-3`}>
        {b.items.map((it, k) => {
          const I = ICON[it.icon] ?? Truck;
          return (
            <div key={k} className="card p-3 sm:p-4 flex items-center gap-3">
              <I className="text-brand shrink-0" size={26} />
              <div>
                <p className="font-semibold text-sm">{it.title}</p>
                <p className="text-xs text-slate-600">{it.desc}</p>
              </div>
            </div>
          );
        })}
      </section>
    );
    case "categories": {
      const catLayout = b.layout;
      const round = catLayout.endsWith("round") ? "rounded-full" : "rounded-lg";
      return top.length > 0 && (
      <section key={b.id}>
        <h2 className="text-xl font-bold mb-4">{b.title || "ক্যাটাগরি"}</h2>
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
      );
    }
    case "flash": return flash && (flash.products.length > 0 || flash.config?.banner) && (
      <section key={b.id} className="card p-4 sm:p-6 border-rose-200 bg-rose-50/40">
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
    );
    case "promo": return promo.length > 0 && (
      <section key={b.id} className="grid sm:grid-cols-2 gap-4">
        {promo.slice(0, 4).map((pb) => (
          <Link key={pb.id} href={pb.link || "/products"} aria-label={pb.title || "অফার দেখুন"} className="relative aspect-[2/1] rounded-[var(--radius)] overflow-hidden bg-slate-200">
            <Image src={pb.image} alt={pb.title || "অফার ব্যানার"} fill sizes="(max-width:640px) 100vw, 50vw" className="object-cover" />
          </Link>
        ))}
      </section>
    );
    case "products":
      if (b.source === "category" && !b.category)
        return <div key={b.id} className="space-y-10">{extras.byCategory.map((c) => <Block key={c.id} title={c.name} items={c.products} href={`/category/${c.slug}`} />)}</div>;
      return <Rail key={b.id} b={b} />;
    case "banner": return b.image && (
      <section key={b.id} className={`grid gap-4 ${b.image2 ? "sm:grid-cols-2" : ""}`}>
        {[[b.image, b.link], [b.image2, b.link2]].filter(([im]) => im).map(([im, ln], k) => (
          <Link key={k} href={ln || "/products"} aria-label={b.alt || "ব্যানার"} className={`relative block ${b.image2 ? "aspect-[2/1]" : "aspect-[16/5]"} rounded-[var(--radius)] overflow-hidden bg-slate-200`}>
            <Image src={im!} alt={b.alt || s.store.name} fill sizes={b.image2 ? "(max-width:640px) 100vw, 50vw" : "(max-width:1280px) 100vw, 1280px"} className="object-cover" />
          </Link>
        ))}
      </section>
    );
    case "text": return (b.title || b.body || b.image) && (
      <section key={b.id} className="card p-5 grid md:grid-cols-2 gap-5 items-center">
        {b.image && (
          <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100">
            <Image src={b.image} alt={b.title || s.store.name} fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
          </div>
        )}
        <div className={b.image ? "" : "md:col-span-2"}>
          {b.title && <h2 className="text-xl font-bold mb-2">{b.title}</h2>}
          <p className="whitespace-pre-line text-slate-700">{b.body}</p>
        </div>
      </section>
    );
    case "reviews": return reviews.length > 0 && (
      <section key={b.id}>
        <h2 className="text-xl font-bold">{b.title}</h2>
        {b.subtitle && <p className="text-sm text-slate-500 mb-4">{b.subtitle}</p>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-3">
          {reviews.map((r) => (
            <figure key={r.id} className="card p-4">
              <p className="text-amber-500">{"★".repeat(r.rating)}</p>
              <blockquote className="text-sm mt-2 text-slate-700">“{r.comment}”</blockquote>
              <figcaption className="text-xs text-slate-500 mt-3"><b className="text-slate-700">{r.name}</b> · {r.product}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    );
    case "newsletter": return (
      <section key={b.id} className="rounded-[var(--radius)] bg-brand/10 p-6 sm:p-10 grid md:grid-cols-2 gap-4 items-center">
        <div><h2 className="text-2xl font-bold">{b.title}</h2>{b.text && <p className="text-slate-600 mt-1">{b.text}</p>}</div>
        <ContactForm kind="newsletter" title="" />
      </section>
    );
    case "brands": return extras.brands.length > 0 && (
      <section key={b.id}>
        <h2 className="text-xl font-bold mb-4">{b.title || "ব্র্যান্ড"}</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {extras.brands.map((b) => (
            <Link key={b.id} href={`/search?q=${encodeURIComponent(b.name)}`} prefetch={false} className="card p-3 grid place-items-center h-20">
              {b.logo ? <Image src={b.logo} alt={b.name} width={120} height={48} className="max-h-12 w-auto object-contain" /> : <span className="font-semibold text-sm">{b.name}</span>}
            </Link>
          ))}
        </div>
      </section>
    );
    case "blog": return extras.posts.length > 0 && (
      <section key={b.id}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{b.title || "ব্লগ"}</h2>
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
    );
    default: return null;
   }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-4 space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {blocks.map((b, i) => render(b, i) || null)}
    </div>
  );
}

async function Rail({ b }: { b: Extract<HomeBlock, { type: "products" }> }) {
  const r = await getRail(b.source, b.category ?? "", b.limit);
  if (!r.products.length) return null;
  return (
    <section>
      <div className="flex items-end justify-between mb-4 gap-3">
        <div>
          <h2 className="text-xl font-bold">{b.title || r.name}</h2>
          {b.subtitle && <p className="text-sm text-slate-500">{b.subtitle}</p>}
        </div>
        <Link href={r.href} className="text-sm font-semibold text-brand shrink-0">সব দেখুন →</Link>
      </div>
      <ProductGrid items={r.products} slider={b.layout === "slider"} />
    </section>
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
