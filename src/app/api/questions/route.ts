import { z } from "zod";
import { q, one } from "@/lib/db";
import { clientIp, jsonError } from "@/lib/req";

const Body = z.object({
  productId: z.number().int(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(20).optional().nullable(),
  question: z.string().trim().min(3).max(600),
});

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError("তথ্য সঠিক নয়");
  const d = p.data;
  const ip = clientIp(req);
  const recent = await one<{ n: number }>("SELECT count(*) n FROM product_questions WHERE ip = $1 AND created_at > now() - INTERVAL 1 HOUR", [ip]);
  if ((recent?.n ?? 0) >= 5) return jsonError("অনেক প্রশ্ন পাঠানো হয়েছে, পরে চেষ্টা করুন");
  await q("INSERT INTO product_questions(product_id, name, phone, question, ip) VALUES ($1,$2,$3,$4,$5)", [d.productId, d.name, d.phone || null, d.question, ip]);
  return Response.json({ ok: true });
}
