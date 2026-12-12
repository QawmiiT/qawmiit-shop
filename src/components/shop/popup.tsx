"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

export function OfferPopup({ title, text, image, link, delay }: { title: string; text: string; image: string; link: string; delay: number }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("qit_popup")) return;
    const t = setTimeout(() => setOpen(true), Math.max(1, delay) * 1000);
    return () => clearTimeout(t);
  }, [delay]);
  if (!open) return null;
  const close = () => {
    sessionStorage.setItem("qit_popup", "1");
    setOpen(false);
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" role="dialog" aria-modal="true" onClick={close}>
      <div className="card max-w-sm w-full overflow-hidden relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} className="absolute top-2 right-2 bg-white/90 rounded-full p-1" aria-label="বন্ধ করুন"><X size={18} /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image && <img src={image} alt={title} className="w-full aspect-[4/3] object-cover" loading="lazy" />}
        <div className="p-5 text-center">
          <p className="text-xl font-bold">{title}</p>
          {text && <p className="mt-2 text-slate-600">{text}</p>}
          {link && <a href={link} className="btn btn-brand mt-4 w-full" onClick={close}>এখনই দেখুন</a>}
        </div>
      </div>
    </div>
  );
}
