import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2, Phone } from "lucide-react";
import { getLanding, getShippingZones, getHomeData, type LandingBlock } from "@/lib/catalog";
import { getPublicSettings } from "@/lib/settings";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { Countdown } from "@/components/shop/countdown";
import { ProductGrid } from "@/components/shop/product-card";
import { effectivePrice, tk } from "@/lib/format";
import { unitAdvance } from "@/lib/advance";

/** A landing page (blocks + order form). Used at /lp/[slug] and, when chosen, as the home page. */
export async function LandingView({ slug }: { slug: string }) {
  const [lp, zones, s] = await Promise.all([getLanding(slug), getShippingZones(), getPublicSettings()]);
  if (!lp) notFound();
  const more = lp.footer_products ? (await getHomeData()).bestsellers.filter((x) => x.id !== lp.product?.id).slice(0, 8) : [];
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
        kg: p.delivery_type === "weight" ? Number(p.weight ?? 0) : undefined,
        free: p.free_shipping || p.delivery_type === "free" || undefined,
        adv: unitAdvance(p.advance_type, p.advance_value, effectivePrice(v ? { price: v.price ?? p.price, sale_price: v.sale_price ?? p.sale_price } : p)) || undefined,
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
      {lp.footer_products && more.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-3 text-center">আমাদের আরও পণ্য</h2>
          <ProductGrid items={more} />
        </section>
      )}
    </div>
  );
}
