/** Delivery charge helpers, shared by checkout (client) and order creation (server). */
export type ShipZone = { id: number; name: string; charge: number; w_half?: number | null; w_one?: number | null; w_two?: number | null; w_extra?: number | null };

export const hasWeightRates = (z: ShipZone) => z.w_half != null || z.w_one != null || z.w_two != null;

/** Charge for a zone. kg = total weight of "rate by weight" items; 0 means the flat zone charge. */
export function zoneCharge(z: ShipZone | null | undefined, kg = 0): number {
  if (!z) return 0;
  if (!(kg > 0) || !hasWeightRates(z)) return z.charge;
  const half = z.w_half ?? z.charge;
  const one = z.w_one ?? half;
  const two = z.w_two ?? one;
  if (kg <= 0.5) return half;
  if (kg <= 1) return one;
  if (kg <= 2) return two;
  return two + Math.ceil(kg - 2) * (z.w_extra ?? 0);
}
