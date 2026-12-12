import { revalidateTag } from "next/cache";
import { exec } from "@/lib/db";
import { getAdmin } from "@/lib/auth";

const TAGS = ["settings", "categories", "products", "banners", "offers", "pages", "shipping", "landing", "blog", "bundles"];

/**
 * Rebuilds cached storefront data. Allowed for a signed-in admin, or once after the
 * server added demo data (a one-time flag in the database).
 */
export async function POST() {
  const admin = await getAdmin();
  if (!admin) {
    const r = await exec("DELETE FROM app_secrets WHERE `key` = 'cache_refresh'");
    if (r.rowCount === 0) return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  for (const t of TAGS) revalidateTag(t, { expire: 0 });
  return Response.json({ ok: true });
}
