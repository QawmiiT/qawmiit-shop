"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { one, q } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";

const attempts = new Map<string, { n: number; until: number }>();

export async function login(_: unknown, form: FormData) {
  const phone = normalizePhone(String(form.get("phone") || "")) || String(form.get("phone") || "");
  const password = String(form.get("password") || "");
  const a = attempts.get(phone);
  if (a && a.until > Date.now() && a.n >= 5) return { error: "অনেকবার ভুল হয়েছে, ১০ মিনিট পর চেষ্টা করুন" };
  const admin = await one<{ id: number; password_hash: string }>("SELECT id, password_hash FROM admins WHERE phone = $1 AND active", [phone]);
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    attempts.set(phone, { n: (a?.n ?? 0) + 1, until: Date.now() + 10 * 60 * 1000 });
    return { error: "মোবাইল নম্বর বা পাসওয়ার্ড ভুল" };
  }
  attempts.delete(phone);
  await q("UPDATE admins SET last_login_at = now() WHERE id = $1", [admin.id]);
  await createSession(admin.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
