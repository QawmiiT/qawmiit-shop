"use client";
import { useState } from "react";

export function ReviewForm({ productId }: { productId: number }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [rating, setRating] = useState(5);
  return state === "done" ? (
    <p className="mt-4 text-emerald-700 text-sm">ধন্যবাদ! আপনার রিভিউ যাচাইয়ের পর প্রকাশিত হবে।</p>
  ) : (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const f = new FormData(e.currentTarget);
        const res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ productId, rating, name: f.get("name"), phone: f.get("phone"), comment: f.get("comment") }),
        });
        setState(res.ok ? "done" : "error");
      }}
    >
      <p className="sm:col-span-2 font-semibold text-sm">রিভিউ লিখুন</p>
      <input name="name" required className="input" placeholder="আপনার নাম" aria-label="নাম" />
      <input name="phone" className="input" placeholder="মোবাইল (ঐচ্ছিক)" aria-label="মোবাইল" />
      <div className="sm:col-span-2 flex gap-1" role="radiogroup" aria-label="রেটিং">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? "text-amber-400" : "text-slate-300"}`} aria-label={`${n} star`}>★</button>
        ))}
      </div>
      <textarea name="comment" required className="input sm:col-span-2" rows={3} placeholder="আপনার মতামত" aria-label="মতামত" />
      <button className="btn btn-brand sm:col-span-2 sm:w-fit" disabled={state === "sending"}>{state === "sending" ? "পাঠানো হচ্ছে..." : "রিভিউ দিন"}</button>
      {state === "error" && <p className="text-rose-600 text-sm sm:col-span-2">সমস্যা হয়েছে, আবার চেষ্টা করুন।</p>}
    </form>
  );
}
