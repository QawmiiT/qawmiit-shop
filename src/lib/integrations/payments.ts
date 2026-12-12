import "server-only";
import type { Settings } from "../settings";

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/* ---------------- bKash Tokenized Checkout ---------------- */
const bkBase = (b: Settings["payments"]["bkash"]) =>
  b.mode === "live"
    ? "https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized/checkout"
    : "https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout";

async function bkToken(b: Settings["payments"]["bkash"]) {
  const r = await fetch(`${bkBase(b)}/token/grant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", username: b.username, password: b.password },
    body: JSON.stringify({ app_key: b.appKey, app_secret: b.appSecret }),
  });
  const d = await r.json();
  if (!d.id_token) throw new Error(d.statusMessage || "bKash token failed");
  return d.id_token as string;
}

export async function bkashCreate(b: Settings["payments"]["bkash"], orderNo: string, amount: number, phone: string) {
  const token = await bkToken(b);
  const r = await fetch(`${bkBase(b)}/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: token, "X-APP-Key": b.appKey },
    body: JSON.stringify({
      mode: "0011",
      payerReference: phone,
      callbackURL: `${site()}/api/payments/bkash/callback?order=${encodeURIComponent(orderNo)}`,
      amount: amount.toFixed(2),
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: orderNo,
    }),
  });
  const d = await r.json();
  if (!d.bkashURL) throw new Error(d.statusMessage || "bKash create failed");
  return d.bkashURL as string;
}

export async function bkashExecute(b: Settings["payments"]["bkash"], paymentID: string) {
  const token = await bkToken(b);
  const r = await fetch(`${bkBase(b)}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: token, "X-APP-Key": b.appKey },
    body: JSON.stringify({ paymentID }),
  });
  return (await r.json()) as { transactionStatus?: string; trxID?: string; amount?: string; merchantInvoiceNumber?: string; statusMessage?: string };
}

/* ---------------- SSLCommerz ---------------- */
const sslBase = (s: Settings["payments"]["sslcommerz"]) =>
  s.mode === "live" ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";

export async function sslInit(s: Settings["payments"]["sslcommerz"], o: { orderNo: string; amount: number; name: string; phone: string; address: string; email?: string }) {
  const cb = `${site()}/api/payments/sslcommerz/callback?order=${encodeURIComponent(o.orderNo)}`;
  const body = new URLSearchParams({
    store_id: s.storeId,
    store_passwd: s.storePass,
    total_amount: String(o.amount),
    currency: "BDT",
    tran_id: o.orderNo,
    success_url: cb,
    fail_url: cb,
    cancel_url: cb,
    ipn_url: cb,
    cus_name: o.name,
    cus_email: o.email || "customer@example.com",
    cus_add1: o.address,
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: o.phone,
    shipping_method: "NO",
    product_name: `Order ${o.orderNo}`,
    product_category: "general",
    product_profile: "general",
  });
  const r = await fetch(`${sslBase(s)}/gwprocess/v4/api.php`, { method: "POST", body });
  const d = await r.json();
  if (!d.GatewayPageURL) throw new Error(d.failedreason || "SSLCommerz init failed");
  return d.GatewayPageURL as string;
}

export async function sslValidate(s: Settings["payments"]["sslcommerz"], valId: string) {
  const u = new URL(`${sslBase(s)}/validator/api/validationserverAPI.php`);
  u.search = new URLSearchParams({ val_id: valId, store_id: s.storeId, store_passwd: s.storePass, format: "json" }).toString();
  return (await (await fetch(u)).json()) as { status?: string; tran_id?: string; amount?: string; bank_tran_id?: string };
}
