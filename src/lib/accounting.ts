import "server-only";
import { q, one, tx, type Tx } from "./db";
import type { Settings } from "./settings";

export type AccType = "asset" | "liability" | "equity" | "income" | "expense";
export const ACC_TYPES: [AccType, string][] = [
  ["asset", "সম্পদ (Asset)"],
  ["liability", "দায় (Liability)"],
  ["equity", "মূলধন (Equity)"],
  ["income", "আয় (Income)"],
  ["expense", "খরচ (Expense)"],
];
export type Account = { id: number; code: string; name: string; type: AccType; is_bank: boolean; opening: number; active: boolean };

/** Default chart of accounts for a Bangladeshi online shop. */
const DEFAULT_COA: [string, string, AccType, boolean?][] = [
  ["1000", "Cash (ক্যাশ)", "asset", true],
  ["1010", "bKash", "asset", true],
  ["1020", "Nagad", "asset", true],
  ["1030", "Bank Account", "asset", true],
  ["1100", "Courier Receivable (কুরিয়ারের কাছে পাওনা)", "asset"],
  ["1200", "Inventory (স্টক)", "asset"],
  ["2000", "Supplier Payable (সাপ্লায়ার দেনা)", "liability"],
  ["2100", "VAT Payable", "liability"],
  ["3000", "Owner's Capital (মূলধন)", "equity"],
  ["4000", "Product Sales (পণ্য বিক্রি)", "income"],
  ["4100", "Delivery Charge Income", "income"],
  ["4900", "Other Income", "income"],
  ["5000", "Cost of Goods Sold (বিক্রিত পণ্যের দাম)", "expense"],
  ["5100", "Sales Discount", "expense"],
  ["6000", "Facebook / Google Ads", "expense"],
  ["6100", "Office Rent (অফিস ভাড়া)", "expense"],
  ["6200", "Salary (বেতন)", "expense"],
  ["6300", "Courier Charge", "expense"],
  ["6400", "Packaging", "expense"],
  ["6500", "Utilities (বিদ্যুৎ, ইন্টারনেট)", "expense"],
  ["6900", "Other Expense", "expense"],
];

export async function accounts(activeOnly = false) {
  return q<Account>(`SELECT id, code, name, type, is_bank, opening, active FROM acc_accounts ${activeOnly ? "WHERE active" : ""} ORDER BY code`);
}

/** Creates the default chart of accounts (only codes that don't exist yet). */
export async function setupChart() {
  for (const [code, name, type, bank] of DEFAULT_COA) {
    await q("INSERT IGNORE INTO acc_accounts(code, name, type, is_bank) VALUES ($1,$2,$3,$4)", [code, name, type, !!bank]);
  }
}

const byCode = async (c: Tx, code: string) => (await c.query<{ id: number }>("SELECT id FROM acc_accounts WHERE code = $1", [code])).rows[0]?.id;

export type Line = { accountId: number; debit?: number; credit?: number };

/** Posts one balanced journal entry. Throws when debits and credits differ. */
export async function postJournal(
  e: { date: string; ref?: string | null; memo?: string | null; source?: string; sourceId?: string | null; vat?: number; by?: number | null; lines: Line[] },
  c?: Tx,
) {
  const lines = e.lines.filter((l) => (l.debit ?? 0) > 0 || (l.credit ?? 0) > 0);
  const dr = lines.reduce((a, l) => a + (l.debit ?? 0), 0);
  const cr = lines.reduce((a, l) => a + (l.credit ?? 0), 0);
  if (!lines.length || dr !== cr) throw new Error(`ডেবিট (${dr}) ও ক্রেডিট (${cr}) সমান হতে হবে`);
  const run = async (t: Tx) => {
    const r = await t.query<{ id: number }>(
      "INSERT INTO acc_journals(date, ref, memo, source, source_id, vat, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
      [e.date, e.ref ?? null, e.memo ?? null, e.source ?? "manual", e.sourceId ?? null, e.vat ?? 0, e.by ?? null],
    );
    const jid = r.rows[0].id;
    for (const l of lines) await t.query("INSERT INTO acc_lines(journal_id, account_id, debit, credit) VALUES ($1,$2,$3,$4)", [jid, l.accountId, l.debit ?? 0, l.credit ?? 0]);
    return jid;
  };
  return c ? run(c) : tx(run);
}

