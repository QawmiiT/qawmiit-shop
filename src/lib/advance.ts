/** Advance (pay before delivery) for one unit of a product: Flat taka or % of its price. */
export function unitAdvance(type: string | null | undefined, value: number | null | undefined, price: number) {
  if (!type || !value || value <= 0) return 0;
  return type === "percent" ? Math.round((price * Math.min(value, 100)) / 100) : Math.min(value, price);
}

/** Zones outside Dhaka pay the "advance delivery charge" (Settings › Checkout). */
export const isOutsideDhaka = (zoneName: string | null | undefined) => !!zoneName && !/ভিতরে|inside/i.test(zoneName);
