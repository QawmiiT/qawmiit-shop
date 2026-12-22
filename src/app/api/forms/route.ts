import { z } from "zod";
import { q, one } from "@/lib/db";
import { clientIp, jsonError } from "@/lib/req";
import { normalizePhone } from "@/lib/format";

const Body = z.object({
  kind: z.enum(["contact", "newsletter", "phone"]).default("contact"),
  name: z.string().trim().max(120).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email().max(191).optional().nullable().or(z.literal("")),
  message: z.string().trim().max(2000).optional().nullable(),
  page: z.string().max(191).optional().nullable(),
});

/** Contact / newsletter / call-me-back forms from the storefront. Shows in Admin › Form messages. */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError("তথ্য সঠিক নয়");
  const d = p.data;
  const phone = d.phone ? normalizePhone(d.phone) : null;
  if (!phone && !d.email) return jsonError("মোবাইল বা ইমেইল দিন");
  const ip = clientIp(req);
  const recent = await one<{ n: number }>("SELECT count(*) n FROM form_messages WHERE ip = $1 AND created_at > now() - INTERVAL 1 HOUR", [ip]);
  if ((recent?.n ?? 0) >= 5) return jsonError("অনেকবার পাঠানো হয়েছে, পরে চেষ্টা করুন");
  await q("INSERT INTO form_messages(kind, name, phone, email, message, page, ip) VALUES ($1,$2,$3,$4,$5,$6,$7)", [d.kind, d.name || null, phone, d.email || null, d.message || null, d.page || null, ip]);
  return Response.json({ ok: true });
}
