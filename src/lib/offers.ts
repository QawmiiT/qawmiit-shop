/**
 * Smart offers: quantity packs, buy X get Y, free gift, first order, free delivery and pay-online savings.
 * Pure functions so the checkout (client) and createOrder (server) compute the same numbers.
 * The server always recomputes; the client only shows the preview.
 */

export const SMART_TYPES = ["qty", "bxgy", "gift", "first_order", "free_delivery", "pay_online", "addon"] as const;
export type SmartType = (typeof SMART_TYPES)[number];

export type QtyTier = { min: number; type: "percent" | "fixed"; value: number };
export type SmartConfig = {
  tiers?: QtyTier[]; // qty
  buy?: number; get?: number; getType?: "free" | "percent"; getValue?: number; // bxgy
  minTotal?: number; minItems?: number; giftProductId?: number; giftQty?: number; giftName?: string; // gift, free_delivery
  type?: "percent" | "fixed"; value?: number; max?: number; // first_order, pay_online
  addonProductId?: number; addonPrice?: number; addonName?: string; addonImage?: string; addonRegular?: number; // addon (checkout order bump)
  badge?: string; // optional text shown on the product page
};
export type SmartOffer = { id: number; type: SmartType; title: string; product_ids: number[]; config: SmartConfig };
export type OfferLine = { productId: number; qty: number; price: number };
export type OfferCtx = { isFirst?: boolean; payOnline?: boolean };
export type OfferResult = {
  discount: number;
  freeShipping: boolean;
  gifts: { productId: number; qty: number; name: string }[];
  applied: { id: number; title: string; amount: number }[];
};

const inScope = (o: SmartOffer, pid: number) => !o.product_ids?.length || o.product_ids.includes(pid);
const pct = (amount: number, p: number) => Math.round((amount * p) / 100);

/** Best quantity tier for a line: the highest `min` the quantity reaches. */
export function qtyTier(o: SmartOffer, qty: number): QtyTier | undefined {
  return (o.config.tiers ?? []).filter((t) => t.min > 0 && qty >= t.min).sort((a, b) => b.min - a.min)[0];
}

export function applyOffers(offers: SmartOffer[], lines: OfferLine[], ctx: OfferCtx = {}): OfferResult {
  const res: OfferResult = { discount: 0, freeShipping: false, gifts: [], applied: [] };
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const units = lines.reduce((a, l) => a + l.qty, 0);
  if (!lines.length) return res;
  for (const o of offers) {
    const c = o.config ?? {};
    const scoped = lines.filter((l) => inScope(o, l.productId));
    let amount = 0;
    switch (o.type) {
      case "addon":
        continue;
      case "qty":
        for (const l of scoped) {
          const t = qtyTier(o, l.qty);
          if (t) amount += t.type === "percent" ? pct(l.price * l.qty, t.value) : Math.min(l.price, t.value) * l.qty;
        }
        break;
      case "bxgy": {
        const buy = Math.max(1, c.buy ?? 1), get = Math.max(1, c.get ?? 1);
        for (const l of scoped) {
          const cheap = Math.floor(l.qty / (buy + get)) * get;
          if (cheap) amount += c.getType === "percent" ? pct(l.price * cheap, c.getValue ?? 0) : l.price * cheap;
        }
        break;
      }
      case "gift":
        if (scoped.length && subtotal >= (c.minTotal ?? 0) && c.giftProductId) {
          res.gifts.push({ productId: c.giftProductId, qty: Math.max(1, c.giftQty ?? 1), name: c.giftName || o.title });
          res.applied.push({ id: o.id, title: o.title, amount: 0 });
        }
        continue;
      case "free_delivery": {
        const sub = scoped.reduce((a, l) => a + l.price * l.qty, 0), n = scoped.reduce((a, l) => a + l.qty, 0);
        if (scoped.length && ((c.minTotal && sub >= c.minTotal) || (c.minItems && n >= c.minItems) || (!c.minTotal && !c.minItems))) {
          res.freeShipping = true;
          res.applied.push({ id: o.id, title: o.title, amount: 0 });
        }
        continue;
      }
      case "first_order":
        if (ctx.isFirst && subtotal >= (c.minTotal ?? 0)) amount = c.type === "fixed" ? c.value ?? 0 : pct(subtotal, c.value ?? 0);
        if (c.max) amount = Math.min(amount, c.max);
        break;
      case "pay_online":
        if (ctx.payOnline && subtotal >= (c.minTotal ?? 0)) amount = c.type === "percent" ? pct(subtotal, c.value ?? 0) : c.value ?? 0;
        if (c.max) amount = Math.min(amount, c.max);
        break;
    }
    if (amount > 0) {
      res.discount += amount;
      res.applied.push({ id: o.id, title: o.title, amount });
    }
  }
  res.discount = Math.min(res.discount, subtotal);
  void units;
  return res;
}

/** Short Bangla line for the product page, e.g. "২টা নিলে ১০% ছাড়". */
export function offerBadge(o: SmartOffer): string {
  const c = o.config ?? {};
  if (c.badge) return c.badge;
  const n = (x: number) => x.toLocaleString("bn-BD");
  switch (o.type) {
    case "qty":
      return (c.tiers ?? []).map((t) => `${n(t.min)}টা নিলে ${t.type === "percent" ? `${n(t.value)}% ছাড়` : `প্রতিটায় ৳${n(t.value)} ছাড়`}`).join(" · ");
    case "bxgy":
      return `${n(c.buy ?? 1)}টা কিনলে ${n(c.get ?? 1)}টা ${c.getType === "percent" ? `${n(c.getValue ?? 0)}% ছাড়ে` : "ফ্রি"}`;
    case "gift":
      return `${c.minTotal ? `৳${n(c.minTotal)}+ অর্ডারে ` : "এটা কিনলে "}${c.giftName || "গিফট"} উপহার`;
    case "free_delivery":
      return c.minTotal ? `৳${n(c.minTotal)}-এর বেশি অর্ডারে ফ্রি ডেলিভারি` : c.minItems ? `${n(c.minItems)}টা নিলে ফ্রি ডেলিভারি` : "ফ্রি ডেলিভারি";
    case "first_order":
      return `প্রথম অর্ডারে ${c.type === "fixed" ? `৳${n(c.value ?? 0)}` : `${n(c.value ?? 0)}%`} ছাড়${c.max ? `, ৳${n(c.max)} পর্যন্ত` : ""}`;
    case "addon":
      return `অর্ডারের সাথে ${c.addonName || "পণ্য"} মাত্র ৳${n(c.addonPrice ?? 0)}`;
    case "pay_online":
      return `অনলাইনে আগে পেমেন্ট করলে ${c.type === "percent" ? `${n(c.value ?? 0)}%` : `৳${n(c.value ?? 0)}`} ছাড়`;
  }
}
