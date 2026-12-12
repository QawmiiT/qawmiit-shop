import { getPublicSettings } from "@/lib/settings";
import { Header } from "@/components/shop/header";
import { Footer } from "@/components/shop/footer";
import { CartProvider } from "@/components/shop/cart";
import { Tracking } from "@/components/shop/tracking";
import { OfferPopup } from "@/components/shop/popup";
import { MessageCircle } from "lucide-react";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const s = await getPublicSettings();
  return (
    <CartProvider>
      <Header s={s} />
      <main className="flex-1">{children}</main>
      <Footer s={s} />
      {s.store.whatsapp && (
        <a
          href={`https://wa.me/88${s.store.whatsapp.replace(/^\+?88/, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-40 rounded-full bg-emerald-500 text-white p-3.5 shadow-lg"
          aria-label="WhatsApp"
        >
          <MessageCircle size={26} />
        </a>
      )}
      {s.popup.enabled && <OfferPopup title={s.popup.title} text={s.popup.text} image={s.popup.image} link={s.popup.link} delay={s.popup.delaySeconds} />}
      <Tracking pixel={s.marketing.fbPixelId} gtm={s.marketing.gtmId} ga4={s.marketing.ga4Id} tiktok={s.marketing.tiktokPixelId} tawk={s.marketing.tawkId} custom={[s.marketing.headScripts, s.marketing.liveChatScript].filter(Boolean).join("\n")} />
    </CartProvider>
  );
}
