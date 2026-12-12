"use client";
import { useEffect, useState } from "react";

export function Countdown({ to, className = "" }: { to: string; className?: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const end = new Date(to).getTime();
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [to]);
  const s = Math.floor((left ?? 0) / 1000);
  const parts = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
  return (
    <div className={`flex gap-1.5 ${className}`} aria-label="অফার শেষ হতে বাকি">
      {parts.map((n, i) => (
        <span key={i} className="rounded bg-slate-900 text-white font-mono text-sm px-2 py-1 min-w-9 text-center" suppressHydrationWarning>
          {left === null ? "--" : String(n).padStart(2, "0")}
          <span className="text-[10px] ml-0.5 text-slate-300">{["d", "h", "m", "s"][i]}</span>
        </span>
      ))}
    </div>
  );
}
