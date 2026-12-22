"use client";
import { useState } from "react";
import { Monitor, Tablet, Smartphone } from "lucide-react";
import { Submit } from "./submit";

type V = Record<string, string>;
export function LookForm({ init, fonts, palettes, action }: { init: V; fonts: [string, string][]; palettes: { name: string; primary: string; accent: string; text: string; bg: string }[]; action: (f: FormData) => Promise<void> }) {
  const [v, setV] = useState<V>(init);
  const [dev, setDev] = useState<"Desktop" | "Tablet" | "Mobile">("Desktop");
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));
  const r = { square: 2, soft: 8, round: 16 }[v.corners as "soft"] ?? 12;
  const size = Number(v[`size${dev}`]) || 16;
  const color = (k: string, label: string) => (
    <label className="flex items-center justify-between gap-2 text-sm border rounded-lg px-3 py-2">
      {label}
      <span className="flex items-center gap-2"><input type="color" name={k} value={v[k]} onChange={set(k)} className="w-9 h-7 border-0 p-0 bg-transparent" /><code className="text-xs">{v[k]}</code></span>
    </label>
  );
  return (
    <form action={action} className="grid lg:grid-cols-[1fr_1.1fr] gap-4 items-start">
      <div className="space-y-4">
        <div className="card p-4 space-y-3">
          <p className="font-semibold">শুরু করুন একটা রং-সেট থেকে</p>
          <div className="flex flex-wrap gap-2">
            {palettes.map((p) => (
              <button key={p.name} type="button" title={p.name} onClick={() => setV((x) => ({ ...x, primary: p.primary, accent: p.accent, text: p.text, bg: p.bg }))} className="flex items-center gap-1 border rounded-full px-2 py-1 text-xs hover:border-brand">
                <span className="w-4 h-4 rounded-full" style={{ background: p.primary }} /><span className="w-4 h-4 rounded-full border" style={{ background: p.bg }} />{p.name}
              </button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {color("primary", "মূল রং (বাটন, লিংক)")}
            {color("accent", "দ্বিতীয় রং")}
            {color("text", "লেখার রং")}
            {color("bg", "পেজের ব্যাকগ্রাউন্ড")}
            {color("cardBg", "কার্ডের ব্যাকগ্রাউন্ড")}
          </div>
        </div>
        <div className="card p-4 grid sm:grid-cols-2 gap-3 text-sm">
          <p className="font-semibold sm:col-span-2">ফন্ট ও আকার</p>
          <div><label className="label">লেখার ফন্ট</label><select name="font" value={v.font} onChange={set("font")} className="input">{fonts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label className="label">হেডিং ফন্ট</label><select name="headingFont" value={v.headingFont} onChange={set("headingFont")} className="input"><option value="same">লেখার ফন্টের মতো</option>{fonts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div className="sm:col-span-2"><label className="label">কোনা (কার্ড, বাটন, ছবি)</label>
            <div className="flex gap-2">{[["square", "Square"], ["soft", "Soft"], ["round", "Round"]].map(([k, l]) => (
              <label key={k} className={`flex-1 border rounded-lg px-3 py-2 cursor-pointer text-center ${v.corners === k ? "border-brand bg-brand/5 font-semibold" : ""}`}><input type="radio" name="corners" value={k} checked={v.corners === k} onChange={set("corners")} className="sr-only" />{l}</label>
            ))}</div>
          </div>
          <div className="sm:col-span-2 flex gap-1">
            {([["Desktop", Monitor], ["Tablet", Tablet], ["Mobile", Smartphone]] as const).map(([d, I]) => (
              <button key={d} type="button" onClick={() => setDev(d)} className={`btn py-1 text-xs ${dev === d ? "btn-brand" : "btn-ghost"}`}><I size={14} /> {d}</button>
            ))}
          </div>
          {(["Desktop", "Tablet", "Mobile"] as const).map((d) => (
            <div key={d} className={`contents ${dev === d ? "" : "[&>*]:hidden"}`}>
              <div><label className="label">লেখার সাইজ ({d}) 10 থেকে 24 px</label><input type="number" min={10} max={24} name={`size${d}`} value={v[`size${d}`]} onChange={set(`size${d}`)} className="input" /></div>
              {d !== "Mobile" ? <div><label className="label">কনটেন্টের চওড়া ({d}) 320 থেকে 1920 px</label><input type="number" min={0} max={1920} name={`width${d}`} value={v[`width${d}`]} onChange={set(`width${d}`)} className="input" /></div> : <p className="text-xs text-slate-500 self-end">মোবাইলে পুরো চওড়া দেখায়।</p>}
            </div>
          ))}
        </div>
        <Submit className="btn btn-brand">সেভ ও পাবলিশ</Submit>
      </div>
      <div className="card p-3 lg:sticky lg:top-20">
        <p className="text-xs text-slate-500 mb-2">প্রিভিউ · {dev} · হোম</p>
        <div className={`mx-auto border overflow-hidden ${dev === "Mobile" ? "max-w-[360px]" : dev === "Tablet" ? "max-w-[600px]" : ""}`} style={{ background: v.bg, color: v.text, fontSize: size, borderRadius: r }}>
          <div className="flex items-center gap-2 px-3 py-2 border-b" style={{ background: "#fff" }}>
            <b style={{ color: v.primary }}>দোকান</b>
            <span className="flex-1 text-xs border px-2 py-1" style={{ borderRadius: r / 2 }}>পণ্য খুঁজুন</span>
          </div>
          <div className="p-4 space-y-3">
            <div className="p-5 text-white" style={{ background: v.primary, borderRadius: r }}>
              <p className="font-bold" style={{ fontSize: size * 1.4 }}>সিজনের নতুন কালেকশন</p>
              <p className="opacity-90" style={{ fontSize: size * 0.85 }}>সারা দেশে ডেলিভারি</p>
              <span className="inline-block mt-2 px-3 py-1 font-semibold" style={{ background: v.accent, color: "#111", borderRadius: r / 2, fontSize: size * 0.85 }}>এখনই কিনুন</span>
            </div>
            <p className="font-bold">সর্বাধিক বিক্রিত</p>
            <div className={`grid gap-2 ${dev === "Mobile" ? "grid-cols-2" : "grid-cols-4"}`}>
              {["কটন পাঞ্জাবি", "চামড়ার ওয়ালেট", "সিরামিক মগ", "টোট ব্যাগ"].map((n, i) => (
                <div key={n} className="p-2 border" style={{ background: v.cardBg, borderRadius: r }}>
                  <div className="aspect-square bg-slate-200 mb-1" style={{ borderRadius: r / 2 }} />
                  <p style={{ fontSize: size * 0.8 }}>{n}</p>
                  <p className="font-bold" style={{ color: v.primary, fontSize: size * 0.85 }}>৳{[1450, 890, 350, 620][i]}</p>
                  <span className="block text-center text-white mt-1 py-0.5" style={{ background: v.primary, borderRadius: r / 2, fontSize: size * 0.7 }}>কার্টে যোগ</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
