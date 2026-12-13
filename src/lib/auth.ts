import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one, q } from "./db";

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

export const DEVICE_COOKIE = "qit_dev";

/** This browser's device id (kept for a year), created on first use. */
export async function deviceId() {
  const jar = await cookies();
  let id = jar.get(DEVICE_COOKIE)?.value;
  if (!id || !/^[\w-]{16,64}$/.test(id)) {
    id = crypto.randomUUID();
    jar.set(DEVICE_COOKIE, id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  return id;
}

/** dev = device id when the login needed device approval; the session then ends if that device is revoked. */
export async function createSession(adminId: number, dev?: string) {
  const token = await new SignJWT(dev ? { sub: String(adminId), dev } : { sub: String(adminId) })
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
  return (await readToken(token))?.id ?? null;
}

async function readToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await secret());
    const id = Number(payload.sub);
    return id ? { id, dev: typeof payload.dev === "string" ? payload.dev : null } : null;
  } catch {
    return null;
  }
}

export async function getAdmin(): Promise<Admin | null> {
  const t = await readToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!t) return null;
  const admin = await one<Admin>(
    `SELECT id, name, phone, role, permissions FROM admins WHERE id = $1 AND active
       AND ($2 = '' OR EXISTS (SELECT 1 FROM admin_devices d WHERE d.admin_id = admins.id AND d.device_id = $2 AND d.approved))`,
    [t.id, t.dev ?? ""],
  );
  // "Online now / idle": remember the last activity, at most once a minute.
  if (admin) q("UPDATE admins SET last_seen_at = CURRENT_TIMESTAMP(3) WHERE id = $1 AND (last_seen_at IS NULL OR last_seen_at < now() - INTERVAL 1 MINUTE)", [admin.id]).catch(() => {});
  return admin;
}

/**
 * Permission check. Staff permissions are module keys: "orders" (old style, full access) or
 * "orders:view" / "orders:add" / "orders:edit" / "orders:delete" from the permission grid.
 * can(a, "orders") asks for view; can(a, "orders:edit") asks for one action.
 */
export function can(admin: Admin, perm: string) {
  if (admin.role === "owner" || admin.role === "manager") return true;
  const [mod, act] = perm.split(":");
  const p = admin.permissions;
  if (p.includes(mod)) return true;
  return act ? p.includes(perm) : p.includes(`${mod}:view`);
}

/** Order edit rights: the "orders:edit" permission plus the Backend Customize › Allow Order Edit switch for staff. */
export async function requireOrderEdit() {
  const admin = await requireAdmin("orders:edit");
  if (admin.role === "staff") {
    const { loadSettings } = await import("./settings");
    if (!(await loadSettings()).backend.staffOrderEdit) throw new Error("অর্ডার এডিটের অনুমতি বন্ধ আছে");
  }
  return admin;
}

/** Use in admin pages and server actions. Redirects to login when signed out. */
export async function requireAdmin(perm?: string): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (perm && !can(admin, perm)) throw new Error("আপনার এই কাজের অনুমতি নেই");
  return admin;
}
