import Link from "next/link";
import { Inbox } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { setMessageStatus } from "../../actions/v6";

export const metadata = { title: "Form messages" };
const KINDS: Record<string, string> = { contact: "Contact", newsletter: "Newsletter", phone: "Call back" };

export default async function Page({ searchParams }: PageProps<"/admin/form-messages">) {
  await requireAdmin("customers");
  const sp = await searchParams;
  const kind = String(sp.kind ?? "");
  const box = sp.box === "archived" ? "archived" : "inbox";
  const rows = await q<{ id: number; kind: string; name: string | null; phone: string | null; email: string | null; message: string | null; page: string | null; status: string; created_at: string }>(
    `SELECT * FROM form_messages WHERE status ${box === "archived" ? "= 'archived'" : "<> 'archived'"} ${kind ? "AND kind = $1" : "AND ($1 = $1)"} ORDER BY id DESC LIMIT 300`,
    [kind || "x"],
  );
  const counts = await q<{ kind: string; n: number }>("SELECT kind, count(*) n FROM form_messages WHERE status <> 'archived' GROUP BY kind");
  const total = counts.reduce((a, c) => a + Number(c.n), 0);
  return (
    <div className="space-y-4">
      <PageHead title="Form messages" icon={Inbox} />
      <p className="text-sm text-slate-600 -mt-3">ওয়েবসাইটের কন্টাক্ট, নিউজলেটার ও কল-ব্যাক ফর্মে কাস্টমার যা লেখে সব এখানে আসে।</p>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/form-messages" className={`btn py-1.5 ${!kind && box === "inbox" ? "btn-brand" : "btn-ghost"}`}>সব ({total})</Link>
        {Object.entries(KINDS).map(([k, l]) => <Link key={k} href={`/admin/form-messages?kind=${k}`} className={`btn py-1.5 ${kind === k ? "btn-brand" : "btn-ghost"}`}>{l} ({counts.find((c) => c.kind === k)?.n ?? 0})</Link>)}
        <Link href="/admin/form-messages?box=archived" className={`btn py-1.5 ${box === "archived" ? "btn-brand" : "btn-ghost"}`}>Archived</Link>
      </div>
      <div className="card divide-y">
        {!rows.length ? <Empty text="এখনো কোনো মেসেজ নেই" /> : rows.map((r) => (
          <div key={r.id} className={`p-3 text-sm flex flex-wrap gap-3 ${r.status === "new" ? "bg-sky-50/60" : ""}`}>
            <div className="flex-1 min-w-60">
              <p className="font-semibold">{r.name || "নাম নেই"} <span className="badge bg-slate-100 ml-1">{KINDS[r.kind] ?? r.kind}</span>{r.status === "new" && <span className="badge bg-sky-100 text-sky-700 ml-1">নতুন</span>}</p>
              <p className="text-xs text-slate-500">{r.phone && <a href={`tel:${r.phone}`} className="text-brand">{r.phone}</a>}{r.email ? ` · ${r.email}` : ""} · {fmtDate(r.created_at)}{r.page ? ` · ${r.page}` : ""}</p>
              {r.message && <p className="mt-1 whitespace-pre-line">{r.message}</p>}
            </div>
            <div className="flex gap-1 items-start">
              {r.status === "new" && <form action={setMessageStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="read" /><Submit className="btn btn-ghost py-1 text-xs">পড়া হয়েছে</Submit></form>}
              <form action={setMessageStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={r.status === "archived" ? "read" : "archived"} /><Submit className="btn btn-ghost py-1 text-xs">{r.status === "archived" ? "ফেরত আনুন" : "Archive"}</Submit></form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
