import { timingSafeEqual } from "crypto";
import { one, q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { setOrderStatus } from "@/lib/order-status";
import { sendSms, fillTemplate } from "@/lib/integrations/messaging";

/** IVR provider callback: ?order=ORDER_NO&key=SECRET&digit=1 (GET or POST form/json). */
async function handle(req: Request) {
  const u = new URL(req.url);
  let p: Record<string, string> = Object.fromEntries(u.searchParams);
  if (req.method === "POST") {
    const ct = req.headers.get("content-type") || "";
    const body = ct.includes("json") ? await req.json().catch(() => ({})) : Object.fromEntries(await req.formData().catch(() => new FormData()));
    p = { ...p, ...(body as Record<string, string>) };
  }
  const s = await loadSettings();
  const secret = s.autocall.secret;
  const key = String(p.key || "");
  if (!secret || key.length !== secret.length || !timingSafeEqual(Buffer.from(key), Buffer.from(secret))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const o = await one<{ id: number; status: string; name: string; phone: string; order_no: string; total: number }>("SELECT id, status, name, phone, order_no, total FROM orders WHERE order_no = $1", [String(p.order || "")]);
  if (!o) return Response.json({ error: "not found" }, { status: 404 });
  const digit = String(p.digit ?? p.dtmf ?? "");
  const note = digit === "1" ? "কাস্টমার ১ চেপে কনফার্ম করেছে" : digit === "2" ? "কাস্টমার সার্ভিসে কথা বলতে চেয়েছে" : "কল ধরেনি / কিছু চাপেনি";
  await q("INSERT INTO order_logs(order_id, admin_id, action, note) VALUES ($1, NULL, 'auto_call', $2)", [o.id, note]);
  const callStatus = digit === "1" ? "confirmed" : digit === "2" ? "service" : "no_answer";
  let sms = false;
  if (digit === "1" && ["pending", "hold", "processing"].includes(o.status)) {
    await setOrderStatus([o.id], s.autocall.confirmStatus || "confirmed", null);
    if (s.autocall.smsOnConfirm && s.autocall.smsText) {
      sms = await sendSms(s, o.phone, fillTemplate(s.autocall.smsText, { name: o.name, order: o.order_no, total: o.total, store: s.autocall.storeName || s.store.name }));
    }
  }
  await q(
    "UPDATE call_logs SET status=$1, sms_sent=$2, updated_at=now() WHERE id = (SELECT id FROM (SELECT id FROM call_logs WHERE order_no=$3 ORDER BY id DESC LIMIT 1) t)",
    [callStatus, sms, o.order_no],
  );
  return Response.json({ ok: true });
}
export const GET = handle;
export const POST = handle;
