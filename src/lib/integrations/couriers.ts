import "server-only";
import type { Settings } from "../settings";

export type CourierOrder = {
  invoice: string;
  name: string;
  phone: string;
  address: string;
  cod: number;
  note?: string | null;
  itemCount: number;
  weightKg?: number;
  description?: string;
};
export type BookingResult = { ok: true; consignment: string; tracking: string; status: string } | { ok: false; error: string };

async function json(res: Response) {
  const t = await res.text();
  try {
    return JSON.parse(t);
  } catch {
    return { raw: t };
  }
}

/* ---------------- Steadfast (portal.packzy.com) ---------------- */
const SF = "https://portal.packzy.com/api/v1";
const sfHeaders = (c: Settings["couriers"]["steadfast"]) => ({ "Api-Key": c.apiKey, "Secret-Key": c.secretKey, "Content-Type": "application/json" });

async function steadfastBook(c: Settings["couriers"]["steadfast"], o: CourierOrder): Promise<BookingResult> {
  const res = await fetch(`${SF}/create_order`, {
    method: "POST",
    headers: sfHeaders(c),
    body: JSON.stringify({
      invoice: o.invoice,
      recipient_name: o.name,
      recipient_phone: o.phone,
      recipient_address: o.address,
      cod_amount: o.cod,
      note: o.note ?? "",
      item_description: o.description ?? "",
    }),
  });
  const d = await json(res);
  if (d?.status === 200 && d.consignment)
    return { ok: true, consignment: String(d.consignment.consignment_id), tracking: d.consignment.tracking_code, status: d.consignment.status };
  return { ok: false, error: d?.message || JSON.stringify(d?.errors ?? d).slice(0, 300) };
}

async function steadfastStatus(c: Settings["couriers"]["steadfast"], consignment: string) {
  const d = await json(await fetch(`${SF}/status_by_cid/${consignment}`, { headers: sfHeaders(c) }));
  return (d?.delivery_status as string) ?? null;
}

/* ---------------- Pathao (Aladdin merchant API) ---------------- */
const pathaoBase = (c: Settings["couriers"]["pathao"]) =>
  c.mode === "live" ? "https://api-hermes.pathao.com" : "https://courier-api-sandbox.pathao.com";
let pathaoToken: { token: string; exp: number } | null = null;

async function pathaoAuth(c: Settings["couriers"]["pathao"]) {
  if (pathaoToken && pathaoToken.exp > Date.now()) return pathaoToken.token;
  const d = await json(
    await fetch(`${pathaoBase(c)}/aladdin/api/v1/issue-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: c.clientId, client_secret: c.clientSecret, grant_type: "password", username: c.username, password: c.password }),
    }),
  );
  if (!d?.access_token) throw new Error("Pathao login failed");
  pathaoToken = { token: d.access_token, exp: Date.now() + (Number(d.expires_in || 3600) - 60) * 1000 };
  return pathaoToken.token;
}

async function pathaoBook(c: Settings["couriers"]["pathao"], o: CourierOrder): Promise<BookingResult> {
  const token = await pathaoAuth(c);
  const d = await json(
    await fetch(`${pathaoBase(c)}/aladdin/api/v1/orders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        store_id: Number(c.storeId),
        merchant_order_id: o.invoice,
        recipient_name: o.name,
        recipient_phone: o.phone,
        recipient_address: o.address,
        delivery_type: 48,
        item_type: 2,
        special_instruction: o.note ?? "",
        item_quantity: o.itemCount,
        item_weight: o.weightKg ?? 0.5,
        amount_to_collect: o.cod,
        item_description: o.description ?? "",
      }),
    }),
  );
  if (d?.data?.consignment_id) return { ok: true, consignment: d.data.consignment_id, tracking: d.data.consignment_id, status: d.data.order_status || "Pending" };
  return { ok: false, error: d?.message || JSON.stringify(d?.errors ?? d).slice(0, 300) };
}

/* ---------------- RedX (OpenAPI) ---------------- */
const redxBase = (c: Settings["couriers"]["redx"]) =>
  c.mode === "live" ? "https://openapi.redx.com.bd/v1.0.0-beta" : "https://sandbox.redx.com.bd/v1.0.0-beta";

async function redxBook(c: Settings["couriers"]["redx"], o: CourierOrder): Promise<BookingResult> {
  const d = await json(
    await fetch(`${redxBase(c)}/parcel`, {
      method: "POST",
      headers: { "API-ACCESS-TOKEN": `Bearer ${c.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name: o.name,
        customer_phone: o.phone,
        delivery_area: "",
        delivery_area_id: 0,
        customer_address: o.address,
        merchant_invoice_id: o.invoice,
        cash_collection_amount: String(o.cod),
        parcel_weight: Math.round((o.weightKg ?? 0.5) * 1000),
        instruction: o.note ?? "",
        value: o.cod,
        pickup_store_id: c.pickupStoreId ? Number(c.pickupStoreId) : undefined,
      }),
    }),
  );
  if (d?.tracking_id) return { ok: true, consignment: d.tracking_id, tracking: d.tracking_id, status: "pickup-pending" };
  return { ok: false, error: d?.message || JSON.stringify(d).slice(0, 300) };
}

export async function bookCourier(settings: Settings, courier: string, o: CourierOrder): Promise<BookingResult> {
  try {
    const c = settings.couriers;
    if (courier === "steadfast" && c.steadfast.enabled) return await steadfastBook(c.steadfast, o);
    if (courier === "pathao" && c.pathao.enabled) return await pathaoBook(c.pathao, o);
    if (courier === "redx" && c.redx.enabled) return await redxBook(c.redx, o);
    return { ok: false, error: `${courier} চালু করা নেই (Settings → Courier)` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function courierStatus(settings: Settings, courier: string, consignment: string) {
  try {
    if (courier === "steadfast") return await steadfastStatus(settings.couriers.steadfast, consignment);
  } catch {}
  return null;
}

export const ENABLED_COURIERS = (s: Settings) =>
  (["steadfast", "pathao", "redx"] as const).filter((k) => s.couriers[k].enabled);
