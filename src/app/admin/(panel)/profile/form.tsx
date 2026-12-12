"use client";
import { useActionState } from "react";
import { updateProfile } from "../../actions/extra";

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="space-y-3 text-sm">
      <p>লগইন মোবাইল: <b>{phone}</b></p>
      <div><label className="label" htmlFor="name">নাম</label><input id="name" name="name" defaultValue={name} className="input" /></div>
      <div><label className="label" htmlFor="email">ইমেইল</label><input id="email" name="email" type="email" defaultValue={email} className="input" /></div>
      <div><label className="label" htmlFor="cp">বর্তমান পাসওয়ার্ড</label><input id="cp" name="current_password" type="password" className="input" autoComplete="current-password" /></div>
      <div><label className="label" htmlFor="np">নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে)</label><input id="np" name="new_password" type="password" className="input" autoComplete="new-password" /></div>
      {state?.error && <p className="text-rose-600">{state.error}</p>}
      {state?.ok && <p className="text-emerald-700">✓ আপডেট হয়েছে</p>}
      <button className="btn btn-brand" disabled={pending}>{pending ? "..." : "সেভ করুন"}</button>
    </form>
  );
}
