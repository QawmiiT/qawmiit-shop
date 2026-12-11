import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { sslValidate } from "@/lib/integrations/payments";

async function handle(req: Request) {
  const u = new URL(req.url);
  const order = u.searchParams.get("order") || "";
  let valId = u.searchParams.get("val_id");
  if (req.method === "POST") {
    const f = await req.formData().catch(() => null);
    valId = (f?.get("val_id") as string) || valId;
  }
  if (valId) {
    const s = await loadSettings();
    const v = await sslValidate(s.payments.sslcommerz, valId);
    if ((v.status === "VALID" || v.status === "VALIDATED") && v.tran_id === order) {
      await q(
        `UPDATE orders SET paid = $1, payment_status = CASE WHEN $1 >= total THEN 'paid' ELSE 'partial' END, payment_trx = $2, updated_at = now() WHERE order_no = $3`,
        [Math.round(Number(v.amount)), v.bank_tran_id, order],
      );
    }
  }
  return Response.redirect(new URL(`/order/${encodeURIComponent(order)}`, req.url), 303);
}
export const GET = handle;
export const POST = handle;
