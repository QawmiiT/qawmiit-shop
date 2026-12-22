"use client";
import { useState } from "react";
import { Monitor, Tablet, Smartphone, RotateCw } from "lucide-react";

export function DevicePreview({ pages }: { pages: [string, string][] }) {
  const [dev, setDev] = useState<"d" | "t" | "m">("m");
  const [url, setUrl] = useState(pages[0][1]);
  const [k, setK] = useState(0);
  const w = { d: 1280, t: 768, m: 390 }[dev];
  return (
    <div className="space-y-3">
      <div className="card p-2 flex flex-wrap items-center gap-2">
        {([["m", "Mobile", Smartphone], ["t", "Tablet", Tablet], ["d", "Desktop", Monitor]] as const).map(([d, l, I]) => (
          <button key={d} type="button" onClick={() => setDev(d)} className={`btn py-1.5 text-sm ${dev === d ? "btn-brand" : "btn-ghost"}`}><I size={16} /> {l}</button>
        ))}
        <select className="input w-auto" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="পেজ">{pages.map(([l, u]) => <option key={u} value={u}>{l}</option>)}</select>
        <button type="button" className="btn btn-ghost py-1.5" onClick={() => setK((x) => x + 1)} aria-label="রিফ্রেশ"><RotateCw size={16} /></button>
        <span className="text-xs text-slate-500">{w}px</span>
      </div>
      <div className="overflow-auto bg-slate-200 rounded-xl p-4">
        <iframe key={`${url}-${k}`} src={url} title="প্রিভিউ" className="mx-auto block bg-white rounded-lg shadow-xl border-0" style={{ width: w, height: dev === "m" ? 780 : 900 }} />
      </div>
    </div>
  );
}
