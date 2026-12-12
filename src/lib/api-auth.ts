import "server-only";
import { createHash } from "crypto";
import { one, q } from "./db";

export const hashKey = (k: string) => createHash("sha256").update(k).digest("hex");

/** Checks `Authorization: Bearer qit_...` (or `x-api-key`) against stored keys and the needed scope. */
export async function apiAuth(req: Request, scope: string) {
  const raw = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || req.headers.get("x-api-key") || "";
  if (!raw.startsWith("qit_")) return null;
  const k = await one<{ id: number; scopes: string }>("SELECT id, scopes FROM api_keys WHERE key_hash = $1 AND active", [hashKey(raw)]);
  if (!k || !k.scopes.split(",").includes(scope)) return null;
  await q("UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP(3) WHERE id = $1", [k.id]);
  return k;
}

export const unauthorized = () => Response.json({ error: "Invalid API key or missing scope" }, { status: 401 });
