import { z } from "zod";
import { q } from "@/lib/db";
import { jsonError } from "@/lib/req";

const Body = z.object({
  productId: z.number().int(),
  rating: z.number().int().min(1).max(5),
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(20).optional().nullable(),
  comment: z.string().trim().min(2).max(1000),
});

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError("তথ্য সঠিক নয়");
  const d = p.data;
  await q("INSERT INTO reviews(product_id, name, phone, rating, comment) VALUES ($1,$2,$3,$4,$5)", [d.productId, d.name, d.phone || null, d.rating, d.comment]);
  return Response.json({ ok: true });
}
