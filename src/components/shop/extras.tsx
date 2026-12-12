"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, MessageCircle, Phone, X, Headset, Trash2 } from "lucide-react";
import { useCart } from "./cart";
import { tk } from "@/lib/format";

/** Small round button that appears after scrolling down. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 600);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (!show) return null;
  return (
    <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="উপরে যান" className="fixed bottom-20 md:bottom-6 left-4 z-40 rounded-full bg-slate-800 text-white p-2.5 shadow-lg">
      <ArrowUp size={20} />
    </button>
  );
}

/** Floating contact bar: WhatsApp, Messenger and call. */
export function ContactBar({ whatsapp, messenger, phone, open: initial }: { whatsapp: string; messenger: string; phone: string; open: boolean }) {
  const [open, setOpen] = useState(initial);
  const wa = whatsapp.replace(/\D/g, "").replace(/^0/, "880");
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-40 flex flex-col items-end gap-2">
      {open && (
        <>
          {whatsapp && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-emerald-500 text-white p-3 shadow-lg" aria-label="WhatsApp"><MessageCircle size={22} /></a>}
          {messenger && <a href={`https://m.me/${messenger}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-blue-600 text-white p-3 shadow-lg" aria-label="Messenger"><MessageCircle size={22} /></a>}
          {phone && <a href={`tel:${phone}`} className="rounded-full bg-slate-800 text-white p-3 shadow-lg" aria-label="Call"><Phone size={22} /></a>}
        </>
      )}
      <button onClick={() => setOpen(!open)} className="rounded-full bg-brand text-white p-3.5 shadow-lg" aria-label={open ? "বন্ধ করুন" : "যোগাযোগ"}>
        {open ? <X size={24} /> : <Headset size={24} />}
      </button>
    </div>
  );
}

/** Slide-in cart opened after adding a product (Storefront Builder › Cart Sidebar). */
export function CartDrawer() {
  const { items, drawer, setDrawer, subtotal, remove } = useCart();
  if (!drawer) return null;
  return (
    <div className="fixed inset-0 z-50">
      <button className="absolute inset-0 bg-black/40" aria-label="বন্ধ করুন" onClick={() => setDrawer(false)} />
      <aside className="absolute right-0 top-0 h-full w-[88%] max-w-sm bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <p className="font-bold">আপনার কার্ট</p>
          <button onClick={() => setDrawer(false)} aria-label="বন্ধ করুন"><X size={22} /></button>
        </div>
        <ul className="flex-1 overflow-y-auto divide-y">
          {items.map((i) => (
            <li key={`${i.productId}-${i.variantId ?? ""}`} className="flex gap-3 p-3">
              <div className="relative w-14 h-14 shrink-0 rounded bg-slate-100 overflow-hidden">{i.image && <Image src={i.image} alt={i.name} fill sizes="56px" className="object-cover" />}</div>
              <div className="flex-1 text-sm">
                <p className="line-clamp-2">{i.name}</p>
                {i.variantName && <p className="text-xs text-slate-500">{i.variantName}</p>}
                <p className="font-semibold">{i.qty} × {tk(i.price)}</p>
              </div>
              <button onClick={() => remove(i.productId, i.variantId)} aria-label="মুছুন" className="text-slate-400"><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
        <div className="p-4 border-t space-y-2">
          <p className="flex justify-between font-bold"><span>সাবটোটাল</span><span>{tk(subtotal)}</span></p>
          <Link href="/checkout" onClick={() => setDrawer(false)} className="btn btn-brand w-full">অর্ডার করুন</Link>
          <Link href="/cart" onClick={() => setDrawer(false)} className="btn w-full border">কার্ট দেখুন</Link>
        </div>
      </aside>
    </div>
  );
}
