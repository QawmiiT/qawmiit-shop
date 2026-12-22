"use client";
import { useState } from "react";

/** Contact / call-back form. Messages land in Admin › Form messages. */
export function ContactForm({ kind = "contact", title = "আমাদের মেসেজ দিন" }: { kind?: "contact" | "phone" | "newsletter"; title?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  if (state === "done") return <p className="card p-5 text-emerald-700">ধন্যবাদ! আমরা দ্রুত যোগাযোগ করব।</p>;
  return (
    <form
      className="card p-5 grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const f = new FormData(e.currentTarget);
        const res = await fetch("/api/forms", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ kind, name: f.get("name"), phone: f.get("phone"), email: f.get("email") || "", message: f.get("message"), page: location.pathname }),
        });
        if (!res.ok) setErr((await res.json().catch(() => ({}))).error || "সমস্যা হয়েছে");
        setState(res.ok ? "done" : "error");
      }}
    >
      <p className="sm:col-span-2 font-bold">{title}</p>
      <input name="name" className="input" placeholder="আপনার নাম" aria-label="নাম" />
      <input name="phone" required={kind !== "newsletter"} inputMode="tel" className="input" placeholder="মোবাইল নম্বর" aria-label="মোবাইল" />
      {kind !== "phone" && <input name="email" type="email" className="input sm:col-span-2" placeholder="ইমেইল (ঐচ্ছিক)" aria-label="ইমেইল" />}
      {kind === "contact" && <textarea name="message" required rows={4} className="input sm:col-span-2" placeholder="আপনার মেসেজ" aria-label="মেসেজ" />}
      <button className="btn btn-brand sm:col-span-2 sm:w-fit" disabled={state === "sending"}>{state === "sending" ? "পাঠানো হচ্ছে..." : kind === "phone" ? "আমাকে কল করুন" : "পাঠান"}</button>
      {state === "error" && <p className="text-rose-600 text-sm sm:col-span-2">{err}</p>}
    </form>
  );
}
