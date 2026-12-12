import Link from "next/link";
import { Phone, Mail, MapPin } from "lucide-react";
import { getFooterPages } from "@/lib/catalog";
import type { PublicSettings } from "@/lib/settings";

export async function Footer({ s }: { s: PublicSettings }) {
  const pages = await getFooterPages();
  const social = [
    ["Facebook", s.store.facebook],
    ["Instagram", s.store.instagram],
    ["YouTube", s.store.youtube],
    ["TikTok", s.store.tiktok],
  ].filter(([, u]) => u);
  return (
    <footer className="bg-slate-900 text-slate-300 mt-12">
      <div className="mx-auto max-w-7xl px-4 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 text-sm">
        <div>
          <p className="text-white text-lg font-bold">{s.store.name}</p>
          <p className="mt-2">{s.store.tagline}</p>
          {social.length > 0 && (
            <div className="flex gap-3 mt-4">
              {social.map(([n, u]) => (
                <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="hover:text-white underline-offset-2 hover:underline">{n}</a>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="text-white font-semibold mb-3">যোগাযোগ</p>
          <p className="flex gap-2 items-start"><Phone size={16} className="mt-0.5" /> <a href={`tel:${s.store.phone}`}>{s.store.phone}</a></p>
          {s.store.email && <p className="flex gap-2 items-start mt-2"><Mail size={16} className="mt-0.5" /> {s.store.email}</p>}
          <p className="flex gap-2 items-start mt-2"><MapPin size={16} className="mt-0.5" /> {s.store.address}</p>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">প্রয়োজনীয় লিংক</p>
          <ul className="space-y-1">
            <li><Link href="/track" className="hover:text-white inline-block py-1">অর্ডার ট্র্যাক করুন</Link></li>
            <li><Link href="/products" className="hover:text-white inline-block py-1">সব পণ্য</Link></li>
            <li><Link href="/blog" className="hover:text-white inline-block py-1">ব্লগ</Link></li>
            {pages.map((p) => (
              <li key={p.slug}><Link href={`/page/${p.slug}`} className="hover:text-white inline-block py-1">{p.title}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">পেমেন্ট</p>
          <div className="flex flex-wrap gap-2">
            {["Cash on Delivery", s.payments.bkash || s.payments.manual.bkashNumber ? "bKash" : "", s.payments.nagad || s.payments.manual.nagadNumber ? "Nagad" : "", s.payments.sslcommerz ? "Card" : ""]
              .filter(Boolean)
              .map((m) => (
                <span key={m} className="rounded bg-slate-800 px-2 py-1 text-xs">{m}</span>
              ))}
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-4 text-xs flex flex-col sm:flex-row gap-2 justify-between">
          <p>© {s.store.name}. সর্বস্বত্ব সংরক্ষিত।</p>
          <p>
            Theme: {s.theme.name || "Qawmi iT"} · Developed by{" "}
            <span className="text-white font-semibold">Qawmi iT</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
