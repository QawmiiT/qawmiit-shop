import { z } from "zod";
import { q } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { clientIp, jsonError } from "@/lib/req";

const Body = z.object({
  key: z.string().min(8).max(100),
  name: z.string().max(100).optional().default(""),
  phone: z.string(),
  address: z.string().max(500).optional().default(""),
  cart: z.array(z.any()).max(50),
  total: z.number().int().min(0).max(10_000_000),
});

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError("invalid");
  const phone = normalizePhone(p.data.phone);
  if (!phone) return jsonError("invalid phone");
  await q(
    `INSERT INTO incomplete_orders(session_key, name, phone, address, cart, total, ip)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON DUPLICATE KEY UPDATE status = CASE WHEN status = 'converted' THEN 'new' ELSE status END,
       name = VALUES(name), phone = VALUES(phone), address = VALUES(address),
       cart = VALUES(cart), total = VALUES(total), updated_at = CURRENT_TIMESTAMP(3)`,
    [p.data.key, p.data.name, phone, p.data.address, JSON.stringify(p.data.cart.slice(0, 50)), p.data.total, clientIp(req)],
  );
  return Response.json({ ok: true });
}
