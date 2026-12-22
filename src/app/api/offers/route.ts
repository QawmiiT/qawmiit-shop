import { getSmartOffers } from "@/lib/catalog";
import { one } from "@/lib/db";
import { normalizePhone } from "@/lib/format";

/** Active smart offers for the checkout preview; with ?phone= also says whether it is the customer's first order. */
export async function GET(req: Request) {
  const offers = await getSmartOffers();
  const phone = normalizePhone(new URL(req.url).searchParams.get("phone") ?? "");
  let isFirst: boolean | null = null;
  if (phone && offers.some((o) => o.type === "first_order"))
    isFirst = !(await one("SELECT 1 x FROM orders WHERE phone = $1 AND status <> 'cancelled' LIMIT 1", [phone]));
  return Response.json({ offers, isFirst }, { headers: { "cache-control": "no-store" } });
}
