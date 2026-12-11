"use client";
import { useState } from "react";
import { ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import type { LandingBlock } from "@/lib/catalog";
import { ImageInput } from "./image-input";

const NEW: Record<LandingBlock["type"], LandingBlock> = {
  hero: { type: "hero", title: "শিরোনাম", subtitle: "", image: "", button: "এখনই অর্ডার করুন" },
  text: { type: "text", title: "", body: "" },
  image: { type: "image", src: "" },
  video: { type: "video", url: "" },
  features: { type: "features", title: "কেন কিনবেন?", items: [""] },
  reviews: { type: "reviews", title: "কাস্টমার রিভিউ", items: [{ name: "", text: "" }] },
  faq: { type: "faq", title: "সচরাচর জিজ্ঞাসা", items: [{ q: "", a: "" }] },
  countdown: { type: "countdown", title: "অফার শেষ হতে বাকি", ends_at: "" },
  order: { type: "order", title: "" },
};
const LABEL: Record<string, string> = { hero: "হিরো", text: "টেক্সট", image: "ছবি", video: "ভিডিও", features: "ফিচার লিস্ট", reviews: "রিভিউ", faq: "FAQ", countdown: "কাউন্টডাউন", order: "অর্ডার ফর্ম" };

export function BlockBuilder({ initial }: { initial: LandingBlock[] }) {
  const [blocks, setBlocks] = useState<LandingBlock[]>(initial);
  const upd = (i: number, patch: Partial<LandingBlock>) => setBlocks((b) => b.map((x, k) => (k === i ? ({ ...x, ...patch } as LandingBlock) : x)));
  const move = (i: number, d: number) => setBlocks((b) => { const n = [...b]; const j = i + d; if (j < 0 || j >= n.length) return b; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const inp = (i: number, key: string, val: string, ph = "") => (
    <input className="input" placeholder={ph} value={val} onChange={(e) => upd(i, { [key]: e.target.value } as Partial<LandingBlock>)} aria-label={ph || key} />
  );
  return (
    <div className="space-y-3">
      <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
      {blocks.map((b, i) => (
        <div key={i} className="card p-3 space-y-2">
          <div className="flex items-center justify-between">
            <b className="text-sm">{LABEL[b.type]}</b>
            <div className="flex gap-1">
              <button type="button" onClick={() => move(i, -1)} aria-label="উপরে"><ArrowUp size={16} /></button>
              <button type="button" onClick={() => move(i, 1)} aria-label="নিচে"><ArrowDown size={16} /></button>
              <button type="button" onClick={() => setBlocks((x) => x.filter((_, k) => k !== i))} aria-label="মুছুন"><Trash2 size={16} className="text-rose-500" /></button>
            </div>
          </div>
          {b.type === "hero" && <>{inp(i, "title", b.title, "শিরোনাম")}{inp(i, "subtitle", b.subtitle ?? "", "সাবটাইটেল")}{inp(i, "button", b.button ?? "", "বাটন টেক্সট")}<ImageWrap v={b.image} on={(v) => upd(i, { image: v })} /></>}
          {b.type === "text" && <>{inp(i, "title", b.title ?? "", "শিরোনাম")}<textarea className="input" rows={4} value={b.body} onChange={(e) => upd(i, { body: e.target.value })} aria-label="লেখা" /></>}
          {b.type === "image" && <><ImageWrap v={b.src} on={(v) => upd(i, { src: v })} />{inp(i, "alt", b.alt ?? "", "ছবির বর্ণনা")}</>}
          {b.type === "video" && inp(i, "url", b.url, "YouTube লিংক")}
          {b.type === "countdown" && <>{inp(i, "title", b.title ?? "", "শিরোনাম")}<input type="datetime-local" className="input" value={b.ends_at.slice(0, 16)} onChange={(e) => upd(i, { ends_at: e.target.value })} aria-label="শেষ সময়" /></>}
          {b.type === "features" && <>{inp(i, "title", b.title ?? "", "শিরোনাম")}<textarea className="input" rows={4} value={b.items.join("\n")} onChange={(e) => upd(i, { items: e.target.value.split("\n") })} placeholder="প্রতি লাইনে একটি পয়েন্ট" aria-label="পয়েন্ট" /></>}
          {b.type === "reviews" && <>{inp(i, "title", b.title ?? "", "শিরোনাম")}<textarea className="input" rows={4} value={b.items.map((r) => `${r.name} | ${r.text}`).join("\n")} onChange={(e) => upd(i, { items: e.target.value.split("\n").map((l) => { const [name, ...t] = l.split("|"); return { name: name.trim(), text: t.join("|").trim() }; }) })} placeholder="নাম | রিভিউ (প্রতি লাইনে একটি)" aria-label="রিভিউ" /></>}
          {b.type === "faq" && <>{inp(i, "title", b.title ?? "", "শিরোনাম")}<textarea className="input" rows={4} value={b.items.map((r) => `${r.q} | ${r.a}`).join("\n")} onChange={(e) => upd(i, { items: e.target.value.split("\n").map((l) => { const [qq, ...a] = l.split("|"); return { q: qq.trim(), a: a.join("|").trim() }; }) })} placeholder="প্রশ্ন | উত্তর (প্রতি লাইনে একটি)" aria-label="FAQ" /></>}
          {b.type === "order" && <p className="text-xs text-slate-500">অর্ডার ফর্ম সবসময় পেজের শেষে থাকে।</p>}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(NEW) as LandingBlock["type"][]).map((t) => (
          <button key={t} type="button" className="btn btn-ghost py-1 text-xs" onClick={() => setBlocks((b) => [...b, structuredClone(NEW[t])])}>+ {LABEL[t]}</button>
        ))}
      </div>
    </div>
  );
}

function ImageWrap({ v, on }: { v?: string; on: (v: string) => void }) {
  return <ImageInput name="_img" multiple={false} defaultValue={v ? [v] : []} onChange={(u) => on(u[0] ?? "")} />;
}
