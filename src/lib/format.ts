export const tk = (n: number | null | undefined) =>
  "৳" + Math.round(Number(n ?? 0)).toLocaleString("en-IN");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || `item-${Date.now()}`;

/** Normalise BD mobile numbers to 01XXXXXXXXX. Returns null if invalid. */
export function normalizePhone(raw: string): string | null {
  let p = (raw || "").replace(/[^\d]/g, "");
  // Bangla digits → latin
  p = p.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  if (p.startsWith("880")) p = p.slice(2);
  if (p.startsWith("88")) p = p.slice(2);
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
}

export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const effectivePrice = (p: { price: number; sale_price: number | null }) =>
  p.sale_price && p.sale_price > 0 && p.sale_price < p.price ? p.sale_price : p.price;

/** Order statuses, in the same order as the tabs on the Orders page. */
export const ORDER_STATUSES = [
  "pending",
  "processing",
  "confirmed",
  "ready",
  "shipped",
  "cancelled",
  "hold",
  "ship_later",
  "delivered",
  "returned",
  "lost",
  "fake",
  "custom1",
  "custom2",
  "custom3",
  "custom4",
  "custom5",
  "trash",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<string, string> = {
  pending: "New Orders",
  processing: "Processing",
  confirmed: "Confirmed",
  ready: "Ready To Delivery",
  shipped: "In-Courier",
  cancelled: "Cancelled",
  hold: "Hold",
  ship_later: "Ship Later",
  delivered: "Paid",
  returned: "Return",
  lost: "Lost",
  fake: "Fake",
  custom1: "Custom 1",
  custom2: "Custom 2",
  custom3: "Custom 3",
  custom4: "Custom 4",
  custom5: "Custom 5",
  trash: "Delete",
};

export const CUSTOM_STATUSES = ["custom1", "custom2", "custom3", "custom4", "custom5"];

/** Status list and labels with the shop's own custom statuses (Backend Customize). Unnamed custom statuses are hidden. */
export function statusSet(custom: Record<string, string> | undefined) {
  const label: Record<string, string> = { ...STATUS_LABEL };
  for (const k of CUSTOM_STATUSES) if (custom?.[k]?.trim()) label[k] = custom[k].trim();
  const list = ORDER_STATUSES.filter((s) => !CUSTOM_STATUSES.includes(s) || custom?.[s]?.trim());
  return { list, label };
}

/** Statuses that put the items back in stock. */
export const RESTOCK_STATUSES = ["cancelled", "returned", "fake", "trash"];

export const STATUS_COLOR: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  processing: "bg-indigo-100 text-indigo-800",
  ready: "bg-cyan-100 text-cyan-800",
  ship_later: "bg-fuchsia-100 text-fuchsia-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-rose-100 text-rose-800",
  returned: "bg-orange-100 text-orange-800",
  hold: "bg-slate-200 text-slate-700",
  lost: "bg-stone-200 text-stone-700",
  fake: "bg-red-200 text-red-800",
  trash: "bg-slate-300 text-slate-600",
  custom1: "bg-teal-100 text-teal-800",
  custom2: "bg-lime-100 text-lime-800",
  custom3: "bg-pink-100 text-pink-800",
  custom4: "bg-yellow-100 text-yellow-800",
  custom5: "bg-blue-100 text-blue-800",
};

/** timestamptz → value for <input type="datetime-local"> in Dhaka time. */
export const toLocalInput = (d: string | Date | null | undefined) =>
  d ? new Date(new Date(d).getTime() + 6 * 3600 * 1000).toISOString().slice(0, 16) : "";

/** Parse tiered cart discounts ("min | value | type" per line) and return the best matching discount. */
export function tierDiscount(d: { enabled: boolean; tiers: string }, subtotal: number) {
  if (!d.enabled) return 0;
  let best = 0;
  for (const line of d.tiers.split("\n")) {
    const [min, val, type] = line.split("|").map((x) => x.trim());
    if (!min || subtotal < Number(min)) continue;
    const amt = type === "percent" ? Math.round((subtotal * Number(val)) / 100) : Number(val);
    best = Math.max(best, amt || 0);
  }
  return Math.min(best, subtotal);
}
