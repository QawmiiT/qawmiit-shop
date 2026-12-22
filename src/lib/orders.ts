import "server-only";
import { zoneCharge, type ShipZone } from "./shipping";
import { unitAdvance, isOutsideDhaka } from "./advance";
import { randomUUID } from "crypto";
import { after } from "next/server";
import { z } from "zod";
import { q, one, tx } from "./db";
import { loadSettings, type Settings } from "./settings";
import { fraudReport, findDuplicate, isBlocked, recentCounts } from "./fraud";
import { effectivePrice, normalizePhone, tierDiscount, ORDER_STATUSES } from "./format";
import { emailStore, placeCall, sendWebhook } from "./webhooks";
import { courierReport } from "./integrations/courier-report";
import { sendSms, fillTemplate } from "./integrations/messaging";
import { sendCapiEvent } from "./integrations/capi";
import { bkashCreate, sslInit } from "./integrations/payments";
import { loadSmartOffers } from "./catalog";
import { applyOffers } from "./offers";

export const OrderInput = z.object({
  name: z.string().trim().min(2, "নাম দিন").max(100),
  phone: z.string(),
  address: z.string().trim().min(5, "ঠিকানা দিন").max(500),
  district: z.string().trim().max(120).optional(),
  bundleId: z.number().int().optional(),
  addons: z.array(z.number().int()).max(5).optional(),
  email: z.string().email().optional().or(z.literal("")),
  note: z.string().max(500).optional().default(""),
  trx: z.string().max(60).optional().default(""),
  zoneId: z.number().int().nullable().optional(),
  paymentMethod: z.enum(["cod", "bkash", "sslcommerz", "bkash_manual", "nagad_manual"]).default("cod"),
  coupon: z.string().max(40).optional(),
  items: z.array(z.object({ productId: z.number().int(), variantId: z.number().int().nullable().optional(), qty: z.number().int().min(1).max(100) })).min(1).max(50),
  sessionKey: z.string().max(100).optional(),
  landingId: z.number().int().optional(),
  fbp: z.string().max(200).optional(),
  fbc: z.string().max(300).optional(),
});
export type OrderInputT = z.infer<typeof OrderInput>;

export class OrderError extends Error {}

export async function validateCoupon(code: string, subtotal: number, phone: string | null) {
  const c = await one<{
    code: string; type: string; value: number; min_order: number; max_discount: number | null; usage_limit: number | null;
    per_phone_limit: number | null; used: number; free_shipping: boolean;
  }>(
    `SELECT * FROM coupons WHERE upper(code) = upper($1) AND active
       AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now())`,
    [code.trim()],
  );
  if (!c) throw new OrderError("কুপনটি সঠিক নয় বা মেয়াদ শেষ");
  if (c.usage_limit && c.used >= c.usage_limit) throw new OrderError("কুপনের ব্যবহার সীমা শেষ");
  if (subtotal < c.min_order) throw new OrderError(`কুপনের জন্য সর্বনিম্ন ${c.min_order} টাকার অর্ডার লাগবে`);
  if (c.per_phone_limit && phone) {
    const u = await one<{ n: number }>("SELECT count(*) n FROM orders WHERE phone = $1 AND upper(coupon_code) = upper($2) AND status <> 'cancelled'", [phone, c.code]);
    if ((u?.n ?? 0) >= c.per_phone_limit) throw new OrderError("আপনি এই কুপনটি ইতিমধ্যে ব্যবহার করেছেন");
  }
  let discount = c.type === "percent" ? Math.round((subtotal * c.value) / 100) : c.value;
  if (c.max_discount) discount = Math.min(discount, c.max_discount);
  return { code: c.code, discount: Math.min(discount, subtotal), freeShipping: c.free_shipping };
}

async function flashPrices(productIds: number[]) {
  const offers = await q<{ product_ids: number[]; discount_type: string; discount_value: number }>(
    `SELECT product_ids, discount_type, discount_value FROM offers WHERE type = 'flash' AND active
       AND (starts_at IS NULL OR starts_at <= now()) AND ends_at > now() AND JSON_OVERLAPS(product_ids, $1)`,
    [productIds],
  );
  return (pid: number, price: number) => {
    const o = offers.find((x) => x.product_ids.includes(pid));
    if (!o) return price;
    return Math.max(0, o.discount_type === "percent" ? Math.round(price * (1 - o.discount_value / 100)) : price - o.discount_value);
  };
}

