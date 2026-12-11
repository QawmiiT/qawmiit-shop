import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one } from "./db";

export const SESSION_COOKIE = "qit_admin";
let secretKey: Promise<Uint8Array> | null = null;

/** AUTH_SECRET if set; otherwise a random key generated once and kept in the database. */
function secret(): Promise<Uint8Array> {
  secretKey ??= (async () => {
    let s = process.env.AUTH_SECRET;
    if (!s) {
      const random = Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString("base64url");
      await one("INSERT IGNORE INTO app_secrets(`key`, value) VALUES ('auth', $1)", [random]);
      s = (await one<{ value: string }>("SELECT value FROM app_secrets WHERE `key` = 'auth'"))!.value;
    }
    return new TextEncoder().encode(s);
  })().catch((e) => {
    secretKey = null;
    throw e;
  });
  return secretKey;
}

export type Admin = { id: number; name: string; phone: string; role: "owner" | "manager" | "staff"; permissions: string[] };

export async function createSession(adminId: number) {
  const token = await new SignJWT({ sub: String(adminId) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(await secret());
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
    const { payload } = await jwtVerify(token, await secret());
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
