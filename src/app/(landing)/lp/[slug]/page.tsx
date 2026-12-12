import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2, Phone } from "lucide-react";
import { getLanding, getShippingZones, type LandingBlock } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { q } from "@/lib/db";
import { cacheLife, cacheTag } from "next/cache";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { Countdown } from "@/components/shop/countdown";
import { effectivePrice, tk } from "@/lib/format";

async function landingSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("landing");
  const r = await q<{ slug: string }>("SELECT slug FROM landing_pages WHERE active ORDER BY id DESC LIMIT 20");
  return r.length ? r : [{ slug: "_" }];
}

export async function generateStaticParams() {
  return landingSlugs();
}

export async function generateMetadata({ params }: PageProps<"/lp/[slug]">) {
  const lp = await getLanding((await params).slug);
  return { title: lp?.title, openGraph: { images: lp?.product?.images.slice(0, 1) } };
}

export default function Page(props: PageProps<"/lp/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Landing {...props} />
    </Suspense>
  );
}

async function Landing({ params }: PageProps<"/lp/[slug]">) {
  const { slug } = await params;
  const [lp, zones, s] = await Promise.all([getLanding(decodeURIComponent(slug)), getShippingZones(), getPublicSettings()]);
  if (!lp) notFound();
  const p = lp.product;
  const style = lp.theme_color ? ({ "--brand": lp.theme_color } as React.CSSProperties) : undefined;
  const fixed = p
    ? (lp.variants.length ? lp.variants.slice(0, 1) : [null]).map((v) => ({
        productId: p.id,
        variantId: v?.id ?? null,
        name: p.name,
        variantName: v?.name ?? null,
        slug: p.slug,
        image: p.images[0],
        price: effectivePrice(v ? { price: v.price ?? p.price, sale_price: v.sale_price ?? p.sale_price } : p),
        qty: 1,
      }))
    : [];
  let firstImage = true;
  return (
    <div style={style} className="mx-auto max-w-3xl px-3 sm:px-4 py-4 space-y-6">
      {lp.blocks.map((b: LandingBlock, i: number) => {
        switch (b.type) {
          case "hero": {
            const pri = firstImage;
            firstImage = false;
            return (
              <section key={i} className="text-center space-y-4">
                <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">{b.title}</h1>
                {b.subtitle && <p className="text-lg text-slate-600">{b.subtitle}</p>}
                {b.image && (
                  <div className="relative aspect-square sm:aspect-video rounded-[var(--radius)] overflow-hidden">
                    <Image src={b.image} alt={b.title} fill preload={pri} fetchPriority={pri ? "high" : "auto"} sizes="(max-width:768px) 100vw, 768px" className="object-cover" />
                  </div>
                )}
                {p && <p className="text-2xl font-bold">দাম: <span className="text-brand">{tk(effectivePrice(p))}</span>{effectivePrice(p) < p.price && <s className="text-base text-slate-400 ml-2">{tk(p.price)}</s>}</p>}
                <a href="#order" className="btn btn-brand text-lg px-8 py-3">{b.button || "এখনই অর্ডার করুন"}</a>
              </section>
            );
          }
          case "text":
            return (
              <section key={i} className="card p-5">
                {b.title && <h2 className="text-xl font-bold mb-2 text-brand">{b.title}</h2>}
                <div className="whitespace-pre-line leading-relaxed">{b.body}</div>
              </section>
            );
          case "image":
            return b.src ? (
              <div key={i} className="relative aspect-[4/3] rounded-[var(--radius)] overflow-hidden">
                <Image src={b.src} alt={b.alt || lp.title} fill sizes="(max-width:768px) 100vw, 768px" className="object-cover" />
              </div>
            ) : null;
          case "video": {
            const yt = b.url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];
            return yt ? (
              <div key={i} className="aspect-video">
                <iframe className="w-full h-full rounded-[var(--radius)]" src={`https://www.youtube-nocookie.com/embed/${yt}`} title="Video" loading="lazy" allowFullScreen />
              </div>
            ) : null;
          }
          case "features":
            return (
              <section key={i} className="card p-5">
                {b.title && <h2 className="text-xl font-bold mb-3 text-brand">{b.title}</h2>}
                <ul className="space-y-2">
                  {b.items.map((t, k) => (
                    <li key={k} className="flex gap-2"><CheckCircle2 className="text-brand shrink-0 mt-0.5" size={20} /> {t}</li>
                  ))}
                </ul>
              </section>
            );
          case "reviews":
            return (
              <section key={i}>
                {b.title && <h2 className="text-xl font-bold mb-3 text-center">{b.title}</h2>}
                <div className="grid sm:grid-cols-2 gap-3">
                  {b.items.map((r, k) => (
                    <figure key={k} className="card p-4">
                      <blockquote className="text-sm">&ldquo;{r.text}&rdquo;</blockquote>
                      <figcaption className="mt-2 font-semibold text-sm">— {r.name}</figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            );
          case "faq":
            return (
              <section key={i} className="card p-5">
                <h2 className="text-xl font-bold mb-3">{b.title || "সচরাচর জিজ্ঞাসা"}</h2>
                {b.items.map((f, k) => (
                  <details key={k} className="border-b py-2">
                    <summary className="font-semibold cursor-pointer">{f.q}</summary>
                    <p className="mt-2 text-slate-600">{f.a}</p>
                  </details>
                ))}
              </section>
            );
          case "countdown":
            return (
              <section key={i} className="card p-4 text-center">
                {b.title && <p className="font-bold mb-2">{b.title}</p>}
                <Countdown to={b.ends_at} className="justify-center" />
              </section>
            );
          case "order":
            return null;
        }
      })}
      {p && (
        <section id="order" className="scroll-mt-4">
          <h2 className="text-2xl font-bold text-center mb-4">অর্ডার করতে নিচের ফর্মটি পূরণ করুন</h2>
          <CheckoutForm zones={zones} payments={s.payments} checkout={s.checkout} discounts={s.discounts} qtyLimit={s.qtyLimit} requireDistrict={s.requireDistrict} fixedItems={fixed} landingId={lp.id} sf={s.sf.checkout} />
        </section>
      )}
      <a href={`tel:${s.store.phone}`} className="btn btn-ghost w-full"><Phone size={18} /> কল করুন: {s.store.phone}</a>
    </div>
  );
}
