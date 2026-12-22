"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronDown } from "lucide-react";

const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-IN");
const short = (n: number) => (n >= 100000 ? `৳${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}L` : n >= 1000 ? `৳${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `৳${Math.round(n)}`);

/** Smooth area chart with a hover tooltip (Sales Revenue). */
export function AreaChart({ points }: { points: { label: string; revenue: number; orders: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 220, L = 44, R = 10, T = 14, B = 26;
  const max = Math.max(1, ...points.map((p) => p.revenue));
  const top = Math.ceil(max / 4 / 10 ** Math.max(0, Math.floor(Math.log10(max / 4)))) * 10 ** Math.max(0, Math.floor(Math.log10(max / 4))) * 4 || 4;
  const x = (i: number) => L + (points.length <= 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const pts = points.map((p, i) => [x(i), y(p.revenue)] as const);
  let d = "";
  pts.forEach(([px, py], i) => {
    if (!i) { d = `M${px},${py}`; return; }
    const [qx, qy] = pts[i - 1];
    const cx = (qx + px) / 2;
    d += ` C${cx},${qy} ${cx},${py} ${px},${py}`;
  });
  const area = pts.length ? `${d} L${pts[pts.length - 1][0]},${H - B} L${pts[0][0]},${H - B} Z` : "";
  const step = Math.max(1, Math.ceil(points.length / 6));
  const h = hover != null ? points[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="সেলস রেভিনিউ চার্ট"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          let best = 0;
          pts.forEach(([qx], i) => { if (Math.abs(qx - px) < Math.abs(pts[best][0] - px)) best = i; });
          setHover(points.length ? best : null);
        }}>
        <defs>
          <linearGradient id="dash-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--brand)" stopOpacity="0.28" /><stop offset="100%" stopColor="var(--brand)" stopOpacity="0.02" /></linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <line x1={L} x2={W - R} y1={y((top * k) / 4)} y2={y((top * k) / 4)} stroke="#e2e8f0" strokeDasharray={k ? "3 4" : undefined} />
            <text x={L - 6} y={y((top * k) / 4) + 4} textAnchor="end" fontSize="11" fill="#64748b">{short((top * k) / 4)}</text>
          </g>
        ))}
        {area && <path d={area} fill="url(#dash-area)" />}
        {d && <path d={d} fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" />}
        {points.map((p, i) => (i % step === 0 || i === points.length - 1 ? <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#64748b">{p.label}</text> : null))}
        {h && hover != null && (
          <g>
            <line x1={pts[hover][0]} x2={pts[hover][0]} y1={T} y2={H - B} stroke="#94a3b8" strokeDasharray="3 3" />
            <circle cx={pts[hover][0]} cy={pts[hover][1]} r="5" fill="var(--brand)" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && hover != null && (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border bg-white px-3 py-1.5 text-xs shadow-lg" style={{ left: `${(pts[hover][0] / W) * 100}%`, top: `${(pts[hover][1] / H) * 100}%`, marginTop: -10 }}>
          <p className="text-slate-500">{h.label}</p>
          <p className="font-bold text-sm flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand" />{tk(h.revenue)}</p>
          <p className="text-slate-500">{h.orders} অর্ডার</p>
        </div>
      )}
    </div>
  );
}

const PRESETS: [string, string][] = [["today", "আজ"], ["7d", "শেষ ৭ দিন"], ["30d", "শেষ ৩০ দিন"], ["month", "এই মাস"], ["lastmonth", "গত মাস"], ["year", "এই বছর"]];

/** Date range button: presets plus a custom from/to. Changes the URL (?range=&from=&to=). */
export function RangePicker({ label, from, to, preset }: { label: string; from: string; to: string; preset: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [a, setA] = useState(from);
  const [b, setB] = useState(to);
  const go = (p: Record<string, string>) => {
    const n = new URLSearchParams(sp.toString());
    ["range", "from", "to"].forEach((k) => n.delete(k));
    Object.entries(p).forEach(([k, v]) => n.set(k, v));
    setOpen(false);
    router.push(`/admin?${n}`);
  };
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="btn btn-ghost bg-white text-sm" aria-expanded={open}>
        <CalendarDays size={16} /> {label} <ChevronDown size={15} />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-72 rounded-xl border bg-white shadow-xl z-30 p-2">
          {PRESETS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => go({ range: k })} className={`w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-slate-50 ${preset === k ? "bg-brand/10 font-semibold text-brand" : ""}`}>{l}</button>
          ))}
          <div className="border-t mt-2 pt-2 px-1 space-y-2">
            <p className="text-xs font-semibold text-slate-500">কাস্টম তারিখ</p>
            <div className="flex gap-2">
              <input type="date" value={a} max={b} onChange={(e) => setA(e.target.value)} className="input text-sm py-1.5" aria-label="শুরু" />
              <input type="date" value={b} min={a} onChange={(e) => setB(e.target.value)} className="input text-sm py-1.5" aria-label="শেষ" />
            </div>
            <button type="button" onClick={() => a && b && go({ range: "custom", from: a, to: b })} className="btn btn-brand w-full text-sm py-1.5">দেখুন</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Daily / Weekly / Monthly switch for the revenue chart. */
export function GranPicker({ value }: { value: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  return (
    <select
      value={value}
      onChange={(e) => { const n = new URLSearchParams(sp.toString()); n.set("g", e.target.value); router.push(`/admin?${n}`, { scroll: false }); }}
      className="input w-auto! text-sm py-1.5"
      aria-label="চার্টের সময়"
    >
      <option value="daily">Daily</option>
      <option value="weekly">Weekly</option>
      <option value="monthly">Monthly</option>
    </select>
  );
}
