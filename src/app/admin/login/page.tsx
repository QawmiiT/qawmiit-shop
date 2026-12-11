import { LoginForm } from "./form";
export const metadata = { title: "Admin Login", robots: { index: false } };
export default function Page() {
  return (
    <div className="min-h-screen grid place-items-center bg-slate-900 p-4">
      <div className="card w-full max-w-sm p-6">
        <p className="text-xl font-extrabold">Qawmi iT <span className="text-brand">Admin</span></p>
        <p className="text-sm text-slate-500 mb-5">আপনার একাউন্টে লগইন করুন</p>
        <LoginForm />
      </div>
    </div>
  );
}
