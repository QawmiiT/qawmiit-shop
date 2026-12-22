"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, X } from "lucide-react";
import { OrderActions } from "./order-actions";

type O = { id: number; order_no: string; name: string; phone: string; total: number; status: string; items: string | null };

/** Polls for new orders and shows a pop-up with Open / Confirm / Complete / Cancel, with a short beep. */
export function NewOrderAlert() {
  const [list, setList] = useState<O[]>([]);
  const last = useRef(0);
  const router = useRouter();
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden && last.current) return;
      const r = await fetch(`/api/admin/new-orders?after=${last.current}`, { cache: "no-store" }).catch(() => null);
      if (!r?.ok || stop) return;
      const d = (await r.json()) as { last: number; orders: O[] };
      const first = !last.current;
      last.current = d.last;
      if (!first && d.orders.length) {
        setList((l) => [...d.orders.reverse(), ...l].slice(0, 5));
        beep();
        if (location.pathname === "/admin/orders" || location.pathname === "/admin") router.refresh();
      }
    };
    tick();
    const t = setInterval(tick, 15000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [router]);
  if (!list.length) return null;
  const close = (id: number) => setList((l) => l.filter((x) => x.id !== id));
  return (
    <div className="fixed bottom-4 right-4 z-50 w-[22rem] max-w-[calc(100vw-2rem)] space-y-2 no-print" role="status" aria-live="polite">
      {list.map((o) => (
        <div key={o.id} className="rounded-xl bg-white shadow-2xl ring-2 ring-emerald-500 p-3 text-sm">
          <div className="flex items-start gap-2">
            <BellRing size={20} className="text-emerald-600 shrink-0 animate-bounce" />
            <div className="flex-1 min-w-0">
              <p className="font-bold">নতুন অর্ডার #{o.order_no} · ৳{o.total.toLocaleString("en-IN")}</p>
              <p className="text-xs text-slate-600">{o.name} · <a href={`tel:${o.phone}`} className="text-brand">{o.phone}</a></p>
              {o.items && <p className="text-xs text-slate-500 line-clamp-2">{o.items}</p>}
            </div>
            <button type="button" onClick={() => close(o.id)} aria-label="বন্ধ" className="text-slate-400 hover:text-slate-700"><X size={16} /></button>
          </div>
          <div className="mt-2"><OrderActions id={o.id} status={o.status} onDone={() => close(o.id)} /></div>
        </div>
      ))}
    </div>
  );
}

function beep() {
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new C();
    [0, 0.25].forEach((at) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + 0.2);
    });
  } catch {}
}
