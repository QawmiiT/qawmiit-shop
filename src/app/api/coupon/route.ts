import { validateCoupon, OrderError } from "@/lib/orders";
import { normalizePhone } from "@/lib/format";
import { jsonError } from "@/lib/req";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (!b?.code) return jsonError("কুপন কোড দিন");
  try {
    const r = await validateCoupon(String(b.code), Number(b.subtotal) || 0, b.phone ? normalizePhone(String(b.phone)) : null);
    return Response.json(r);
  } catch (e) {
    return jsonError(e instanceof OrderError ? e.message : "কুপন যাচাই করা যায়নি");
  }
}
