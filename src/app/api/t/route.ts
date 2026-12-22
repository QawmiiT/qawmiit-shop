import { q, one } from "@/lib/db";

/** First-party visit/event counter for Admin › Insights. Stores no IP and no personal data. */
const SOURCES: [RegExp, string][] = [
  [/facebook|fb\.|instagram|messenger/i, "facebook"],
  [/google\./i, "google"],
  [/tiktok/i, "tiktok"],
  [/youtube/i, "youtube"],
];

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b.sid !== "string" || typeof b.path !== "string") return new Response(null, { status: 204 });
  const ua = req.headers.get("user-agent") || "";
  if (/bot|crawl|spider|lighthouse|headless/i.test(ua)) return new Response(null, { status: 204 });
  const event = ["view", "cart", "checkout", "purchase"].includes(b.event) ? b.event : "view";
  const path = String(b.path).slice(0, 190);
  let pid = Number(b.productId) || null;
  if (!pid && path.startsWith("/product/")) {
    const p = await one<{ id: number }>("SELECT id FROM products WHERE slug = $1", [decodeURIComponent(path.slice(9))]);
    pid = p?.id ?? null;
  }
  const utm = String(b.utm || "").toLowerCase();
  const ref = String(b.ref || "");
  const own = ref && new URL(req.url).host && ref.includes(new URL(req.url).host);
  const source = utm ? (SOURCES.find(([r]) => r.test(utm))?.[1] ?? utm.slice(0, 30)) : !ref || own ? "direct" : SOURCES.find(([r]) => r.test(ref))?.[1] ?? "other";
  await q("INSERT INTO page_views(sid, path, product_id, source, utm_campaign, device, event) VALUES ($1,$2,$3,$4,$5,$6,$7)", [
    b.sid.slice(0, 40), path, pid, source, String(b.campaign || "").slice(0, 120) || null, b.mobile ? "mobile" : "desktop", event,
  ]).catch(() => {});
  return new Response(null, { status: 204 });
}