type Ctx = { ip?: string | null; ua?: string | null; url?: string; source?: "web" | "landing" | "pos" | "manual"; adminId?: number; skipFraud?: boolean; status?: string };

export async function createOrder(input: OrderInputT, ctx: Ctx = {}) {
  const s = await loadSettings();
  const phone = normalizePhone(input.phone);
  if (!phone) throw new OrderError("সঠিক মোবাইল নম্বর দিন");
  const ip = ctx.ip ?? null;

  if (!ctx.skipFraud) {
    if (await isBlocked(phone, ip)) throw new OrderError("দুঃখিত, এই নম্বর থেকে অর্ডার গ্রহণ করা যাচ্ছে না। আমাদের কল করুন।");
    const rc = await recentCounts(phone, ip);
    if (s.fraud.maxOrdersPerPhonePerDay && rc.by_phone >= s.fraud.maxOrdersPerPhonePerDay) throw new OrderError("আজ এই নম্বর থেকে সর্বোচ্চ অর্ডার করা হয়েছে");
    if (ip && s.fraud.maxOrdersPerIpPerDay && rc.by_ip >= s.fraud.maxOrdersPerIpPerDay) throw new OrderError("অনেকগুলো অর্ডার হয়েছে, পরে চেষ্টা করুন");
  }

  // Load products & variants; prices are always computed on the server.
  const pids = [...new Set(input.items.map((i) => i.productId))];
  const products = await q<{ id: number; name: string; price: number; sale_price: number | null; cost_price: number | null; stock: number; free_shipping: boolean; is_digital: boolean; track_inventory: boolean; availability: string; weight: number | null; delivery_type: string; advance_type: string | null; advance_value: number | null }>(
    "SELECT id, name, price, sale_price, cost_price, stock, free_shipping, is_digital, track_inventory, availability, weight, delivery_type, advance_type, advance_value FROM products WHERE id IN ($1) AND active",
    [pids],
  );
  const vids = input.items.map((i) => i.variantId).filter(Boolean) as number[];
  const variants = vids.length
    ? await q<{ id: number; product_id: number; name: string; price: number | null; sale_price: number | null; stock: number }>(
        "SELECT id, product_id, name, price, sale_price, stock FROM product_variants WHERE id IN ($1)",
        [vids],
      )
    : [];
  const flash = await flashPrices(pids);
  const lines = input.items.map((i) => {
    const p = products.find((x) => x.id === i.productId);
    if (!p) throw new OrderError("একটি পণ্য আর পাওয়া যাচ্ছে না");
    const v = i.variantId ? variants.find((x) => x.id === i.variantId && x.product_id === p.id) : undefined;
    if (i.variantId && !v) throw new OrderError("ভ্যারিয়েন্ট পাওয়া যায়নি");
    const stock = v ? v.stock : p.stock;
    if (p.availability === "out_of_stock") throw new OrderError(`${p.name} এখন স্টকে নেই`);
    const tracked = !p.is_digital && p.track_inventory && !["pre_order", "in_stock"].includes(p.availability);
    if (tracked && stock < i.qty) throw new OrderError(`${p.name} স্টকে যথেষ্ট নেই`);
    const base = v ? { price: v.price ?? p.price, sale_price: v.sale_price ?? (v.price ? null : p.sale_price) } : p;
    const price = flash(p.id, effectivePrice(base));
    return { productId: p.id, variantId: v?.id ?? null, name: p.name, variantName: v?.name ?? null, price, cost: p.cost_price, qty: i.qty, total: price * i.qty, freeShipping: p.free_shipping, tracked,
      kg: p.delivery_type === "weight" ? Number(p.weight ?? 0) * i.qty : 0, adv: unitAdvance(p.advance_type, p.advance_value, price) * i.qty };
  });
  // Bundle: the customer fills a box from the bundle's products and pays one fixed price.
  if (input.bundleId) {
    const b = await one<{ name: string; price: number; item_count: number; product_ids: number[] }>(
      "SELECT name, price, item_count, product_ids FROM bundles WHERE id = $1 AND active",
      [input.bundleId],
    );
    if (!b) throw new OrderError("বান্ডেলটি আর পাওয়া যাচ্ছে না");
    const units = lines.reduce((a, l) => a + l.qty, 0);
    if (units !== b.item_count) throw new OrderError(`বান্ডেলে ঠিক ${b.item_count}টি পণ্য বাছাই করুন`);
    if (lines.some((l) => !b.product_ids.includes(l.productId))) throw new OrderError("বান্ডেলের বাইরের পণ্য দেওয়া যাবে না");
    // spread the bundle price over the units; the last line absorbs rounding
    const each = Math.floor(b.price / units);
    let left = b.price;
    lines.forEach((l, n) => {
      const lineTotal = n === lines.length - 1 ? left : each * l.qty;
      left -= lineTotal;
      l.total = lineTotal;
      l.price = Math.round(lineTotal / l.qty);
      l.variantName = [l.variantName, b.name].filter(Boolean).join(" · ");
    });
  }
  // Smart offers (quantity packs, buy X get Y, gifts, first order, free delivery, pay online, checkout add-ons). Not for fixed-price bundles.
  const smartList = input.bundleId || ctx.source === "pos" ? [] : await loadSmartOffers();
  for (const oid of [...new Set(input.addons ?? [])]) {
    const ad = smartList.find((o) => o.id === oid && o.type === "addon");
    const apid = ad?.config.addonProductId;
    if (!ad || !apid || lines.some((l) => l.productId === apid && l.price === ad.config.addonPrice)) continue;
    const ap = await one<{ id: number; name: string; cost_price: number | null; free_shipping: boolean; weight: number | null; delivery_type: string }>(
      "SELECT id, name, cost_price, free_shipping, weight, delivery_type FROM products WHERE id = $1 AND active AND availability <> 'out_of_stock'", [apid]);
    if (!ap) continue;
    const price = Math.max(0, ad.config.addonPrice ?? 0);
    lines.push({ productId: ap.id, variantId: null, name: ap.name, variantName: "চেকআউট অফার", price, cost: ap.cost_price, qty: 1, total: price, freeShipping: true, tracked: false,
      kg: ap.delivery_type === "weight" ? Number(ap.weight ?? 0) : 0, adv: 0 });
  }
  const subtotal = lines.reduce((a, l) => a + l.total, 0);
  if (s.backend.requireDistrict && !input.district && ctx.source !== "pos" && ctx.source !== "manual") throw new OrderError("থানা ও জেলা দিন");

  // Fraud Guard: max quantity per product for new and/or returning customers.
  if (s.fraud.qtyLimitEnabled && !ctx.skipFraud) {
    const prev = await one<{ n: number }>("SELECT count(*) n FROM orders WHERE phone = $1", [phone]);
    const isOld = (prev?.n ?? 0) > 0;
    if ((isOld && s.fraud.qtyLimitOldUsers) || (!isOld && s.fraud.qtyLimitNewUsers)) {
      const over = lines.find((l) => l.qty > s.fraud.maxQtyPerProduct);
      if (over) throw new OrderError(`একটি পণ্য সর্বোচ্চ ${s.fraud.maxQtyPerProduct} টি অর্ডার করা যাবে`);
    }
  }
  if (s.checkout.minOrder && subtotal < s.checkout.minOrder && ctx.source !== "pos") throw new OrderError(`সর্বনিম্ন অর্ডার ${s.checkout.minOrder} টাকা`);

  const isFirst = smartList.some((o) => o.type === "first_order") ? !(await one("SELECT 1 x FROM orders WHERE phone = $1 AND status <> 'cancelled' LIMIT 1", [phone])) : false;
  const smart = applyOffers(smartList, lines.map((l) => ({ productId: l.productId, qty: l.qty, price: l.price })), { isFirst, payOnline: input.paymentMethod !== "cod" });
  if (smart.gifts.length) {
    const gp = await q<{ id: number; name: string; cost_price: number | null }>("SELECT id, name, cost_price FROM products WHERE id IN ($1) AND active AND availability <> 'out_of_stock'", [smart.gifts.map((g) => g.productId)]);
    for (const g of smart.gifts) {
      const p = gp.find((x) => x.id === g.productId);
      if (p) lines.push({ productId: p.id, variantId: null, name: p.name, variantName: "উপহার", price: 0, cost: p.cost_price, qty: g.qty, total: 0, freeShipping: true, tracked: false, kg: 0, adv: 0 });
    }
  }
  let discount = Math.min(subtotal, tierDiscount(s.discounts, subtotal) + smart.discount);
  let couponCode: string | null = null;
  let couponFreeShip = false;
  if (input.coupon) {
    const c = await validateCoupon(input.coupon, subtotal, phone);
    discount = Math.min(subtotal, discount + c.discount);
    couponCode = c.code;
    couponFreeShip = c.freeShipping;
  }
  const zone = input.zoneId ? await one<ShipZone>("SELECT id, name, charge, w_half, w_one, w_two, w_extra FROM shipping_zones WHERE id = $1", [input.zoneId]) : null;
  const allFree = lines.filter((l) => l.price > 0).every((l) => l.freeShipping);
  const freeShip = ctx.source === "pos" || couponFreeShip || smart.freeShipping || allFree || (s.checkout.freeShippingOver > 0 && subtotal >= s.checkout.freeShippingOver);
  const shipping = freeShip ? 0 : zoneCharge(zone, lines.reduce((a, l) => a + l.kg, 0));
  const total = Math.max(0, subtotal + shipping - discount);
  const advance = ctx.source === "pos" || ctx.adminId ? 0 : Math.min(
    lines.reduce((a, l) => a + l.adv, 0) + (s.checkout.advanceForOutsideDhaka > 0 && isOutsideDhaka(zone?.name) ? s.checkout.advanceForOutsideDhaka : 0),
    total,
  );
  if (advance > 0 && input.paymentMethod === "cod" && !input.trx?.trim()) throw new OrderError(`${advance} টাকা অগ্রিম পাঠিয়ে Transaction ID দিন`);

  const fraud = await fraudReport(phone, s.fraud.minSuccessRate);
  if (!ctx.skipFraud && s.fraud.enabled && s.fraud.blockOnHighRisk && fraud.risk === "high")
    throw new OrderError("দুঃখিত, অনলাইনে অর্ডার গ্রহণ করা যাচ্ছে না। অনুগ্রহ করে কল করুন।");
  const duplicateOf = ctx.source === "pos" ? null : await findDuplicate(phone, pids, s.checkout.duplicateWindowHours || 24);

  const isManualPay = input.paymentMethod.endsWith("_manual");
  const online = ctx.source !== "pos" && ctx.source !== "manual";
  const holdForCall = online && s.autocall.enabled && s.autocall.fakeOrderCheck && input.paymentMethod === "cod";
  const defaultStatus = (ORDER_STATUSES as readonly string[]).includes(s.backend.defaultStatus) ? s.backend.defaultStatus : "pending";
  let assignee = ctx.adminId ?? null;
  if (!assignee && online && s.backend.autoAssign) {
    const a = await one<{ id: number }>(
      "SELECT a.id FROM admins a WHERE a.active AND a.role <> 'owner' ORDER BY (SELECT COALESCE(MAX(o.id),0) FROM orders o WHERE o.assigned_to = a.id), a.id LIMIT 1",
    );
    assignee = a?.id ?? null;
  }
  const order = await tx(async (c) => {
    const { rows: [{ id }] } = await c.query<{ id: number }>("SELECT NEXTVAL(order_seq) AS id");
    const prefix = String(s.sf?.basic?.orderPrefix ?? "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 8);
    const orderNo = `${prefix}${1000 + id}${Math.floor(10 + Math.random() * 90)}`;
    await c.query(
      `INSERT INTO customers(name, phone, email, address) VALUES ($1, $2, NULLIF($3,''), $4)
       ON DUPLICATE KEY UPDATE name = VALUES(name), address = VALUES(address), email = COALESCE(VALUES(email), email)`,
      [input.name, phone, input.email ?? "", input.address],
    );
    const cust = await c.query<{ id: number }>("SELECT id FROM customers WHERE phone = $1", [phone]);
    await c.query(
      `INSERT INTO orders(id, order_no, customer_id, name, phone, address, district, zone_id, note, subtotal, shipping, discount, total, paid,
         payment_method, payment_status, payment_trx, status, coupon_code, source, landing_id, ip, user_agent, fraud, duplicate_of, assigned_to, advance)
       VALUES ($1,$2,$3,$4,$5,$6,$26,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$27)`,
      [
        id, orderNo, cust.rows[0].id, input.name, phone, input.address, zone?.id ?? null, input.note || null, subtotal, shipping, discount, total,
        ctx.source === "pos" ? total : 0,
        input.paymentMethod,
        ctx.source === "pos" ? "paid" : isManualPay ? "unpaid" : "unpaid",
        input.trx || null,
        ctx.status ?? (ctx.source === "pos" ? "delivered" : duplicateOf || holdForCall ? "hold" : defaultStatus),
        couponCode, ctx.source ?? (input.landingId ? "landing" : "web"), input.landingId ?? null, ip, ctx.ua ?? null,
        JSON.stringify(fraud), duplicateOf, assignee, input.district || null, advance,
      ],
    );
    for (const l of lines) {
      await c.query(
        "INSERT INTO order_items(order_id, product_id, variant_id, name, variant_name, price, cost, qty, total) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [id, l.productId, l.variantId, l.name, l.variantName, l.price, l.cost, l.qty, l.total],
      );
      if (l.variantId && l.tracked) await c.query("UPDATE product_variants SET stock = stock - $1 WHERE id = $2", [l.qty, l.variantId]);
      await c.query("UPDATE products SET stock = stock - $2, sold = sold + $1 WHERE id = $3", [l.qty, l.tracked ? l.qty : 0, l.productId]);
    }
    if (couponCode) await c.query("UPDATE coupons SET used = used + 1 WHERE code = $1", [couponCode]);
    await c.query("UPDATE customers SET total_orders = total_orders + 1, total_spent = total_spent + $1 WHERE id = $2", [total, cust.rows[0].id]);
    await c.query("INSERT INTO order_logs(order_id, admin_id, action, note) VALUES ($1, $2, 'created', $3)", [id, ctx.adminId ?? null, `Source: ${ctx.source ?? "web"}`]);
    if (input.sessionKey) await c.query("UPDATE incomplete_orders SET status = 'converted', updated_at = now() WHERE session_key = $1", [input.sessionKey]);
    if (input.landingId) await c.query("UPDATE landing_pages SET views = views WHERE id = $1", [input.landingId]);
    return { id, orderNo };
  });

  const eventId = `order-${order.orderNo}`;
  after(async () => {
    if (s.sms.enabled && s.sms.onOrderPlaced && ctx.source !== "pos")
      await sendSms(s, phone, fillTemplate(s.sms.templates.placed, { name: input.name, order: order.orderNo, total, store: s.store.name }));
    if (ctx.source !== "pos")
      await sendCapiEvent(s, { name: "Purchase", eventId, url: ctx.url, ip, ua: ctx.ua, phone, firstName: input.name, fbp: input.fbp, fbc: input.fbc, value: total, contentIds: pids.map(String) });
    if (online && (s.autocall.onOrder || holdForCall)) await placeCall(s, { id: order.id, orderNo: order.orderNo, phone, total, name: input.name });
    await emailStore(
      s,
      `নতুন অর্ডার #${order.orderNo} - ${total} টাকা`,
      `${input.name} (${phone})\n${input.address}${input.district ? ", " + input.district : ""}\n\n${lines.map((l) => `${l.name}${l.variantName ? " (" + l.variantName + ")" : ""} x${l.qty} = ${l.total}`).join("\n")}\n\nমোট: ${total} টাকা`,
    );
    await sendWebhook(s, "order.created", { id: order.id });
    if (online && s.courierCheck.autoOnOrder) await courierReport(s, phone).catch(() => null);
  });

  let paymentUrl: string | null = null;
  if (input.paymentMethod === "bkash" && s.payments.bkash.enabled) paymentUrl = await bkashCreate(s.payments.bkash, order.orderNo, total, phone);
  if (input.paymentMethod === "sslcommerz" && s.payments.sslcommerz.enabled)
    paymentUrl = await sslInit(s.payments.sslcommerz, { orderNo: order.orderNo, amount: total, name: input.name, phone, address: input.address, email: input.email || undefined });

  return { ...order, total, eventId, paymentUrl };
}

export async function notifyStatus(s: Settings, orderId: number, status: string) {
  const o = await one<{ order_no: string; name: string; phone: string; total: number; courier_tracking: string | null }>(
    "SELECT order_no, name, phone, total, courier_tracking FROM orders WHERE id = $1",
    [orderId],
  );
  if (!o || !s.sms.enabled) return;
  const vars = { name: o.name, order: o.order_no, total: o.total, tracking: o.courier_tracking ?? "", store: s.store.name };
  if (status === "confirmed" && s.sms.onOrderConfirmed) await sendSms(s, o.phone, fillTemplate(s.sms.templates.confirmed, vars));
  if (status === "shipped" && s.sms.onOrderShipped) await sendSms(s, o.phone, fillTemplate(s.sms.templates.shipped, vars));
}

export const newEventId = () => randomUUID();
