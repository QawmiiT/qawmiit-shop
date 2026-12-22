"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Copy, Check, Loader2 } from "lucide-react";

export function MediaUpload() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <label className="btn btn-brand cursor-pointer">
      {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} আপলোড
      <input
        type="file"
        multiple
        accept="image/*"
        className="sr-only"
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])];
          if (!files.length) return;
          setBusy(true);
          setErr("");
          const fd = new FormData();
          files.forEach((f) => fd.append("files", f));
          const res = await fetch("/api/upload", { method: "POST", body: fd });
          if (!res.ok) setErr((await res.json().catch(() => ({}))).error || "আপলোড হয়নি");
          setBusy(false);
          e.target.value = "";
          router.refresh();
        }}
      />
      {err && <span className="text-xs text-rose-100">{err}</span>}
    </label>
  );
}

export function CopyLink({ url }: { url: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="text-xs text-brand flex items-center gap-1"
      onClick={() => {
        navigator.clipboard.writeText(new URL(url, location.origin).href);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
    >
      {ok ? <Check size={12} /> : <Copy size={12} />} {ok ? "কপি হয়েছে" : "লিংক"}
    </button>
  );
}
