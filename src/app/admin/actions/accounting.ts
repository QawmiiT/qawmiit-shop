"use server";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { done, int, str, bool } from "@/lib/admin";
import { loadSettings } from "@/lib/settings";
import { postJournal, setupChart, syncOrderJournals, type Line } from "@/lib/accounting";

/** Validation problems go back to the page as ?err=… instead of an error screen. */
async function friendly(page: string, fn: () => Promise<unknown>) {
  let err = "";
  try {
    await fn();
  } catch (e) {
    unstable_rethrow(e);
    err = (e as Error).message || "সমস্যা হয়েছে";
  }
  if (err) redirect(`/admin/accounts/${page}?err=${encodeURIComponent(err.slice(0, 200))}`);
  done();
  redirect(`/admin/accounts/${page}`);
}

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const dateOf = (f: FormData) => (/^\d{4}-\d{2}-\d{2}$/.test(str(f, "date")) ? str(f, "date") : today());

export async function accSetup() {
  await requireAdmin("accounts:add");
  await setupChart();
  done();
}

export async function accSyncOrders() {
  const me = await requireAdmin("accounts:add");
  await syncOrderJournals(await loadSettings(), me.id);
  done();
}

export async function saveAccount(form: FormData) {
  const id = int(form, "id");
  await requireAdmin(id ? "accounts:edit" : "accounts:add");
  const type = ["asset", "liability", "equity", "income", "expense"].includes(str(form, "type")) ? str(form, "type") : "expense";
  const args = [str(form, "code"), str(form, "name"), type, bool(form, "is_bank"), int(form, "opening") ?? 0, !form.has("active:present") || bool(form, "active")];
  if (!args[0] || !args[1]) throw new Error("কোড ও নাম দিন");
  if (id) await q("UPDATE acc_accounts SET code=$1, name=$2, type=$3, is_bank=$4, opening=$5, active=$6 WHERE id=$7", [...args, id]);
  else await q("INSERT INTO acc_accounts(code, name, type, is_bank, opening, active) VALUES ($1,$2,$3,$4,$5,$6)", args);
  done();
}

/** Manual journal: rows account_N / debit_N / credit_N. */
export async function saveJournal(form: FormData) {
  await friendly("journal", async () => {
    const me = await requireAdmin("accounts:add");
    const lines: Line[] = [];
    for (let i = 0; i < 8; i++) {
      const accountId = int(form, `account_${i}`);
      if (accountId) lines.push({ accountId, debit: Math.max(0, int(form, `debit_${i}`) ?? 0), credit: Math.max(0, int(form, `credit_${i}`) ?? 0) });
    }
    await postJournal({ date: dateOf(form), ref: str(form, "ref") || null, memo: str(form, "memo") || null, by: me.id, lines });
  });
}

/** Expense: Dr expense account (+ VAT Payable for input VAT) / Cr bank-cash account. */
export async function saveExpense(form: FormData) {
  await friendly("expenses", async () => {
    const me = await requireAdmin("accounts:add");
    const amount = int(form, "amount") ?? 0;
    const vat = Math.min(Math.max(0, int(form, "vat") ?? 0), amount);
    const exp = int(form, "expense_account");
    const from = int(form, "paid_from");
    if (!exp || !from || amount <= 0) throw new Error("খরচের খাত, কোথা থেকে দেওয়া হলো ও টাকা দিন");
    const vatAcc = (await q<{ id: number }>("SELECT id FROM acc_accounts WHERE code = '2100'"))[0]?.id;
    const lines: Line[] = vat && vatAcc
      ? [{ accountId: exp, debit: amount - vat }, { accountId: vatAcc, debit: vat }, { accountId: from, credit: amount }]
      : [{ accountId: exp, debit: amount }, { accountId: from, credit: amount }];
    await postJournal({ date: dateOf(form), ref: str(form, "ref") || null, memo: str(form, "memo") || null, source: "expense", sourceId: crypto.randomUUID(), vat: vat && vatAcc ? vat : 0, by: me.id, lines });
  });
}

/** Bank/Cash transfer, e.g. bKash -> Bank. */
export async function saveTransfer(form: FormData) {
  await friendly("bank", async () => {
    const me = await requireAdmin("accounts:add");
    const amount = int(form, "amount") ?? 0;
    const from = int(form, "from");
    const to = int(form, "to");
    if (!from || !to || from === to || amount <= 0) throw new Error("দুইটা আলাদা একাউন্ট ও টাকা দিন");
    await postJournal({ date: dateOf(form), memo: str(form, "memo") || "Transfer", by: me.id, lines: [{ accountId: to, debit: amount }, { accountId: from, credit: amount }] });
  });
}

export async function deleteJournal(id: number) {
  await requireAdmin("accounts:delete");
  await q("DELETE FROM acc_journals WHERE id = $1", [id]);
  done();
}
