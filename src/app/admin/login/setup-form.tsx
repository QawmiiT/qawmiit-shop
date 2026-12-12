"use client";
import { useActionState } from "react";
import { setupOwner } from "../actions/auth";

export function SetupForm() {
  const [state, action, pending] = useActionState(setupOwner, null);
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm rounded bg-amber-50 text-amber-800 p-2">প্রথমবার সেটআপ: মালিকের (Owner) একাউন্ট তৈরি করুন।</p>
      <div>
        <label className="label" htmlFor="name">নাম</label>
        <input id="name" name="name" className="input" required autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="phone">মোবাইল নম্বর</label>
        <input id="phone" name="phone" className="input" required inputMode="tel" autoComplete="username" />
      </div>
      <div>
        <label className="label" htmlFor="password">পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)</label>
        <input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" />
      </div>
      <div>
        <label className="label" htmlFor="password2">আবার পাসওয়ার্ড</label>
        <input id="password2" name="password2" type="password" className="input" required minLength={8} autoComplete="new-password" />
      </div>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      <button className="btn btn-brand w-full" disabled={pending}>{pending ? "অপেক্ষা করুন..." : "একাউন্ট তৈরি করুন"}</button>
    </form>
  );
}
