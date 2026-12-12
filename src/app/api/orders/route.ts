import { createOrder, OrderError, OrderInput } from "@/lib/orders";
import { clientIp, jsonError } from "@/lib/req";

export async function POST(req: Request) {
  const parsed = OrderInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "তথ্য সঠিক নয়");
  try {
    const r = await createOrder(parsed.data, { ip: clientIp(req), ua: req.headers.get("user-agent"), url: req.headers.get("referer") ?? undefined });
    return Response.json({ orderNo: r.orderNo, total: r.total, eventId: r.eventId, paymentUrl: r.paymentUrl });
  } catch (e) {
    if (e instanceof OrderError) return jsonError(e.message);
    console.error(e);
    return jsonError("সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন", 500);
  }
}
