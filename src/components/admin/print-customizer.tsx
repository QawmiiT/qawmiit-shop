"use client";
import { useState, useTransition } from "react";
import { Check, Save } from "lucide-react";
import type { Custom, PStore } from "@/components/print/kit";
import { OrderPages, VoucherPage, sampleOrder, sampleVoucher, type Meta } from "@/components/print/render";
import { savePrintCustom } from "@/app/admin/actions/print";

const TOGGLES: { k: keyof Custom; label: string; voucher?: boolean }[] = [
  { k: "logo", label: "লোগো দেখাবে", voucher: true },
  { k: "barcode", label: "বারকোড / QR দেখাবে" },
  { k: "sku", label: "SKU দেখাবে", voucher: true },
  { k: "image", label: "পণ্যের ছবি দেখাবে (যে টেমপ্লেটে ছবির কলাম আছে)" },
  { k: "note", label: "অর্ডার নোট / শিপিং নোট দেখাবে", voucher: true },
];

export function PrintCustomizer({ meta, initial, isDefault, store }: { meta: Meta; initial: Custom; isDefault: boolean; store: PStore }) {
  const [c, setC] = useState<Custom>(initial);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof Custom>(k: K, v: Custom[K]) => { setC((x) => ({ ...x, [k]: v })); setMsg(""); };
  const save = (def: boolean) => start(async () => { await savePrintCustom(meta.id, JSON.stringify(c), def); setMsg(def ? "সেভ হয়েছে, এটাই এখন ডিফল্ট" : "সেভ হয়েছে"); });
  const voucher = meta.kind === "voucher";
  const order = sampleOrder(store);

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-5 items-start">
      <div className="card p-4 space-y-4 lg:sticky lg:top-20">
        <label className="block text-sm font-semibold">
          মূল রং
          <div className="flex gap-2 mt-1">
            <input type="color" value={c.accent || meta.accent} onChange={(e) => set("accent", e.target.value)} className="h-10 w-14 rounded border" aria-label="মূল রং" />
            <button type="button" className="btn btn-ghost text-sm" onClick={() => set("accent", "")}>আগের রং</button>
          </div>
        </label>
        <div className="space-y-2">
          {TOGGLES.filter((t) => !voucher || t.voucher).map((t) => (
            <label key={t.k} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="w-4 h-4" checked={Boolean(c[t.k])} onChange={(e) => set(t.k, e.target.checked as never)} /> {t.label}
            </label>
          ))}
        </div>
        <label className="block text-sm font-semibold">
          লেখার সাইজ: {c.scale}%
          <input type="range" min={60} max={160} step={5} value={c.scale} onChange={(e) => set("scale", Number(e.target.value))} className="w-full" />
        </label>
        <label className="block text-sm font-semibold">
          নিচের লেখা (ফুটার, ইনভয়েস ও ভাউচারে)
          <input className="input mt-1" value={c.footer} maxLength={200} onChange={(e) => set("footer", e.target.value)} placeholder="যেমন: ৩ দিনের মধ্যে এক্সচেঞ্জ করা যাবে" />
        </label>
        <div className="flex flex-wrap gap-2 pt-2 border-t">
          <button type="button" disabled={pending} onClick={() => save(false)} className="btn btn-ghost"><Save size={16} /> সেভ</button>
          <button type="button" disabled={pending} onClick={() => save(true)} className="btn btn-brand"><Check size={16} /> {isDefault ? "সেভ (ডিফল্ট)" : "সেভ ও ডিফল্ট করুন"}</button>
        </div>
        {msg && <p className="text-sm text-emerald-700" role="status">{msg}</p>}
      </div>
      <div className="card p-4 overflow-auto bg-slate-200">
        <p className="text-xs text-slate-600 mb-2">লাইভ প্রিভিউ (নমুনা অর্ডার দিয়ে, আসল সাইজে)</p>
        <div className="flex flex-col gap-4 items-center [&_.print-sheet]:shadow-md">
          {voucher ? <VoucherPage id={meta.id} d={sampleVoucher(store)} c={c} /> : <OrderPages id={meta.id} d={order} c={c} />}
        </div>
      </div>
    </div>
  );
}
