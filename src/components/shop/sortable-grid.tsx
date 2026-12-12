"use client";
import { Children, useMemo, useState } from "react";

type Meta = { id: number; price: number; sold: number; created: number };
const SORTS: [string, string][] = [
  ["new", "নতুন"],
  ["popular", "জনপ্রিয়"],
  ["price_asc", "দাম: কম → বেশি"],
  ["price_desc", "দাম: বেশি → কম"],
];
const PAGE = 20;

export function SortableGrid({ title, total, meta, children }: { title: string; total: number; meta: Meta[]; children: React.ReactNode }) {
  const [sort, setSort] = useState("new");
  const [shown, setShown] = useState(PAGE);
  const kids = Children.toArray(children);
  const order = useMemo(() => {
    const idx = meta.map((m, i) => ({ ...m, i }));
    if (sort === "popular") idx.sort((a, b) => b.sold - a.sold);
    else if (sort === "price_asc") idx.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") idx.sort((a, b) => b.price - a.price);
    else idx.sort((a, b) => b.created - a.created);
    return idx.map((x) => x.i);
  }, [meta, sort]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold">{title} <span className="text-sm font-normal text-slate-500">({total})</span></h1>
        <div className="flex gap-2 text-sm overflow-x-auto scrollbar-none" role="group" aria-label="সাজান">
          {SORTS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setSort(k)} aria-pressed={sort === k} className={`px-3 py-1.5 rounded-full border whitespace-nowrap ${sort === k ? "bg-brand text-white border-brand" : "bg-white border-slate-300"}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {order.map((i, pos) => (
          <div key={i} className={pos < shown ? "contents" : "hidden"}>{kids[i]}</div>
        ))}
      </div>
      {shown < total && (
        <div className="text-center mt-8">
          <button type="button" className="btn btn-ghost" onClick={() => setShown((s) => s + PAGE)}>আরও দেখুন</button>
        </div>
      )}
    </>
  );
}
