"use client";
import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Horizontal category strip that slides by itself (pauses on hover/touch) with arrow buttons. */
export function CatSlider({ slider, children }: { slider: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const step = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 100;
    if (dir > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * (w + 12), behavior: "smooth" });
  };
  useEffect(() => {
    if (!slider || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!paused.current && document.visibilityState === "visible") step(1); }, 2500);
    return () => clearInterval(t);
  }, [slider]);
  if (!slider) return <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3">{children}</div>;
  const pause = () => { paused.current = true; };
  const resume = () => { paused.current = false; };
  return (
    <div className="relative group" onMouseEnter={pause} onMouseLeave={resume} onTouchStart={pause} onTouchEnd={() => setTimeout(resume, 4000)}>
      <div ref={ref} className="flex gap-3 overflow-x-auto scrollbar-none snap-x">{children}</div>
      <button type="button" onClick={() => step(-1)} aria-label="আগের ক্যাটাগরি" className="hidden sm:grid absolute left-0 top-1/3 -translate-y-1/2 h-9 w-9 place-items-center rounded-full bg-white shadow border opacity-0 group-hover:opacity-100 transition"><ChevronLeft size={18} /></button>
      <button type="button" onClick={() => step(1)} aria-label="পরের ক্যাটাগরি" className="hidden sm:grid absolute right-0 top-1/3 -translate-y-1/2 h-9 w-9 place-items-center rounded-full bg-white shadow border opacity-0 group-hover:opacity-100 transition"><ChevronRight size={18} /></button>
    </div>
  );
}
