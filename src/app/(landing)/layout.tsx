import { Suspense } from "react";
import { getPublicSettings } from "@/lib/settings";
import { CartProvider } from "@/components/shop/cart";
import { Tracking, VisitBeacon } from "@/components/shop/tracking";
import { ThemeCredit } from "@/components/shop/theme-credit";

/** Landing pages: no header/menu, so visitors focus on the single order form. */
export default async function LandingLayout({ children }: LayoutProps<"/">) {
  const s = await getPublicSettings();
  return (
    <CartProvider>
      <main className="flex-1">{children}</main>
      <footer className="text-center text-xs text-slate-500 py-6">
        © {s.store.name} · <a href={`tel:${s.store.phone}`}>{s.store.phone}</a>
      </footer>
      <ThemeCredit />
      <Tracking pixel={s.marketing.fbPixelId} gtm={s.marketing.gtmId} ga4={s.marketing.ga4Id} tiktok={s.marketing.tiktokPixelId} tawk={s.marketing.tawkId} custom={[s.marketing.headScripts, s.marketing.liveChatScript].filter(Boolean).join("\n")} />
      <Suspense fallback={null}><VisitBeacon /></Suspense>
    </CartProvider>
  );
}
