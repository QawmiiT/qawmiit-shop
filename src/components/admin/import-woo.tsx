"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";

/** Copies products (with images, categories, colour/size variants) from a WooCommerce website. */
export function ImportWoo() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const router = useRouter();
  async function run() {
    setBusy(true); setMsg("প্রোডাক্ট আর ছবি কপি হচ্ছে, কয়েক মিনিট লাগতে পারে...");
    const r = await fetch("/api/import/woo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }) });
    const d = await r.json().catch(() => ({ error: "সার্ভার সাড়া দেয়নি" }));
    setBusy(false);
    setMsg(d.error ? `❌ ${d.error}` : `✅ ${d.added}টি প্রোডাক্ট যোগ হয়েছে, ${d.skipped}টি আগে থেকেই ছিল। ছবি কপি: ${d.images}${d.remote ? `, লিংক হিসেবে: ${d.remote}` : ""}`);
    if (!d.error) router.refresh();
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost"><Download size={16} /> ইমপোর্ট</button>;
  return (
    <div className="card p-3 flex flex-wrap items-center gap-2 w-full sm:w-auto">
      <input className="input w-64!" placeholder="WooCommerce সাইট, যেমন example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
      <button type="button" disabled={busy || !url} onClick={run} className="btn btn-brand">{busy ? "ইমপোর্ট হচ্ছে..." : "ইমপোর্ট করুন"}</button>
      {msg && <p className="text-sm w-full">{msg}</p>}
    </div>
  );
}
