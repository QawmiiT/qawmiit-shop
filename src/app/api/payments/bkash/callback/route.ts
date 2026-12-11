import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { bkashExecute } from "@/lib/integrations/payments";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const order = u.searchParams.get("order") || "";
  const paymentID = u.searchParams.get("paymentID");
  const status = u.searchParams.get("status");
  if (status === "success" && paymentID) {
    const s = await loadSettings();
    const r = await bkashExecute(s.payments.bkash, paymentID);
    if (r.transactionStatus === "Completed" && r.merchantInvoiceNumber === order) {
      await q(
        `UPDATE orders SET paid = $1, payment_status = CASE WHEN $1 >= total THEN 'paid' ELSE 'partial' END, payment_trx = $2, updated_at = now() WHERE order_no = $3`,
        [Math.round(Number(r.amount)), r.trxID, order],
      );
      await q("INSERT INTO order_logs(order_id, action, note) SELECT id, 'payment', $2 FROM orders WHERE order_no = $1", [order, `bKash ${r.trxID}`]);
    }
  }
  redirect(`/order/${encodeURIComponent(order)}`);
}
