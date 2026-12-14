import { Suspense } from "react";
import { connection } from "next/server";
import { one } from "@/lib/db";
import { LoginForm } from "./form";
import { SiteBrand } from "@/components/admin/site-domain";
import { SetupForm } from "./setup-form";

export const metadata = { title: "Admin Login", robots: { index: false } };

async function AuthForm() {
  await connection();
  const row = await one<{ n: number }>("SELECT count(*) AS n FROM admins");
  return row && row.n === 0 ? <SetupForm /> : <LoginForm />;
}

export default function Page() {
  return (
    <div className="min-h-screen grid place-items-center bg-slate-900 p-4">
      <div className="card w-full max-w-sm p-6">
        <div className="text-xl font-extrabold flex items-center gap-2"><Suspense fallback={null}><SiteBrand imgClass="h-9" /></Suspense> <span className="text-brand">Admin</span></div>
        <p className="text-sm text-slate-500 mb-5">আপনার একাউন্টে লগইন করুন</p>
        <Suspense fallback={<div className="h-48" />}>
          <AuthForm />
        </Suspense>
      </div>
    </div>
  );
}
