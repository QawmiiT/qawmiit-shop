import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getPublicSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getPublicSettings();
  const title = s.seo.title || `${s.store.name} - ${s.store.tagline}`;
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: title, template: `%s | ${s.store.name}` },
    description: s.seo.description || s.store.tagline,
    keywords: s.seo.keywords || undefined,
    icons: s.store.favicon ? [{ url: s.store.favicon }] : undefined,
    openGraph: { siteName: s.store.name, type: "website", images: s.seo.ogImage ? [s.seo.ogImage] : undefined },
    verification: s.marketing.googleVerification ? { google: s.marketing.googleVerification } : undefined,
    generator: "Qawmi iT",
    other: s.marketing.fbDomainVerification ? { "facebook-domain-verification": s.marketing.fbDomainVerification } : undefined,
  };
}

export const viewport: Viewport = { themeColor: "#0f766e", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const s = await getPublicSettings();
  const style = { "--brand": s.theme.primary, "--accent": s.theme.accent, "--radius": `${s.theme.radius}px` } as React.CSSProperties;
  return (
    <html lang="bn" style={style}>
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
