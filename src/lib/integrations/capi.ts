import "server-only";
import { createHash } from "crypto";
import type { Settings } from "../settings";

const h = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

/** Facebook Conversions API (server-side). Uses the same event_id as the browser pixel for deduplication. */
export async function sendCapiEvent(
  s: Settings,
  ev: {
    name: string;
    eventId: string;
    url?: string;
    ip?: string | null;
    ua?: string | null;
    phone?: string;
    firstName?: string;
    fbp?: string;
    fbc?: string;
    value?: number;
    contentIds?: string[];
  },
) {
  const { fbPixelId, fbCapiToken, fbTestCode } = s.marketing;
  if (!fbPixelId || !fbCapiToken) return;
  const body = {
    data: [
      {
        event_name: ev.name,
        event_time: Math.floor(Date.now() / 1000),
        event_id: ev.eventId,
        action_source: "website",
        event_source_url: ev.url,
        user_data: {
          ph: ev.phone ? [h(`88${ev.phone}`)] : undefined,
          fn: ev.firstName ? [h(ev.firstName.split(" ")[0])] : undefined,
          country: [h("bd")],
          client_ip_address: ev.ip || undefined,
          client_user_agent: ev.ua || undefined,
          fbp: ev.fbp,
          fbc: ev.fbc,
        },
        custom_data: { currency: "BDT", value: ev.value, content_ids: ev.contentIds, content_type: "product" },
      },
    ],
    test_event_code: fbTestCode || undefined,
  };
  try {
    await fetch(`https://graph.facebook.com/v21.0/${fbPixelId}/events?access_token=${encodeURIComponent(fbCapiToken)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
  } catch {}
}
