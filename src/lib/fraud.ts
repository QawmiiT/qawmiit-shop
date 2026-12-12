import "server-only";
import { one, q } from "./db";

export type FraudReport = {
  total: number;
  delivered: number;
  cancelled: number;
  returned: number;
  successRate: number | null; // % delivered of finished orders
  risk: "new" | "low" | "medium" | "high";
  blocked: boolean;
  reasons: string[];
};

export async function isBlocked(phone: string | null, ip: string | null) {
  const r = await one<{ c: number }>(
    "SELECT count(*) c FROM blocklist WHERE (type = 'phone' AND value = $1) OR (type = 'ip' AND value = $2)",
    [phone ?? "", ip ?? ""],
  );
  return (r?.c ?? 0) > 0;
}

/** Score a phone number from this shop's own delivery history. */
export async function fraudReport(phone: string, minSuccessRate = 50): Promise<FraudReport> {
  const [h, blocked, cust] = await Promise.all([
    one<{ total: number; delivered: number; cancelled: number; returned: number }>(
      `SELECT count(*) total,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) delivered,
        COUNT(CASE WHEN status IN ('cancelled','fake') THEN 1 END) cancelled,
        COUNT(CASE WHEN status = 'returned' THEN 1 END) returned
       FROM orders WHERE phone = $1`,
      [phone],
    ),
    isBlocked(phone, null),
    one<{ blocked: boolean }>("SELECT blocked FROM customers WHERE phone = $1", [phone]),
  ]);
  const t = h ?? { total: 0, delivered: 0, cancelled: 0, returned: 0 };
  const finished = t.delivered + t.cancelled + t.returned;
  const successRate = finished ? Math.round((t.delivered / finished) * 100) : null;
  const reasons: string[] = [];
  let risk: FraudReport["risk"] = "new";
  if (successRate !== null) {
    risk = successRate >= 80 ? "low" : successRate >= minSuccessRate ? "medium" : "high";
    if (successRate < minSuccessRate) reasons.push(`সফল ডেলিভারি মাত্র ${successRate}%`);
  }
  if (t.returned >= 2) {
    reasons.push(`${t.returned} বার রিটার্ন`);
    if (risk === "low") risk = "medium";
  }
  const isBlockedAny = blocked || !!cust?.blocked;
  if (isBlockedAny) {
    reasons.push("ব্লকলিস্টে আছে");
    risk = "high";
  }
  return { ...t, successRate, risk, blocked: isBlockedAny, reasons };
}

export async function recentCounts(phone: string, ip: string | null) {
  const r = await one<{ by_phone: number; by_ip: number }>(
    `SELECT COUNT(CASE WHEN phone = $1 THEN 1 END) by_phone, COUNT(CASE WHEN ip = $2 THEN 1 END) by_ip
     FROM orders WHERE created_at > now() - INTERVAL 24 HOUR`,
    [phone, ip ?? ""],
  );
  return r ?? { by_phone: 0, by_ip: 0 };
}

export async function findDuplicate(phone: string, productIds: number[], hours: number) {
  const r = await one<{ id: number }>(
    `SELECT o.id FROM orders o WHERE o.phone = $1 AND o.created_at > now() - INTERVAL $2 HOUR
       AND o.status IN ('pending','confirmed','hold')
       AND EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.id AND i.product_id IN ($3))
     ORDER BY o.id DESC LIMIT 1`,
    [phone, String(hours), productIds],
  );
  return r?.id ?? null;
}

export async function listBlocked() {
  return q<{ id: number; type: string; value: string; reason: string | null; created_at: string }>("SELECT * FROM blocklist ORDER BY id DESC");
}
