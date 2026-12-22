"use client";
import { useState } from "react";

export function QuestionForm({ productId }: { productId: number }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  if (state === "done") return <p className="mt-4 text-emerald-700 text-sm">ধন্যবাদ! উত্তর দেওয়ার পর প্রশ্নটি এখানে দেখাবে।</p>;
  return (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const f = new FormData(e.currentTarget);
        const res = await fetch("/api/questions", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ productId, name: f.get("name"), phone: f.get("phone"), question: f.get("question") }),
        });
        if (!res.ok) setErr((await res.json().catch(() => ({}))).error || "সমস্যা হয়েছে, আবার চেষ্টা করুন।");
        setState(res.ok ? "done" : "error");
      }}
    >
      <p className="sm:col-span-2 font-semibold text-sm">প্রশ্ন করুন</p>
      <input name="name" required minLength={2} className="input" placeholder="আপনার নাম" aria-label="নাম" />
      <input name="phone" className="input" placeholder="মোবাইল (ঐচ্ছিক)" aria-label="মোবাইল" />
      <textarea name="question" required minLength={3} className="input sm:col-span-2" rows={2} placeholder="এই পণ্য সম্পর্কে আপনার প্রশ্ন" aria-label="প্রশ্ন" />
      <button className="btn btn-brand sm:col-span-2 sm:w-fit" disabled={state === "sending"}>{state === "sending" ? "পাঠানো হচ্ছে..." : "প্রশ্ন পাঠান"}</button>
      {state === "error" && <p className="text-rose-600 text-sm sm:col-span-2">{err}</p>}
    </form>
  );
}
