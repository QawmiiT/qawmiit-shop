import "server-only";
import { q } from "../db";
import type { Settings } from "../settings";

export function fillTemplate(t: string, vars: Record<string, string | number>) {
  return t.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export async function sendSms(s: Settings, phone: string, message: string) {
  if (!s.sms.enabled) return false;
  let ok = false;
  try {
    let url: string;
    if (s.sms.provider === "bulksmsbd") {
      const u = new URL("https://bulksmsbd.net/api/smsapi");
      u.search = new URLSearchParams({ api_key: s.sms.apiKey, type: "text", number: `88${phone}`, senderid: s.sms.senderId, message }).toString();
      url = u.toString();
    } else {
      url = s.sms.customUrl.replace("{phone}", encodeURIComponent(phone)).replace("{message}", encodeURIComponent(message));
    }
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    ok = r.ok;
  } catch {
    ok = false;
  }
  await q("INSERT INTO message_logs(channel, recipient, message, status) VALUES ('sms', $1, $2, $3)", [phone, message, ok ? "sent" : "failed"]);
  return ok;
}