/** VAT inside an amount: inclusive prices hold VAT, exclusive ones get it added on top (we only record it). */
export function vatOf(amount: number, s: Settings["vat"]) {
  if (!s.enabled || !s.rate) return 0;
  return s.inclusive ? Math.round((amount * s.rate) / (100 + s.rate)) : Math.round((amount * s.rate) / 100);
}

/**
 * Auto journal for delivered (Paid) orders that have no entry yet:
 * Dr Courier Receivable (total) / Cr Sales, Delivery Income, VAT Payable, and Dr Discount;
 * Dr COGS / Cr Inventory for the purchase cost.
 */
export async function syncOrderJournals(s: Settings, by: number | null) {
  const orders = await q<{ id: string; order_no: string; d: string; subtotal: number; shipping: number; discount: number; total: number; cost: number }>(
    `SELECT o.id, o.order_no, DATE_FORMAT(CONVERT_TZ(o.created_at,'+00:00','+06:00'),'%Y-%m-%d') d, o.subtotal, o.shipping, o.discount, o.total,
       COALESCE((SELECT sum(COALESCE(i.cost,0)*i.qty) FROM order_items i WHERE i.order_id = o.id),0) cost
     FROM orders o WHERE o.status = 'delivered'
       AND NOT EXISTS (SELECT 1 FROM acc_journals j WHERE j.source = 'order' AND j.source_id = o.id)
     ORDER BY o.created_at LIMIT 500`,
  );
  let n = 0;
  for (const o of orders) {
    await tx(async (c) => {
      const [recv, sales, deliv, vatAcc, disc, cogs, inv] = await Promise.all(["1100", "4000", "4100", "2100", "5100", "5000", "1200"].map((k) => byCode(c, k)));
      if (!recv || !sales) throw new Error("আগে Setup থেকে Chart of Accounts তৈরি করুন");
      const salesVat = vatOf(o.subtotal - o.discount, s.vat);
      const delivVat = s.vat.deliveryVat ? vatOf(o.shipping, s.vat) : 0;
      const exVat = s.vat.inclusive ? 0 : salesVat + delivVat; // exclusive VAT is charged on top of the order total
      await postJournal(
        {
          date: o.d, ref: o.order_no, memo: `Order #${o.order_no}`, source: "order", sourceId: o.id, by,
          lines: [
            { accountId: recv, debit: o.total + exVat },
            { accountId: disc, debit: o.discount },
            { accountId: sales, credit: o.subtotal - (s.vat.inclusive ? salesVat : 0) },
            { accountId: deliv, credit: o.shipping - (s.vat.inclusive ? delivVat : 0) },
            { accountId: vatAcc, credit: salesVat + delivVat },
            { accountId: cogs, debit: o.cost },
            { accountId: inv, credit: o.cost },
          ],
        },
        c,
      );
    });
    n++;
  }
  return n;
}

/** Balance per account (debit - credit incl. opening) up to a date. */
export async function balances(to?: string, from?: string) {
  return q<Account & { dr: number; cr: number }>(
    `SELECT a.id, a.code, a.name, a.type, a.is_bank, a.opening, a.active,
       COALESCE(sum(l.debit),0) dr, COALESCE(sum(l.credit),0) cr
     FROM acc_accounts a
     LEFT JOIN acc_lines l ON l.account_id = a.id AND l.journal_id IN (SELECT id FROM acc_journals WHERE ($1 = '' OR date <= $1) AND ($2 = '' OR date >= $2))
     GROUP BY a.id ORDER BY a.code`,
    [to ?? "", from ?? ""],
  );
}

/** Natural balance: assets/expenses are debit balances, the rest credit balances. Opening is entered in the natural direction. */
export const natural = (a: { type: string; dr: number; cr: number; opening: number }, withOpening = true) =>
  (["asset", "expense"].includes(a.type) ? Number(a.dr) - Number(a.cr) : Number(a.cr) - Number(a.dr)) + (withOpening ? Number(a.opening) : 0);

export async function isSetUp() {
  return !!(await one<{ n: number }>("SELECT count(*) n FROM acc_accounts"))?.n;
}
