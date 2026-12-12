import Link from "next/link";
import Image from "next/image";
import { Phone, Mail, MapPin, Headset } from "lucide-react";
import { getFooterPages } from "@/lib/catalog";
import type { PublicSettings } from "@/lib/settings";
import { sfReader } from "@/lib/storefront";

export async function Footer({ s }: { s: PublicSettings }) {
  const sf = sfReader(s.sf);
  const pages = await getFooterPages();
  const link = (k: string, fallback = "") => sf.str("footer", k) || fallback;
  const social = [
    ["Facebook", link("facebook", s.store.facebook)],
    ["Instagram", link("instagram", s.store.instagram)],
    ["YouTube", link("youtube", s.store.youtube)],
    ["TikTok", link("tiktok", s.store.tiktok)],
    ["Twitter", link("twitter")],
    ["LinkedIn", link("linkedin")],
    ["WhatsApp", link("whatsapp")],
  ].filter(([, u]) => u);
  const style = { background: sf.str("footer", "bg"), color: sf.str("footer", "text") };
  const support = sf.str("basic", "supportNumber");
  const footerLogo = sf.str("footer", "logo");
  const payLogo = sf.str("footer", "paymentLogo");
  const copyright = sf.str("footer", "copyright");
  const center = sf.str("footer", "style") === "center";
  const cols = sf.str("footer", "style") === "3col" ? "lg:grid-cols-3" : "lg:grid-cols-4";
  const methods = ["Cash on Delivery", s.payments.bkash || s.payments.manual.bkashNumber ? "bKash" : "", s.payments.nagad || s.payments.manual.nagadNumber ? "Nagad" : "", s.payments.sslcommerz ? "Card" : ""].filter(Boolean);

  return (
    <footer className="mt-12 print:hidden" style={style}>
      {!sf.bool("footer", "onlyCopyright") && (
        <div className={`mx-auto max-w-7xl px-4 py-10 grid gap-8 text-sm ${center ? "text-center justify-items-center" : `sm:grid-cols-2 ${cols}`}`}>
          <div>
            {footerLogo ? (
              <Image src={footerLogo} alt={s.store.name} width={160} height={56} className="h-12 w-auto object-contain" />
            ) : (
              <p className="text-lg font-bold" style={{ color: "inherit", filter: "brightness(1.4)" }}>{s.store.name}</p>
            )}
            <p className="mt-2">{s.store.tagline}</p>
            {social.length > 0 && (
              <div className={`flex flex-wrap gap-3 mt-4 ${center ? "justify-center" : ""}`}>
                {social.map(([n, u]) => (
                  <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{n}</a>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="font-semibold mb-3">যোগাযোগ</p>
            <p className={`flex gap-2 items-start ${center ? "justify-center" : ""}`}><Phone size={16} className="mt-0.5" /> <a href={`tel:${s.store.phone}`}>{s.store.phone}</a></p>
            {support && <p className={`flex gap-2 items-start mt-2 ${center ? "justify-center" : ""}`}><Headset size={16} className="mt-0.5" /> সাপোর্ট: <a href={`tel:${support}`}>{support}</a></p>}
            {s.store.email && <p className={`flex gap-2 items-start mt-2 ${center ? "justify-center" : ""}`}><Mail size={16} className="mt-0.5" /> {s.store.email}</p>}
            {s.store.address && <p className={`flex gap-2 items-start mt-2 ${center ? "justify-center" : ""}`}><MapPin size={16} className="mt-0.5" /> {s.store.address}</p>}
          </div>
          <div>
            <p className="font-semibold mb-3">প্রয়োজনীয় লিংক</p>
            <ul className="space-y-1">
              <li><Link href="/track" className="hover:underline inline-block py-1">অর্ডার ট্র্যাক করুন</Link></li>
              <li><Link href="/products" className="hover:underline inline-block py-1">সব পণ্য</Link></li>
              <li><Link href="/blog" className="hover:underline inline-block py-1">ব্লগ</Link></li>
              {pages.map((p) => (
                <li key={p.slug}><Link href={`/page/${p.slug}`} className="hover:underline inline-block py-1">{p.title}</Link></li>
              ))}
            </ul>
          </div>
          {sf.bool("footer", "paymentLogoShow") && (
            <div>
              <p className="font-semibold mb-3">পেমেন্ট</p>
              {payLogo ? (
                <Image src={payLogo} alt="Payment methods" width={240} height={80} className="h-14 w-auto object-contain" />
              ) : (
                <div className={`flex flex-wrap gap-2 ${center ? "justify-center" : ""}`}>
                  {methods.map((m) => <span key={m} className="rounded bg-black/20 px-2 py-1 text-xs">{m}</span>)}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-4 text-xs flex flex-col sm:flex-row gap-2 justify-between">
          {copyright ? <p className="whitespace-pre-line">{copyright}</p> : <p>© {s.store.name}. সর্বস্বত্ব সংরক্ষিত।</p>}
          <p>
            Theme: {s.theme.name || "Qawmi iT"} · Developed by <span className="font-semibold underline-offset-2">Qawmi iT</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
