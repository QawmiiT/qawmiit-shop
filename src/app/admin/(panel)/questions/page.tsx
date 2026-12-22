import Link from "next/link";
import { HelpCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { answerQuestion, addQuestion, deleteQuestion } from "../../actions/v6";

export const metadata = { title: "Product Questions" };
const TABS = [["pending", "অপেক্ষমাণ"], ["approved", "প্রকাশিত"], ["rejected", "বাতিল"], ["spam", "স্প্যাম"]] as const;

export default async function Page({ searchParams }: PageProps<"/admin/questions">) {
  await requireAdmin("products");
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? String(sp.tab) : "pending";
  const [rows, counts, products] = await Promise.all([
    q<{ id: number; name: string; phone: string | null; question: string; answer: string | null; status: string; source: string; created_at: string; product: string; slug: string }>(
      "SELECT x.*, p.name product, p.slug FROM product_questions x JOIN products p ON p.id = x.product_id WHERE x.status = $1 ORDER BY x.id DESC LIMIT 200",
      [tab],
    ),
    q<{ status: string; n: number }>("SELECT status, count(*) n FROM product_questions GROUP BY status"),
    q<{ id: number; name: string }>("SELECT id, name FROM products WHERE active ORDER BY name LIMIT 2000"),
  ]);
  const n = (k: string) => counts.find((c) => c.status === k)?.n ?? 0;
  return (
    <div className="space-y-4">
      <PageHead title="Product Questions (প্রশ্ন-উত্তর)" icon={HelpCircle} />
      <p className="text-sm text-slate-600 -mt-3">কাস্টমার প্রোডাক্ট পেজে প্রশ্ন করলে এখানে আসবে। উত্তর দিয়ে প্রকাশ করলে সবাই দেখতে পাবে।</p>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => <Link key={k} href={`/admin/questions?tab=${k}`} className={`btn py-1.5 ${tab === k ? "btn-brand" : "btn-ghost"}`}>{l} ({n(k)})</Link>)}
      </div>
      <div className="card divide-y">
        {!rows.length ? <Empty text="এখানে কোনো প্রশ্ন নেই" /> : rows.map((r) => (
          <div key={r.id} className="p-4 space-y-2">
            <p className="text-xs text-slate-500"><Link href={`/product/${r.slug}`} target="_blank" className="text-brand">{r.product}</Link> · {r.name}{r.phone ? ` · ${r.phone}` : ""} · {fmtDate(r.created_at)}{r.source === "admin" ? " · আমরা লিখেছি" : ""}</p>
            <p className="font-semibold">প্রশ্ন: {r.question}</p>
            <form action={answerQuestion} className="grid sm:grid-cols-[1fr_auto_auto] gap-2 items-start">
              <input type="hidden" name="id" value={r.id} />
              <textarea name="answer" defaultValue={r.answer ?? ""} rows={2} className="input" placeholder="উত্তর লিখুন" aria-label="উত্তর" />
              <select name="status" defaultValue={r.status === "pending" ? "approved" : r.status} className="input" aria-label="স্ট্যাটাস">
                <option value="approved">প্রকাশ করুন</option><option value="pending">অপেক্ষমাণ</option><option value="rejected">বাতিল</option><option value="spam">স্প্যাম</option>
              </select>
              <Submit className="btn btn-brand py-2">সেভ</Submit>
            </form>
            <form action={deleteQuestion}><input type="hidden" name="id" value={r.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>
          </div>
        ))}
      </div>
      <Panel title="নিজে প্রশ্ন-উত্তর লিখুন (FAQ)">
        <form action={addQuestion} className="grid sm:grid-cols-2 gap-2 text-sm">
          <select name="product_id" required className="input" aria-label="প্রোডাক্ট"><option value="">প্রোডাক্ট বাছাই করুন</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <input name="name" className="input" placeholder="নাম (ঐচ্ছিক)" aria-label="নাম" />
          <input name="question" required className="input sm:col-span-2" placeholder="প্রশ্ন" aria-label="প্রশ্ন" />
          <textarea name="answer" required className="input sm:col-span-2" rows={2} placeholder="উত্তর" aria-label="উত্তর" />
          <Submit className="btn btn-brand py-2 sm:w-fit">যোগ করুন</Submit>
        </form>
      </Panel>
    </div>
  );
}
