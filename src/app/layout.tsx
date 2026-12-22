import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getPublicSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";
import { fontFor } from "./fonts";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getPublicSettings();
  const title = s.seo.title || `${s.store.name} - ${s.store.tagline}`;
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: title, template: `%s | ${s.store.name}` },
    description: s.seo.description || s.store.tagline,
    keywords: s.seo.keywords || undefined,
    icons: s.store.favicon ? [{ url: s.store.favicon }] : undefined,
    openGraph: { siteName: s.store.name, type: "website", images: s.seo.ogImage || s.sf.basic?.ogImage ? [String(s.seo.ogImage || s.sf.basic?.ogImage)] : undefined },
    verification: s.marketing.googleVerification ? { google: s.marketing.googleVerification } : undefined,
    generator: "Qawmi iT",
    other: s.marketing.fbDomainVerification ? { "facebook-domain-verification": s.marketing.fbDomainVerification } : undefined,
  };
}

export const viewport: Viewport = { themeColor: "#0f766e", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const s = await getPublicSettings();
  const sf = sfReader(s.sf);
  const font = fontFor(sf.str("basic", "font"));
  const hk = sf.str("look", "headingFont");
  const head = hk && hk !== "same" && hk !== sf.str("basic", "font") ? fontFor(hk) : null;
  const L = (k: string) => sf.str("look", k);
  const N = (k: string) => sf.num("look", k);
  const radius = { square: 2, soft: 8, round: 16 }[L("corners")] ?? s.theme.radius;
  const px = (n: number, d: number) => `${n >= 10 && n <= 24 ? n : d}px`;
  const style = {
    "--brand": s.theme.primary, "--accent": s.theme.accent, "--radius": `${radius}px`,
    "--text": L("text") || "#0f172a", "--bg": L("bg") || "#f8fafc", "--card-bg": L("cardBg") || "#ffffff",
    "--fs-d": px(N("sizeDesktop"), 16), "--fs-t": px(N("sizeTablet"), 16), "--fs-m": px(N("sizeMobile"), 16),
    "--wrap-d": N("widthDesktop") >= 320 ? `${N("widthDesktop")}px` : "80rem", "--wrap-t": N("widthTablet") >= 320 ? `${N("widthTablet")}px` : "100%",
    ...(font.family ? { "--font-sans": font.family } : {}),
    ...(head?.family ? { "--font-heading": head.family } : {}),
  } as React.CSSProperties;
  const css = sf.str("css", "custom").replace(/<\/style/gi, "");
  return (
    <html lang="bn" style={style} className={[font.className, head?.className].filter(Boolean).join(" ") || undefined}>
      {css && <head><style dangerouslySetInnerHTML={{ __html: css }} /></head>}
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
