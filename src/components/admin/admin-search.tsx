"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, X, ShoppingBag, User, Package, CornerDownLeft, Loader2 } from "lucide-react";
import { NAV_LINKS } from "./nav";

type Res = {
  orders: { id: number; order_no: string; name: string; phone: string; total: number; status: string }[];
  customers: { id: number; name: string | null; phone: string; total_orders: number }[];
  products: { id: number; name: string; sku: string | null; price: number; sale_price: number | null; stock: number | null; image: string | null }[];
};
type Hit = { href: string; title: string; sub: string; icon: React.ReactNode; group: string; img?: string | null };
const EMPTY: Res = { orders: [], customers: [], products: [] };
const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-IN");

/** Header search: 2+ letters show matching orders, customers, products and admin pages as you type. */
export function AdminSearch() {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [res, setRes] = useState<Res>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const t = term.trim();

  useEffect(() => {
    if (t.length < 2) { setRes(EMPTY); return; }
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/admin/search?q=${encodeURIComponent(t)}`, { signal: ctl.signal, cache: "no-store" });
        if (r.ok) setRes(await r.json());
      } catch { /* aborted */ }
      setBusy(false);
    }, 200);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [t]);

  // "/" or Ctrl/Cmd+K focuses the search from anywhere in the admin.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable]");
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) { e.preventDefault(); input.current?.focus(); setOpen(true); }
    };
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("mousedown", click); };
  }, []);

  const hits = useMemo<Hit[]>(() => {
    if (t.length < 2) return [];
    const low = t.toLowerCase();
    const pages = NAV_LINKS.filter((l) => l.label.toLowerCase().includes(low) || l.desc.toLowerCase().includes(low) || l.group.toLowerCase().includes(low))
      .filter((l, i, a) => a.findIndex((x) => x.href === l.href) === i)
      .slice(0, 5)
      .map((l) => ({ href: l.href, title: l.label, sub: l.group, icon: <l.icon size={16} />, group: "পেজ / মেনু" }));
    return [
      ...res.orders.map((o) => ({ href: `/admin/orders/${o.id}`, title: `#${o.order_no} · ${o.name}`, sub: `${o.phone} · ${tk(o.total)} · ${o.status}`, icon: <ShoppingBag size={16} />, group: "অর্ডার" })),
      ...res.customers.map((c) => ({ href: `/admin/customers?q=${encodeURIComponent(c.phone)}`, title: c.name || c.phone, sub: `${c.phone} · ${c.total_orders} অর্ডার`, icon: <User size={16} />, group: "কাস্টমার" })),
      ...res.products.map((p) => ({ href: `/admin/products/${p.id}`, title: p.name, sub: `${p.sku ? p.sku + " · " : ""}${tk(p.sale_price ?? p.price)} · স্টক ${p.stock ?? 0}`, icon: <Package size={16} />, group: "প্রোডাক্ট", img: p.image })),
      ...pages,
    ];
  }, [res, t]);

  useEffect(() => setSel(0), [hits.length]);

  const go = (h?: Hit) => {
    if (!h) return;
    setOpen(false);
    setTerm("");
    router.push(h.href);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (hits[sel]) go(hits[sel]); else if (t.length >= 2) { setOpen(false); router.push(`/admin/orders?q=${encodeURIComponent(t)}`); } }
    else if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
  };

  let lastGroup = "";
  return (
    <div ref={box} className="relative flex-1 max-w-xl">
      <label className="relative block">
        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          ref={input}
          value={term}
          onChange={(e) => { setTerm(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pl-9 pr-16 text-sm outline-none focus:border-brand focus:bg-white"
          placeholder="অর্ডার নং, ফোন, নাম, প্রোডাক্ট বা মেনু খুঁজুন..."
          aria-label="খুঁজুন"
          role="combobox"
          aria-expanded={open && t.length >= 2}
          aria-controls="admin-search-list"
          autoComplete="off"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-slate-400">
          {busy && <Loader2 size={15} className="animate-spin" />}
          {term ? <button type="button" onClick={() => { setTerm(""); input.current?.focus(); }} aria-label="মুছুন"><X size={16} /></button> : <kbd className="hidden sm:inline text-[10px] border rounded px-1">Ctrl K</kbd>}
        </span>
      </label>
      {open && t.length >= 2 && (
        <div id="admin-search-list" role="listbox" className="fixed left-2 right-2 top-14 sm:absolute sm:left-0 sm:right-auto sm:top-full sm:w-[34rem] mt-2 max-h-[70vh] overflow-auto rounded-xl border bg-white shadow-xl z-50 py-1">
          {hits.length === 0 && <p className="px-4 py-6 text-center text-sm text-slate-500">{busy ? "খুঁজছি..." : `"${t}" এর সাথে কিছু মেলেনি`}</p>}
          {hits.map((h, i) => {
            const head = h.group !== lastGroup ? (lastGroup = h.group) : null;
            return (
              <div key={h.href + i}>
                {head && <p className="px-4 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{head}</p>}
                <Link
                  href={h.href}
                  role="option"
                  aria-selected={i === sel}
                  onClick={(e) => { e.preventDefault(); go(h); }}
                  onMouseEnter={() => setSel(i)}
                  className={`flex items-center gap-3 px-4 py-2 text-sm ${i === sel ? "bg-brand/10" : ""}`}
                >
                  {h.img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={h.img} alt="" className="w-8 h-8 rounded object-cover shrink-0" />
                  ) : <span className="w-8 h-8 rounded bg-slate-100 text-brand grid place-items-center shrink-0">{h.icon}</span>}
                  <span className="min-w-0 flex-1"><span className="block font-medium truncate">{h.title}</span><span className="block text-xs text-slate-500 truncate">{h.sub}</span></span>
                  {i === sel && <CornerDownLeft size={14} className="text-slate-400 shrink-0" />}
                </Link>
              </div>
            );
          })}
          {t.length >= 2 && <Link href={`/admin/orders?q=${encodeURIComponent(t)}`} onClick={() => setOpen(false)} className="block border-t px-4 py-2 text-xs text-brand font-semibold">সব অর্ডারে &ldquo;{t}&rdquo; খুঁজুন →</Link>}
        </div>
      )}
    </div>
  );
}
