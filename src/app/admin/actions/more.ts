"use server";
import { randomBytes } from "crypto";
import { hashKey } from "@/lib/api-auth";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, done, int, str, strOrNull, uniqueSlug } from "@/lib/admin";
import { slugify } from "@/lib/format";

/* ---------- bundles ---------- */
export async function saveBundle(form: FormData) {
  await requireAdmin("products");
  const id = int(form, "id");
  const name = str(form, "name");
  if (!name) return;
  const slug = await uniqueSlug("bundles", slugify(str(form, "slug") || name), id);
  const image = str(form, "image").split("\n")[0]?.trim() || null;
  const args = [
    name, slug, strOrNull(form, "description"), image, int(form, "price") ?? 0, Math.max(1, int(form, "item_count") ?? 3),
    form.getAll("product_ids").map(Number).filter(Boolean), bool(form, "active"),
  ];
  if (id) await q("UPDATE bundles SET name=$1, slug=$2, description=$3, image=$4, price=$5, item_count=$6, product_ids=$7, active=$8 WHERE id=$9", [...args, id]);
  else await q("INSERT INTO bundles(name, slug, description, image, price, item_count, product_ids, active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", args);
  done("bundles");
}
export async function deleteBundle(form: FormData) {
  await requireAdmin("products");
  await q("DELETE FROM bundles WHERE id=$1", [int(form, "id")]);
  done("bundles");
}

/* ---------- Integrations API keys ---------- */
export async function createApiKey(_: unknown, form: FormData): Promise<{ key?: string; error?: string }> {
  await requireAdmin("settings");
  const name = str(form, "name") || "API key";
  const scopes = form.getAll("scopes").map(String).filter((s) => /^(orders|products):(read|write)$/.test(s));
  const key = `qit_${randomBytes(24).toString("base64url")}`;
  await q("INSERT INTO api_keys(name, key_hash, prefix, scopes) VALUES ($1,$2,$3,$4)", [name, hashKey(key), key.slice(0, 10), (scopes.length ? scopes : ["orders:read", "products:read"]).join(",")]);
  done();
  return { key };
}
export async function revokeApiKey(form: FormData) {
  await requireAdmin("settings");
  await q("DELETE FROM api_keys WHERE id=$1", [int(form, "id")]);
  done();
}
