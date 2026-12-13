import "server-only";
import { createHmac } from "crypto";
import { spawn } from "child_process";
import { existsSync } from "fs";
import { one } from "./db";
import type { Settings } from "./settings";

/** Order snapshot sent to webhooks and the API. */
export async function orderPayload(id: number) {
  return one(
    `SELECT o.id, o.order_no, o.name, o.phone, o.address, o.district, o.subtotal, o.shipping, o.discount, o.total, o.paid,
       o.payment_method, o.payment_status, o.status, o.source, o.courier, o.courier_tracking, o.created_at,
       (SELECT JSON_ARRAYAGG(JSON_OBJECT('product_id', i.product_id, 'name', i.name, 'variant', i.variant_name, 'price', i.price, 'qty', i.qty)) FROM order_items i WHERE i.order_id = o.id) AS items
     FROM orders o WHERE o.id = $1`,
    [id],
  );
}

/** POSTs a signed JSON event to the store's webhook URL (Settings › Integrations API). Never throws. */
export async function sendWebhook(s: Settings, event: string, data: { id: number; [k: string]: unknown }) {
  const { webhookUrl, webhookSecret, webhookEvents } = s.integrations;
  if (!webhookUrl || !webhookEvents.split(",").map((e) => e.trim()).includes(event)) return;
  try {
    const body = JSON.stringify({ event, at: new Date().toISOString(), data: { ...data, order: await orderPayload(data.id) } });
    const sig = createHmac("sha256", webhookSecret || "").update(body).digest("hex");
    await fetch(webhookUrl, { method: "POST", headers: { "content-type": "application/json", "x-signature": sig }, body, signal: AbortSignal.timeout(8000) });
  } catch (e) {
    console.error("[webhook]", (e as Error).message);
  }
}

/** Emails the store owner using the server's sendmail (available on cPanel hosting). Never throws. */
export async function emailStore(s: Settings, subject: string, text: string) {
  const to = s.backend.notifyEmail || s.store.email;
  if (!s.backend.emailNotify || !to) return;
  const bin = ["/usr/sbin/sendmail", "/usr/lib/sendmail"].find((b) => existsSync(b));
  if (!bin) return;
  const from = s.store.email || to;
  const msg = `From: ${s.store.name} <${from}>\nTo: ${to}\nSubject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=\nMIME-Version: 1.0\nContent-Type: text/plain; charset=UTF-8\n\n${text}\n`;
  await new Promise<void>((ok) => {
    const p = spawn(bin, ["-t", "-i"]);
    p.on("error", () => ok());
    p.on("close", () => ok());
    p.stdin.end(msg);
  });
}

/**
 * Auto Call: asks the store's IVR/voice provider to call the customer.
 * `callUrl` is the provider's HTTP API with placeholders; the provider reports the key press to /api/ivr.
 */
export async function placeCall(s: Settings, o: { id: number | string; orderNo: string; phone: string; total: number; name?: string }) {
  const a = s.autocall;
  if (!a.enabled || !a.callUrl) return;
  const { q } = await import("./db");
  const store = a.storeName || s.store.name;
  const msg = (t: string) => t.replace(/\{(name|order|total|store)\}/g, (_, k: string) => ({ name: o.name ?? "", order: o.orderNo, total: String(o.total), store })[k] ?? "");
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  const callback = `${site}/api/ivr?order=${o.orderNo}&key=${encodeURIComponent(a.secret)}`;
  const fill = (t: string, enc: boolean) =>
    t.replace(/\{(phone|order|total|store|callback|service|mode|message|serviceMessage)\}/g, (_, k: string) => {
      const v = { phone: o.phone, order: o.orderNo, total: String(o.total), store, callback, service: a.serviceNumber, mode: a.buttonMode, message: msg(a.welcomeText), serviceMessage: msg(a.serviceText) }[k] ?? "";
      return enc ? encodeURIComponent(v) : v;
    });
  let status = "placed";
  try {
    const r = await fetch(fill(a.callUrl, true), { signal: AbortSignal.timeout(10000) });
    if (!r.ok) status = "failed";
  } catch (e) {
    status = "failed";
    console.error("[autocall]", (e as Error).message);
  }
  await q("INSERT INTO call_logs(order_id, order_no, phone, status) VALUES ($1,$2,$3,$4)", [String(o.id), o.orderNo, o.phone, status]).catch(() => {});
}
