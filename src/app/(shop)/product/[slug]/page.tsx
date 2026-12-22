import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Star, Truck, Phone, MessageCircle, Share2, Gift } from "lucide-react";
import { sfReader } from "@/lib/storefront";
import { getProduct, getPopularSlugs, getSmartOffers, getQuestions } from "@/lib/catalog";
import { offerBadge } from "@/lib/offers";
import { getPublicSettings } from "@/lib/settings";
import { AddToCart } from "@/components/shop/add-to-cart";
import { ProductGrid } from "@/components/shop/product-card";
import { ReviewForm } from "@/components/shop/review-form";
import { QuestionForm } from "@/components/shop/question-form";
import { ScrollTop } from "@/components/shop/scroll-top";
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
  const [d, s, smartOffers] = await Promise.all([getProduct(decodeURIComponent(slug)), getPublicSettings(), getSmartOffers()]);
  if (!d) notFound();
  const { product: p, variants, reviews, related } = d;
  const questions = await getQuestions(p.id);
  const price = effectivePrice(p);
  const sf = sfReader(s.sf);
  const D = (k: string) => sf.str("details", k);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  const url = encodeURIComponent(`${site}/product/${p.slug}`);
  const shares = [
    ["shareFacebook", "Facebook", `https://www.facebook.com/sharer/sharer.php?u=${url}`],
    ["shareWhatsapp", "WhatsApp", `https://wa.me/?text=${url}`],
    ["shareTwitter", "Twitter", `https://twitter.com/intent/tweet?url=${url}`],
    ["shareLinkedin", "LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${url}`],
    ["shareEmail", "Email", `mailto:?subject=${encodeURIComponent(p.name)}&body=${url}`],
  ].filter(([k]) => sf.bool("details", k));
  const calls = [1, 2].map((n) => ({ text: D(`call${n}Text`), number: D(`call${n}Number`), bg: D(`call${n}Bg`) })).filter((c) => c.text && c.number);
  const wa = D("whatsappNumber").replace(/\D/g, "").replace(/^0/, "880");
  const pre = p.availability === "pre_order";
  const out = p.availability === "out_of_stock";
  const untracked = !p.track_inventory || p.is_digital || p.availability === "in_stock";
  const avail = pre ? "PreOrder" : out ? "OutOfStock" : p.availability === "in_stock" || untracked || p.stock > 0 ? "InStock" : "OutOfStock";
  const vpos = p.video_position || "last";
  const offers = [...smartOffers.filter((o) => o.type !== "addon" && (!o.product_ids?.length || o.product_ids.includes(p.id))).map(offerBadge), ...(p.offers ?? [])].filter(Boolean);
  const relatedLimit = sf.num("details", "relatedLimit") || 10;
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
      availability: `https://schema.org/${avail}`,
      itemCondition: `https://schema.org/${p.item_condition === "used" ? "UsedCondition" : p.item_condition === "refurbished" ? "RefurbishedCondition" : "NewCondition"}`,
    },
    aggregateRating: p.rating && p.review_count ? { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.review_count } : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 py-6">
      <ScrollTop k={p.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className={sf.bool("basic", "breadcrumbs") ? "text-sm text-slate-500 mb-4" : "sr-only"} aria-label="Breadcrumb">
        <Link href="/">হোম</Link>
        {p.category_slug && <> / <Link href={`/category/${p.category_slug}`}>{p.category_name}</Link></>}
        {" / "}<span className="text-slate-700">{p.name}</span>
      </nav>
      <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
        <div>
          <div className="relative aspect-square card overflow-hidden">
            {p.images[0] && <Image src={p.images[0]} alt={p.name} fill preload fetchPriority="high" sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />}
          </div>
          {sf.bool("details", "gallery") && p.images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto scrollbar-none">
              {p.images.slice(1, 8).map((src, i) => (
                <a key={i} href={src} target="_blank" className="relative w-20 h-20 shrink-0 card overflow-hidden">
                  <Image src={src} alt={`${p.name} ${i + 2}`} fill sizes="80px" className="object-cover" />
                </a>
              ))}
            </div>
          )}
          {p.video_url && vpos === "gallery" && <VideoEmbed url={p.video_url} />}
        </div>
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{p.name}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
              {p.rating ? <span className="flex items-center gap-1"><Star size={14} className="fill-amber-400 text-amber-400" /> {p.rating} ({p.review_count})</span> : null}
              {p.sku && <span>SKU: {p.sku}</span>}
              {p.brand_name && <span>ব্র্যান্ড: {p.brand_name}</span>}
              {p.item_condition && p.item_condition !== "new" && <span className="badge bg-slate-100">{p.item_condition === "used" ? "ব্যবহৃত" : "রিফার্বিশড"}</span>}
            </div>
          </div>
          {p.short_desc && <p className="text-slate-700 whitespace-pre-line">{p.short_desc}</p>}
          {offers.length > 0 && (
            <ul className="space-y-1.5">
              {offers.map((o, i) => <li key={i} className="flex items-start gap-2 text-sm bg-rose-50 text-rose-800 rounded-lg px-3 py-2"><Gift size={16} className="shrink-0 mt-0.5" /> {o}</li>)}
            </ul>
          )}
          <AddToCart
            product={{
              id: p.id, name: p.name, slug: p.slug, price: p.price, sale_price: p.sale_price, stock: p.stock, image: p.images[0],
              kg: p.delivery_type === "weight" ? Number(p.weight ?? 0) : 0, free: p.free_shipping || p.delivery_type === "free",
              untracked: Boolean(untracked), pre, out, preNote: p.preorder_note, unit: p.unit, advType: p.advance_type, advValue: p.advance_value,
            }}
            variants={variants}
            o={{ cartText: D("cartText"), buyText: D("buyText"), cartBg: D("cartBg"), cartColor: D("cartColor"), buyBg: D("buyBg"), buyColor: D("buyColor"), round: sf.num("details", "round"), sticky: sf.bool("details", "stickyMobile"), full: sf.bool("details", "fullWidth"), defaultVariant: sf.bool("details", "defaultVariant") }}
          />
          {(calls.length > 0 || wa || D("messenger")) && (
            <div className="grid sm:grid-cols-2 gap-2">
              {calls.map((c) => (
                <a key={c.number + c.text} href={`tel:${c.number}`} className="btn text-white" style={{ background: c.bg }}><Phone size={18} /> {c.text}</a>
              ))}
              {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(p.name)}`} target="_blank" rel="noopener noreferrer" className="btn text-white bg-emerald-600"><MessageCircle size={18} /> {D("whatsappText")}</a>}
              {D("messenger") && <a href={`https://m.me/${D("messenger")}`} target="_blank" rel="noopener noreferrer" className="btn text-white bg-blue-600"><MessageCircle size={18} /> {D("messengerText")}</a>}
            </div>
          )}
          {D("note") && <div className="card p-3 text-sm whitespace-pre-line bg-amber-50 border-amber-200">{D("note")}</div>}
          {shares.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Share2 size={16} className="text-slate-500" /> শেয়ার:
              {shares.map(([k, label, href]) => (
                <a key={k} href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{label}</a>
              ))}
            </div>
          )}
          <div className="card p-4 text-sm space-y-2">
            <p className="flex items-center gap-2"><Truck size={18} className="text-brand" /> {p.free_shipping || p.delivery_type === "free" ? "ফ্রি ডেলিভারি" : "সারা দেশে হোম ডেলিভারি"}{p.delivery_type === "weight" && Number(p.weight) > 0 ? ` · ওজন ${Number(p.weight)} কেজি` : ""}</p>
            <p className="flex items-center gap-2"><Phone size={18} className="text-brand" /> ফোনে অর্ডার: <a className="font-semibold" href={`tel:${s.store.phone}`}>{s.store.phone}</a></p>
          </div>
        </div>
      </div>

      {(p.description || (p.video_url && vpos !== "gallery")) && (
        <section className="card p-5 mt-8">
          <h2 className="text-lg font-bold mb-3">পণ্যের বিবরণ</h2>
          {p.video_url && vpos === "first" && <VideoEmbed url={p.video_url} />}
          {p.description && <div className="prose-shop whitespace-pre-line">{p.description}</div>}
          {p.video_url && vpos === "last" && <VideoEmbed url={p.video_url} />}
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

      <section className="card p-5 mt-6">
        <h2 className="text-lg font-bold mb-3">প্রশ্ন ও উত্তর ({questions.length})</h2>
        {questions.length === 0 && <p className="text-slate-500 text-sm">এখনো কোনো প্রশ্ন নেই। প্রথম প্রশ্নটি আপনি করুন।</p>}
        <ul className="divide-y divide-slate-100">
          {questions.map((x) => (
            <li key={x.id} className="py-3 text-sm">
              <p><b>প্রশ্ন:</b> {x.question} <span className="text-xs text-slate-400">— {x.name}</span></p>
              {x.answer && <p className="mt-1 text-slate-700"><b className="text-brand">উত্তর:</b> {x.answer}</p>}
            </li>
          ))}
        </ul>
        <QuestionForm productId={p.id} />
      </section>

      {sf.bool("details", "related") && related.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold mb-4">{D("relatedTitle")}</h2>
          <ProductGrid items={related.slice(0, relatedLimit)} />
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
