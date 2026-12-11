import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one } from "./db";

export const SESSION_COOKIE = "qit_admin";
const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(s || "dev-only-change-me-please-32chars!!");
};

export type Admin = { id: number; name: string; phone: string; role: "owner" | "manager" | "staff"; permissions: string[] };

export async function createSession(adminId: number) {
  const token = await new SignJWT({ sub: String(adminId) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function verifyToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return Number(payload.sub) || null;
  } catch {
    return null;
  }
}

export async function getAdmin(): Promise<Admin | null> {
  const id = await verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id) return null;
  return one<Admin>("SELECT id, name, phone, role, permissions FROM admins WHERE id = $1 AND active", [id]);
}

export function can(admin: Admin, perm: string) {
  return admin.role === "owner" || admin.role === "manager" || admin.permissions.includes(perm);
}

/** Use in admin pages and server actions. Redirects to login when signed out. */
export async function requireAdmin(perm?: string): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (perm && !can(admin, perm)) throw new Error("আপনার এই কাজের অনুমতি নেই");
  return admin;
}
