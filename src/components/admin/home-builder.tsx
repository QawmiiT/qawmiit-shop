"use client";
import { useState, useTransition } from "react";
import { ArrowUp, ArrowDown, Trash2, Eye, EyeOff, Copy, Plus, Loader2, Check } from "lucide-react";
import { BLOCK_LABEL, SOURCE_LABEL, newBlock, type HomeBlock, type HomeBlockType, type RailSource } from "@/lib/home-blocks";
import { ImageInput } from "./image-input";

const ICONS: [string, string][] = [["truck", "ট্রাক"], ["cash", "টাকা"], ["return", "রিটার্ন"], ["phone", "ফোন"], ["shield", "শিল্ড"], ["track", "ট্র্যাক"], ["gift", "গিফট"], ["star", "স্টার"]];

export function HomeBuilder({ initial, cats, save }: { initial: HomeBlock[]; cats: { slug: string; name: string }[]; save: (json: string) => Promise<void> }) {
  const [blocks, setBlocks] = useState<HomeBlock[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const upd = (i: number, patch: Record<string, unknown>) => { setSaved(false); setBlocks((b) => b.map((x, k) => (k === i ? ({ ...x, ...patch } as HomeBlock) : x))); };
  const move = (i: number, d: number) => { setSaved(false); setBlocks((b) => { const n = [...b]; const j = i + d; if (j < 0 || j >= n.length) return b; [n[i], n[j]] = [n[j], n[i]]; return n; }); };
  const add = (t: HomeBlockType) => { const nb = newBlock(t); setBlocks((b) => [...b, nb]); setOpen(nb.id); setSaved(false); };
  const text = (i: number, key: string, val: string | undefined, label: string, area = false) => (
    <div className={area ? "sm:col-span-2" : ""}>
      <label className="label">{label}</label>
      {area ? <textarea className="input" rows={4} value={val ?? ""} onChange={(e) => upd(i, { [key]: e.target.value })} /> : <input className="input" value={val ?? ""} onChange={(e) => upd(i, { [key]: e.target.value })} />}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 sticky top-14 z-10 bg-slate-100 py-2">
        <button type="button" className="btn btn-brand" disabled={pending} onClick={() => start(async () => { await save(JSON.stringify(blocks)); setSaved(true); })}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : saved ? <Check size={16} /> : null} {saved ? "পাবলিশ হয়েছে" : "সেভ ও পাবলিশ"}
        </button>
        <a href="/" target="_blank" className="btn btn-ghost"><Eye size={16} /> সাইট দেখুন</a>
        <span className="text-xs text-slate-500">উপরে-নিচে তীর দিয়ে ক্রম বদলান। চোখ আইকনে সেকশন লুকান।</span>
      </div>
      {blocks.map((b, i) => (
        <div key={b.id} className={`card ${b.hidden ? "opacity-60" : ""}`}>
          <div className="flex items-center gap-2 p-3">
            <span className="text-xs text-slate-400 w-5">{i + 1}</span>
            <button type="button" className="flex-1 text-left font-semibold text-sm" onClick={() => setOpen(open === b.id ? null : b.id)}>
              {BLOCK_LABEL[b.type]}{"title" in b && b.title ? <span className="font-normal text-slate-500"> · {b.title}</span> : null}
              {b.type === "products" && <span className="font-normal text-slate-500"> · {SOURCE_LABEL[b.source]}{b.category ? ` (${cats.find((c) => c.slug === b.category)?.name ?? b.category})` : ""}</span>}
            </button>
            <button type="button" title="উপরে" onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
            <button type="button" title="নিচে" onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
            <button type="button" title={b.hidden ? "দেখান" : "লুকান"} onClick={() => upd(i, { hidden: !b.hidden })}>{b.hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            <button type="button" title="কপি" onClick={() => { setSaved(false); setBlocks((x) => [...x.slice(0, i + 1), { ...structuredClone(b), id: Math.random().toString(36).slice(2, 9) }, ...x.slice(i + 1)]); }}><Copy size={16} /></button>
            <button type="button" title="মুছুন" onClick={() => { setSaved(false); setBlocks((x) => x.filter((_, k) => k !== i)); }}><Trash2 size={16} className="text-rose-500" /></button>
          </div>
          {open === b.id && (
            <div className="border-t p-3 grid sm:grid-cols-2 gap-3 text-sm">
              {b.type === "slider" && <label className="flex items-center gap-2"><input type="checkbox" checked={!!b.full} onChange={(e) => upd(i, { full: e.target.checked })} /> বড় (Full height) স্লাইডার · ছবি বদলাতে Banners পেজে যান</label>}
              {b.type === "iconbox" && (
                <div className="sm:col-span-2 space-y-2">
                  {b.items.map((it, k) => (
                    <div key={k} className="grid grid-cols-[7rem_1fr_1fr_auto] gap-2">
                      <select className="input" value={it.icon} onChange={(e) => upd(i, { items: b.items.map((x, n) => (n === k ? { ...x, icon: e.target.value } : x)) })} aria-label="আইকন">{ICONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                      <input className="input" value={it.title} placeholder="টাইটেল" onChange={(e) => upd(i, { items: b.items.map((x, n) => (n === k ? { ...x, title: e.target.value } : x)) })} />
                      <input className="input" value={it.desc} placeholder="বিবরণ" onChange={(e) => upd(i, { items: b.items.map((x, n) => (n === k ? { ...x, desc: e.target.value } : x)) })} />
                      <button type="button" onClick={() => upd(i, { items: b.items.filter((_, n) => n !== k) })} aria-label="মুছুন"><Trash2 size={14} className="text-rose-500" /></button>
                    </div>
                  ))}
                  <button type="button" className="btn btn-ghost py-1 text-xs" onClick={() => upd(i, { items: [...b.items, { icon: "star", title: "", desc: "" }] })}><Plus size={14} /> বক্স যোগ</button>
                </div>
              )}
              {b.type === "categories" && <>
                {text(i, "title", b.title, "টাইটেল")}
                <div><label className="label">ডিজাইন</label><select className="input" value={b.layout} onChange={(e) => upd(i, { layout: e.target.value })}><option value="slider-round">স্লাইডার, গোল ছবি</option><option value="slider-square">স্লাইডার, চারকোনা ছবি</option><option value="grid-round">গ্রিড, গোল ছবি</option><option value="grid-square">গ্রিড, চারকোনা ছবি</option></select></div>
                <p className="sm:col-span-2 text-xs text-slate-500">মেনু (Header › Main Menu) সেট থাকলে মেনুর ক্রমে ক্যাটাগরি দেখাবে।</p>
              </>}
              {b.type === "products" && <>
                {text(i, "title", b.title, "টাইটেল (খালি = ক্যাটাগরির নাম)")}
                {text(i, "subtitle", b.subtitle, "সাবটাইটেল")}
                <div><label className="label">কোন প্রোডাক্ট</label><select className="input" value={b.source} onChange={(e) => upd(i, { source: e.target.value as RailSource })}>{Object.entries(SOURCE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
                {b.source === "category" && <div><label className="label">ক্যাটাগরি</label><select className="input" value={b.category ?? ""} onChange={(e) => upd(i, { category: e.target.value })}><option value="">অটো (প্রথম ৩টা ক্যাটাগরি)</option>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>}
                <div><label className="label">কয়টা প্রোডাক্ট</label><input type="number" min={1} max={30} className="input" value={b.limit} onChange={(e) => upd(i, { limit: Number(e.target.value) || 10 })} /></div>
                <div><label className="label">ডিজাইন</label><select className="input" value={b.layout} onChange={(e) => upd(i, { layout: e.target.value })}><option value="grid">গ্রিড</option><option value="slider">এক সারিতে স্লাইড</option></select></div>
              </>}
              {b.type === "banner" && <>
                <div><ImageInput name="_b1" multiple={false} label="ব্যানার ছবি ১" defaultValue={b.image ? [b.image] : []} onChange={(u) => upd(i, { image: u[0] ?? "" })} /></div>
                {text(i, "link", b.link, "ছবি ১ এর লিংক")}
                <div><ImageInput name="_b2" multiple={false} label="ব্যানার ছবি ২ (ঐচ্ছিক, পাশাপাশি দেখাবে)" defaultValue={b.image2 ? [b.image2] : []} onChange={(u) => upd(i, { image2: u[0] ?? "" })} /></div>
                {text(i, "link2", b.link2, "ছবি ২ এর লিংক")}
                {text(i, "alt", b.alt, "ছবির বর্ণনা (SEO)")}
              </>}
              {b.type === "text" && <>
                {text(i, "title", b.title, "টাইটেল")}
                <div><ImageInput name="_t" multiple={false} label="ছবি (ঐচ্ছিক)" defaultValue={b.image ? [b.image] : []} onChange={(u) => upd(i, { image: u[0] ?? "" })} /></div>
                {text(i, "body", b.body, "লেখা", true)}
              </>}
              {(b.type === "brands" || b.type === "blog") && text(i, "title", b.title, "টাইটেল")}
              {b.type === "reviews" && <>{text(i, "title", b.title, "টাইটেল")}{text(i, "subtitle", b.subtitle, "সাবটাইটেল")}<p className="sm:col-span-2 text-xs text-slate-500">অ্যাপ্রুভ করা ৪-৫ স্টার রিভিউ অটো দেখাবে।</p></>}
              {b.type === "newsletter" && <>{text(i, "title", b.title, "টাইটেল")}{text(i, "text", b.text, "লেখা")}<p className="sm:col-span-2 text-xs text-slate-500">সাইন-আপ Customers › Form messages এ আসবে।</p></>}
              {(b.type === "flash" || b.type === "promo") && <p className="sm:col-span-2 text-xs text-slate-500">{b.type === "flash" ? "Marketing › Flash Sale থেকে চালু করা অফার দেখাবে।" : "Banners পেজের Promo ব্যানার দেখাবে।"}</p>}
            </div>
          )}
        </div>
      ))}
      <div className="card p-3">
        <p className="text-sm font-semibold mb-2">নতুন সেকশন যোগ করুন</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(BLOCK_LABEL) as HomeBlockType[]).map((t) => <button key={t} type="button" className="btn btn-ghost py-1 text-xs" onClick={() => add(t)}><Plus size={14} /> {BLOCK_LABEL[t]}</button>)}
        </div>
      </div>
    </div>
  );
}
