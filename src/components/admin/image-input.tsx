"use client";
import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";

/** Uploads images to /api/upload and keeps their URLs in a hidden field (one per line). */
export function ImageInput({ name, defaultValue = [], multiple = true, label = "ছবি", onChange }: { name: string; defaultValue?: string[]; multiple?: boolean; label?: string; onChange?: (urls: string[]) => void }) {
  const [urls, setUrls] = useState<string[]>(defaultValue.filter(Boolean));
  const first = useRef(true);
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; });
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    cb.current?.(urls);
  }, [urls]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setErr("");
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(d.error);
    setUrls((u) => (multiple ? [...u, ...d.urls] : d.urls.slice(0, 1)));
  };
  return (
    <div>
      <p className="label">{label}</p>
      <input type="hidden" name={name} value={urls.join("\n")} />
      <div className="flex flex-wrap gap-2">
        {urls.map((u, i) => (
          <div key={u + i} className="relative w-20 h-20 rounded-lg overflow-hidden border bg-slate-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="w-full h-full object-cover" />
            <button type="button" onClick={() => setUrls((x) => x.filter((_, k) => k !== i))} className="absolute top-0.5 right-0.5 bg-white rounded-full p-0.5" aria-label="মুছুন"><X size={12} /></button>
            {i === 0 && multiple && <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] text-center">মেইন</span>}
          </div>
        ))}
        <label className="w-20 h-20 rounded-lg border-2 border-dashed grid place-items-center cursor-pointer text-slate-400 hover:text-teal-600 text-xs text-center">
          <span className="flex flex-col items-center"><Upload size={18} />{busy ? "..." : "আপলোড"}</span>
          <input type="file" accept="image/*" multiple={multiple} className="hidden" onChange={(e) => upload(e.target.files)} />
        </label>
      </div>
      <input
        className="input mt-2 text-xs"
        placeholder="অথবা ছবির URL পেস্ট করে Enter চাপুন"
        aria-label="ছবির URL"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            const v = e.currentTarget.value.trim();
            if (v) setUrls((u) => (multiple ? [...u, v] : [v]));
            e.currentTarget.value = "";
          }
        }}
      />
      {err && <p className="text-xs text-rose-600 mt-1">{err}</p>}
    </div>
  );
}
