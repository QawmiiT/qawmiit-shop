"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { one, q } from "@/lib/db";
import { createSession, destroySession, getAdmin, deviceId } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/format";

async function logAccess(adminId: number | null, phone: string, action: "login" | "logout" | "failed") {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || null;
  await q("INSERT INTO admin_logins(admin_id, phone, action, ip, user_agent) VALUES ($1,$2,$3,$4,$5)", [adminId, phone, action, ip, h.get("user-agent")?.slice(0, 300) ?? null]).catch(() => {});
}

const attempts = new Map<string, { n: number; until: number }>();

export async function login(_: unknown, form: FormData) {
  const phone = normalizePhone(String(form.get("phone") || "")) || String(form.get("phone") || "");
  const password = String(form.get("password") || "");
  const a = attempts.get(phone);
  if (a && a.until > Date.now() && a.n >= 5) return { error: "অনেকবার ভুল হয়েছে, ১০ মিনিট পর চেষ্টা করুন" };
  const admin = await one<{ id: number; password_hash: string; role: string }>("SELECT id, password_hash, role FROM admins WHERE phone = $1 AND active", [phone]);
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    attempts.set(phone, { n: (a?.n ?? 0) + 1, until: Date.now() + 10 * 60 * 1000 });
    await logAccess(admin?.id ?? null, phone, "failed");
    return { error: "মোবাইল নম্বর বা পাসওয়ার্ড ভুল" };
  }
  attempts.delete(phone);
  // New device approval: staff and managers need the owner's OK for each new browser.
  const dev = await deviceId();
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || null;
  const isOwner = admin.role === "owner";
  await q(
    `INSERT INTO admin_devices(admin_id, device_id, user_agent, ip, approved) VALUES ($1,$2,$3,$4,$5)
     ON DUPLICATE KEY UPDATE last_seen_at = CURRENT_TIMESTAMP(3), ip = VALUES(ip), user_agent = VALUES(user_agent)`,
    [admin.id, dev, h.get("user-agent")?.slice(0, 300) ?? null, ip, isOwner],
  );
  const needApproval = !isOwner && (await loadSettings()).backend.deviceApproval;
  if (needApproval) {
    const d = await one<{ approved: boolean }>("SELECT approved FROM admin_devices WHERE admin_id = $1 AND device_id = $2", [admin.id, dev]);
    if (!d?.approved) {
      await logAccess(admin.id, phone, "failed");
      return { error: "এটি নতুন ডিভাইস। Owner, Login Security পেজ থেকে অ্যাপ্রুভ করলে লগইন করতে পারবেন।" };
    }
  }
  await q("UPDATE admins SET last_login_at = CURRENT_TIMESTAMP(3), last_seen_at = CURRENT_TIMESTAMP(3) WHERE id = $1", [admin.id]);
  await createSession(admin.id, needApproval ? dev : undefined);
  await logAccess(admin.id, phone, "login");
  redirect("/admin");
}

export async function logout() {
  const me = await getAdmin();
  if (me) await logAccess(me.id, me.phone, "logout");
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

/** Login Security: approve, block or remove a device. Owner only. */
export async function deviceAction(id: number, op: "approve" | "block" | "remove") {
  const me = await getAdmin();
  if (!me || me.role !== "owner") throw new Error("শুধু Owner ডিভাইস অ্যাপ্রুভ করতে পারবে");
  if (op === "remove") await q("DELETE FROM admin_devices WHERE id = $1", [id]);
  else await q("UPDATE admin_devices SET approved = $1 WHERE id = $2", [op === "approve", id]);
  const { refresh } = await import("next/cache");
  refresh();
}
