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
  await q("UPDATE admins SET last_login_at = CURRENT_TIMESTAMP(3) WHERE id = $1", [admin.id]);
  await createSession(admin.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

/** First-run only: creates the owner account when no admin exists yet. */
export async function setupOwner(_: unknown, form: FormData) {
  const name = String(form.get("name") || "").trim() || "Owner";
  const phone = normalizePhone(String(form.get("phone") || ""));
  const password = String(form.get("password") || "");
  if (!phone) return { error: "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)" };
  if (password.length < 8) return { error: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে" };
  if (password !== String(form.get("password2") || "")) return { error: "দুইটা পাসওয়ার্ড মিলেনি" };
  const row = await one<{ id: number }>(
    `INSERT INTO admins(name, phone, password_hash, role)
     SELECT $1, $2, $3, 'owner' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM admins) RETURNING id`,
    [name, phone, await bcrypt.hash(password, 10)],
  );
  if (!row) return { error: "অ্যাডমিন আগেই তৈরি করা আছে, লগইন করুন" };
  await createSession(row.id);
  redirect("/admin");
}
