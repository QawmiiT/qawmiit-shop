"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

/** Re-renders the page every `seconds` while switched on (dashboard "Live" mode). */
export function LiveRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [on, seconds, router]);
  return (
    <button type="button" onClick={() => setOn((v) => !v)} className={`btn ${on ? "btn-brand" : "btn-ghost"}`} aria-pressed={on} title={`প্রতি ${seconds} সেকেন্ডে আপডেট`}>
      <RefreshCw size={16} className={on ? "animate-spin [animation-duration:3s]" : ""} /> {on ? "লাইভ চালু" : "লাইভ"}
    </button>
  );
}
