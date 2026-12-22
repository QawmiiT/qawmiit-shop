"use client";
import { useState, useTransition } from "react";
import { Plus, Trash2, Loader2, Check } from "lucide-react";
import { newPopup, type PopupDef } from "@/lib/popups";
import { ImageInput } from "./image-input";

export function PopupBuilder({ initial, save }: { initial: PopupDef[]; save: (json: string) => Promise<void> }) {
  const [list, setList] = useState<PopupDef[]>(initial);
  const [pending, start] = useTransition();
  const [ok, setOk] = useState(false);
  const upd = (i: number, patch: Partial<PopupDef>) => { setOk(false); setList((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x))); };
  const inp = (i: number, k: keyof PopupDef, label: string, type = "text") => (
    <div><label className="label">{label}</label><input type={type} className="input" value={String(list[i][k] ?? "")} onChange={(e) => upd(i, { [k]: type === "number" ? Number(e.target.value) : e.target.value } as Partial<PopupDef>)} /></div>
  );
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button type="button" className="btn btn-brand" disabled={pending} onClick={() => start(async () => { await save(JSON.stringify(list)); setOk(true); })}>{pending ? <Loader2 size={16} className="animate-spin" /> : ok ? <Check size={16} /> : null} {ok ? "সেভ হয়েছে" : "সেভ ও পাবলিশ"}</button>
        <button type="button" className="btn btn-ghost" onClick={() => { setOk(false); setList((l) => [...l, newPopup()]); }}><Plus size={16} /> নতুন পপআপ</button>
      </div>
      {!list.length && <p className="card p-4 text-sm text-slate-500">এখনো কোনো পপআপ নেই। "নতুন পপআপ" চাপুন।</p>}
      {list.map((p, i) => (
        <div key={p.id} className="card p-4 grid sm:grid-cols-3 gap-3 text-sm">
          <div className="sm:col-span-3 flex items-center gap-3">
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={p.on} onChange={(e) => upd(i, { on: e.target.checked })} /> চালু</label>
            <span className="flex-1 font-semibold">{p.title || "পপআপ"}</span>
            <button type="button" onClick={() => { setOk(false); setList((l) => l.filter((_, k) => k !== i)); }} aria-label="মুছুন"><Trash2 size={16} className="text-rose-500" /></button>
          </div>
          {inp(i, "title", "টাইটেল")}
          {inp(i, "button", "বাটনের লেখা")}
          {inp(i, "link", "বাটনের লিংক")}
          <div className="sm:col-span-2"><label className="label">লেখা</label><textarea className="input" rows={2} value={p.text} onChange={(e) => upd(i, { text: e.target.value })} /></div>
          {inp(i, "coupon", "কুপন কোড (ঐচ্ছিক, কপি বাটন দেখাবে)")}
          <div><ImageInput name={`_pp${i}`} multiple={false} label="ছবি (৪:৩)" defaultValue={p.image ? [p.image] : []} onChange={(u) => upd(i, { image: u[0] ?? "" })} /></div>
          <div><label className="label">কখন দেখাবে</label><select className="input" value={p.trigger} onChange={(e) => upd(i, { trigger: e.target.value as PopupDef["trigger"] })}><option value="delay">কয়েক সেকেন্ড পর</option><option value="scroll">পেজ কিছুটা স্ক্রল করলে</option><option value="exit">বের হয়ে যেতে চাইলে (Exit intent)</option></select></div>
          {p.trigger === "delay" ? inp(i, "delay", "কত সেকেন্ড পর", "number") : p.trigger === "scroll" ? inp(i, "scroll", "কত % স্ক্রল করলে", "number") : <p className="text-xs text-slate-500 self-end">মোবাইলে ৩০ সেকেন্ড পর দেখাবে।</p>}
          <div><label className="label">কোন পেজে</label><select className="input" value={p.pages} onChange={(e) => upd(i, { pages: e.target.value as PopupDef["pages"] })}><option value="all">সব পেজে</option><option value="not-checkout">চেকআউট ছাড়া সব পেজে</option><option value="home">শুধু হোম পেজে</option><option value="product">প্রোডাক্ট পেজে</option><option value="category">ক্যাটাগরি পেজে</option><option value="checkout">চেকআউট পেজে</option></select></div>
          <div><label className="label">কতবার</label><select className="input" value={p.frequency} onChange={(e) => upd(i, { frequency: e.target.value as PopupDef["frequency"] })}><option value="session">প্রতি ভিজিটে একবার</option><option value="day">দিনে একবার</option><option value="week">সপ্তাহে একবার</option><option value="always">প্রতিবার</option></select></div>
        </div>
      ))}
      <p className="text-xs text-slate-500">একাধিক পপআপ চালু থাকলে একটা পেজে প্রথম যেটা মেলে শুধু সেটাই দেখাবে।</p>
    </div>
  );
}
