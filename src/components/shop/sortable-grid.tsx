"use client";
import { Children, useMemo, useState } from "react";

type Meta = { id: number; price: number; sold: number; created: number };
const SORTS: [string, string][] = [
  ["new", "নতুন"],
  ["popular", "জনপ্রিয়"],
  ["price_asc", "দাম: কম → বেশি"],
  ["price_desc", "দাম: বেশি → কম"],
];

export function SortableGrid({ title, total, meta, children, grid = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4", perPage = 24, sortable = true, showTitle = true, filter = false, subs = [] }: { title: string; total: number; meta: Meta[]; children: React.ReactNode; grid?: string; perPage?: number; sortable?: boolean; showTitle?: boolean; filter?: boolean; subs?: { name: string; slug: string }[] }) {
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const PAGE = perPage;
  const [sort, setSort] = useState("new");
  const [shown, setShown] = useState(PAGE);
  const kids = Children.toArray(children);
  const order = useMemo(() => {
    const idx = meta.map((m, i) => ({ ...m, i }));
    if (sort === "popular") idx.sort((a, b) => b.sold - a.sold);
    else if (sort === "price_asc") idx.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") idx.sort((a, b) => b.price - a.price);
    else idx.sort((a, b) => b.created - a.created);
    const lo = Number(min) || 0;
    const hi = Number(max) || Infinity;
    return idx.filter((x) => x.price >= lo && x.price <= hi).map((x) => x.i);
  }, [meta, sort, min, max]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className={showTitle ? "text-2xl font-bold" : "sr-only"}>{title} <span className="text-sm font-normal text-slate-500">({total})</span></h1>
        <div className={`${sortable ? "flex" : "hidden"} gap-2 text-sm overflow-x-auto scrollbar-none`} role="group" aria-label="সাজান">
          {SORTS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setSort(k)} aria-pressed={sort === k} className={`px-3 py-1.5 rounded-full border whitespace-nowrap ${sort === k ? "bg-brand text-white border-brand" : "bg-white border-slate-300"}`}>{l}</button>
          ))}
        </div>
      </div>
      {subs.length > 0 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-none mb-4 text-sm">
          {subs.map((c) => <a key={c.slug} href={`/category/${c.slug}`} className="px-3 py-1.5 rounded-full border border-slate-300 bg-white whitespace-nowrap">{c.name}</a>)}
        </div>
      )}
      {filter && (
        <div className="flex flex-wrap items-center gap-2 mb-4 text-sm" role="group" aria-label="দাম ফিল্টার">
          <span className="font-semibold">দাম:</span>
          <input className="input w-28!" inputMode="numeric" placeholder="সর্বনিম্ন" aria-label="সর্বনিম্ন দাম" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
          <span>-</span>
          <input className="input w-28!" inputMode="numeric" placeholder="সর্বোচ্চ" aria-label="সর্বোচ্চ দাম" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
          {(min || max) && <button type="button" className="underline" onClick={() => { setMin(""); setMax(""); }}>মুছুন</button>}
          <span className="text-slate-500">{order.length}টি পণ্য</span>
        </div>
      )}
      <div className={grid}>
        {order.map((i, pos) => (
          <div key={i} className={pos < shown ? "contents" : "hidden"}>{kids[i]}</div>
        ))}
      </div>
      {shown < order.length && (
        <div className="text-center mt-8">
          <button type="button" className="btn btn-ghost" onClick={() => setShown((s) => s + PAGE)}>আরও দেখুন</button>
        </div>
      )}
    </>
  );
}
