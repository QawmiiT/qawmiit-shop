import { headers } from "next/headers";

/** The domain this install is running on, taken from the request (no config needed per site). */
export async function siteDomain() {
  const h = await headers();
  const raw = h.get("x-forwarded-host") || h.get("host") || "";
  return raw.split(",")[0].trim().replace(/:\d+$/, "").replace(/^www\./, "").toLowerCase() || "admin";
}

export async function SiteDomain({ className }: { className?: string }) {
  return <span className={className}>{await siteDomain()}</span>;
}
