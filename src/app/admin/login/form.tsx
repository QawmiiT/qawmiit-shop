"use client";
import { useActionState } from "react";
import { login } from "../actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="phone">মোবাইল নম্বর</label>
        <input id="phone" name="phone" className="input" required inputMode="tel" autoComplete="username" />
      </div>
      <div>
        <label className="label" htmlFor="password">পাসওয়ার্ড</label>
        <input id="password" name="password" type="password" className="input" required autoComplete="current-password" />
      </div>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      <button className="btn btn-brand w-full" disabled={pending}>{pending ? "অপেক্ষা করুন..." : "লগইন"}</button>
    </form>
  );
}
