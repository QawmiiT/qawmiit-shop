"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X, Copy, Check } from "lucide-react";
import type { PopupDef } from "@/lib/popups";

const match = (p: PopupDef["pages"], path: string) =>
  p === "all" || (p === "home" && path === "/") || (p === "product" && path.startsWith("/product/")) || (p === "category" && path.startsWith("/category/")) ||
  (p === "checkout" && path.startsWith("/checkout")) || (p === "not-checkout" && !path.startsWith("/checkout") && !path.startsWith("/order/"));

function seen(p: PopupDef) {
  const k = `qit_pp_${p.id}`;
  if (p.frequency === "always") return false;
  if (p.frequency === "session") return !!sessionStorage.getItem(k);
  const t = Number(localStorage.getItem(k) || 0);
  return Date.now() - t < (p.frequency === "day" ? 864e5 : 6048e5);
}
function mark(p: PopupDef) {
  const k = `qit_pp_${p.id}`;
  if (p.frequency === "session") sessionStorage.setItem(k, "1");
  else localStorage.setItem(k, String(Date.now()));
}

/** Shows the first matching popup from the Popup builder, once per its frequency. */
export function Popups({ list }: { list: PopupDef[] }) {
  const path = usePathname();
  const [open, setOpen] = useState<PopupDef | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const p = list.find((x) => x.on && match(x.pages, path) && !seen(x));
    if (!p) return;
    const show = () => setOpen((cur) => cur ?? p);
    if (p.trigger === "exit") {
      const onOut = (e: MouseEvent) => { if (e.clientY <= 0) show(); };
      document.addEventListener("mouseout", onOut);
      const t = setTimeout(show, 30000); // phones have no exit intent: show after 30s
      return () => { document.removeEventListener("mouseout", onOut); clearTimeout(t); };
    }
    if (p.trigger === "scroll") {
      const onScroll = () => { if ((scrollY + innerHeight) / document.body.scrollHeight * 100 >= (p.scroll || 50)) show(); };
      addEventListener("scroll", onScroll, { passive: true });
      return () => removeEventListener("scroll", onScroll);
    }
    const t = setTimeout(show, Math.max(1, p.delay || 5) * 1000);
    return () => clearTimeout(t);
  }, [list, path]);
  if (!open) return null;
  const close = () => { mark(open); setOpen(null); };
  return (
    <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={open.title} onClick={close}>
      <div className="card max-w-sm w-full overflow-hidden relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} className="absolute top-2 right-2 bg-white/90 rounded-full p-1" aria-label="বন্ধ করুন"><X size={18} /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {open.image && <img src={open.image} alt={open.title} className="w-full aspect-[4/3] object-cover" loading="lazy" />}
        <div className="p-5 text-center">
          <p className="text-xl font-bold">{open.title}</p>
          {open.text && <p className="mt-2 text-slate-600 whitespace-pre-line">{open.text}</p>}
          {open.coupon && (
            <button type="button" onClick={() => { navigator.clipboard?.writeText(open.coupon); setCopied(true); }} className="mt-3 inline-flex items-center gap-2 border-2 border-dashed border-brand rounded-lg px-4 py-2 font-mono font-bold text-brand">
              {open.coupon} {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          )}
          {open.link && <a href={open.link} className="btn btn-brand mt-4 w-full" onClick={close}>{open.button || "এখনই দেখুন"}</a>}
        </div>
      </div>
    </div>
  );
}
