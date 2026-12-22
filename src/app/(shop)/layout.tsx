import { Suspense } from "react";
import Link from "next/link";
import { getPublicSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { Header } from "@/components/shop/header";
import { Footer } from "@/components/shop/footer";
import { CartProvider, CartCount } from "@/components/shop/cart";
import { Tracking, VisitBeacon } from "@/components/shop/tracking";
import { OfferPopup } from "@/components/shop/popup";
import { Popups } from "@/components/shop/popups";
import { parsePopups } from "@/lib/popups";
import { BackToTop, CartDrawer, ContactBar } from "@/components/shop/extras";
import { MessageCircle, House, LayoutGrid, ShoppingCart, PackageSearch, Phone } from "lucide-react";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const s = await getPublicSettings();
  const sf = sfReader(s.sf);
  const tracking = <Tracking pixel={s.marketing.fbPixelId} gtm={s.marketing.gtmId} ga4={s.marketing.ga4Id} tiktok={s.marketing.tiktokPixelId} tawk={s.marketing.tawkId} custom={[s.marketing.headScripts, s.marketing.liveChatScript].filter(Boolean).join("\n")} />;

  if (sf.bool("basic", "comingSoon")) {
    return (
      <main className="flex-1 grid place-items-center p-8 text-center">
        <div>
          <p className="text-3xl font-extrabold text-brand">{s.store.name}</p>
          <p className="mt-3 text-lg">{sf.str("basic", "comingSoonText")}</p>
          {s.store.phone && <p className="mt-4 text-sm text-slate-500">যোগাযোগ: <a href={`tel:${s.store.phone}`}>{s.store.phone}</a></p>}
        </div>
        {tracking}
      </main>
    );
  }

  const bottomNav = sf.bool("basic", "bottomNav");
  const bar = sf.bool("home", "contactBar");
  const wa = sf.str("home", "contactWhatsapp") || s.store.whatsapp;
  const phone = sf.str("home", "contactPhone") || s.store.phone;
  return (
    <CartProvider sidebar={sf.bool("basic", "cartSidebar")}>
      <Header s={s} />
      <main className={`flex-1 ${bottomNav ? "pb-16 md:pb-0" : ""}`} style={bottomNav ? ({ "--bn": "56px" } as React.CSSProperties) : undefined}>{children}</main>
      <Footer s={s} />
      {bar ? (
        <ContactBar whatsapp={wa} messenger={sf.str("home", "contactMessenger")} phone={phone} open={sf.bool("home", "contactBarOpen")} />
      ) : (
        s.store.whatsapp && (
          <a
            href={`https://wa.me/88${s.store.whatsapp.replace(/^\+?88/, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`fixed ${bottomNav ? "bottom-20" : "bottom-5"} md:bottom-5 right-5 z-40 rounded-full bg-emerald-500 text-white p-3.5 shadow-lg`}
            aria-label="WhatsApp"
          >
            <MessageCircle size={26} />
          </a>
        )
      )}
      {sf.bool("basic", "backToTop") && <BackToTop />}
      <CartDrawer />
      {bottomNav && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t grid grid-cols-5 text-[11px] text-slate-600" aria-label="Bottom navigation">
          <Link href="/" className="flex flex-col items-center py-2 gap-0.5"><House size={20} />হোম</Link>
          <Link href="/products" prefetch={false} className="flex flex-col items-center py-2 gap-0.5"><LayoutGrid size={20} />পণ্য</Link>
          <Link href="/cart" prefetch={false} className="flex flex-col items-center py-2 gap-0.5 relative"><span className="relative"><ShoppingCart size={20} /><CartCount /></span>কার্ট</Link>
          <Link href="/track" prefetch={false} className="flex flex-col items-center py-2 gap-0.5"><PackageSearch size={20} />ট্র্যাক</Link>
          <a href={`tel:${phone}`} className="flex flex-col items-center py-2 gap-0.5"><Phone size={20} />কল</a>
        </nav>
      )}
      {(() => { const list = parsePopups(sf.str("popups", "list")).filter((p) => p.on); return list.length ? <Suspense fallback={null}><Popups list={list} /></Suspense> : null; })()}
      {s.popup.enabled && !parsePopups(sf.str("popups", "list")).some((p) => p.on) && <OfferPopup title={s.popup.title} text={s.popup.text} image={s.popup.image} link={s.popup.link} delay={s.popup.delaySeconds} />}
      {tracking}
      <Suspense fallback={null}><VisitBeacon /></Suspense>
    </CartProvider>
  );
}
