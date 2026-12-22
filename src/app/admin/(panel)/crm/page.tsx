import Link from "next/link";
import { Headset, Phone, PhoneCall, CalendarClock, CheckCircle2, UserPlus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { fmtDate, toLocalInput } from "@/lib/format";
import { PageHead, Panel, Stat, Empty } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { addLead, logLeadCall, assignLead, importIncompleteLeads } from "../../actions/v6";

export const metadata = { title: "CRM" };

const OUTCOMES = [
  ["ordered", "অর্ডার করেছে ✅"], ["callback", "পরে কল করতে বলেছে"], ["no_answer", "ধরেনি"], ["busy", "ব্যস্ত"],
  ["not_interested", "আগ্রহী না"], ["wrong_number", "ভুল নম্বর"],
] as const;
const STATUS: Record<string, string> = { new: "নতুন", called: "কল হয়েছে", follow_up: "ফলো-আপ", won: "অর্ডার", lost: "বাদ" };
type Lead = { id: number; name: string | null; phone: string; source: string; note: string | null; status: string; last_outcome: string | null; calls: number; assigned_to: number | null; staff: string | null; next_at: string | null; created_at: string };

export default async function Page({ searchParams }: PageProps<"/admin/crm">) {
  const me = await requireAdmin("orders");
  const sp = await searchParams;
  const view = ["queue", "all", "won", "lost"].includes(String(sp.view)) ? String(sp.view) : "queue";
  const mine = me.role === "staff" || sp.mine === "1";
  const who = mine ? "AND l.assigned_to = $1" : "AND ($1 = $1)";
  const where =
    view === "queue" ? "l.status IN ('new','called','follow_up') AND (l.next_at IS NULL OR l.next_at <= now() + INTERVAL 30 MINUTE)" :
    view === "won" ? "l.status = 'won'" : view === "lost" ? "l.status = 'lost'" : "1=1";
  const [leads, staff, st] = await Promise.all([
    q<Lead>(`SELECT l.*, a.name staff FROM crm_leads l LEFT JOIN admins a ON a.id = l.assigned_to WHERE ${where} ${who}
             ORDER BY (l.next_at IS NULL), l.next_at, l.id DESC LIMIT 200`, [me.id]),
    q<{ id: number; name: string }>("SELECT id, name FROM admins WHERE active ORDER BY name"),
    one<{ today: number; due: number; overdue: number; called: number; won: number }>(
      `SELECT
         SUM(DATE(l.created_at) = CURDATE()) today,
         SUM(l.status IN ('new','called','follow_up') AND (l.next_at IS NULL OR l.next_at <= now())) due,
         SUM(l.status = 'follow_up' AND l.next_at < now() - INTERVAL 1 HOUR) overdue,
         SUM(DATE(l.last_called_at) = CURDATE()) called,
         SUM(l.status = 'won' AND DATE(l.last_called_at) = CURDATE()) won
       FROM crm_leads l WHERE 1=1 ${who}`, [me.id]),
  ]);
  const N = (x: unknown) => Number(x ?? 0);
  return (
    <div className="space-y-4">
      <PageHead title="CRM · My queue" icon={Headset}>
        <form action={importIncompleteLeads}><Submit className="btn btn-ghost">ইনকমপ্লিট অর্ডার থেকে লিড আনুন</Submit></form>
      </PageHead>
      {sp.imported && <p className="text-sm text-emerald-700">{String(sp.imported)}টি নতুন লিড যোগ হয়েছে, স্টাফদের মধ্যে ভাগ করা হয়েছে।</p>}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Stat label="আজ নতুন লিড" value={N(st?.today)} icon={UserPlus} />
        <Stat label="এখন কল করার" value={N(st?.due)} icon={Phone} />
        <Stat label="দেরি হয়ে গেছে" value={N(st?.overdue)} icon={CalendarClock} />
        <Stat label="আজ কল হয়েছে" value={N(st?.called)} icon={PhoneCall} />
        <Stat label="আজ অর্ডার" value={N(st?.won)} icon={CheckCircle2} />
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {[["queue", "My queue (এখন কল)"], ["all", "সব লিড"], ["won", "অর্ডার হয়েছে"], ["lost", "বাদ"]].map(([k, l]) => (
          <Link key={k} href={`/admin/crm?view=${k}${mine && me.role !== "staff" ? "&mine=1" : ""}`} className={`btn py-1.5 ${view === k ? "btn-brand" : "btn-ghost"}`}>{l}</Link>
        ))}
        {me.role !== "staff" && <Link href={`/admin/crm?view=${view}${mine ? "" : "&mine=1"}`} className="btn btn-ghost py-1.5">{mine ? "সবার লিড দেখুন" : "শুধু আমার"}</Link>}
      </div>
      <div className="card divide-y">
        {!leads.length ? <Empty text="এখন কল করার মতো কিছু নেই। নতুন লিড যোগ করুন বা ইনকমপ্লিট অর্ডার থেকে আনুন।" /> : leads.map((l) => (
          <div key={l.id} className="p-3 grid lg:grid-cols-[1fr_2fr] gap-3 text-sm">
            <div>
              <p className="font-semibold">{l.name || "নাম নেই"} · <a href={`tel:${l.phone}`} className="text-brand">{l.phone}</a></p>
              <p className="text-xs text-slate-500">{STATUS[l.status] ?? l.status} · {l.source} · কল {l.calls} বার{l.next_at ? ` · ফলো-আপ ${fmtDate(l.next_at)}` : ""}</p>
              {l.note && <p className="text-xs mt-1 whitespace-pre-line">{l.note}</p>}
              <form action={assignLead} className="flex gap-1 mt-2">
                <input type="hidden" name="id" value={l.id} />
                <select name="assigned_to" defaultValue={l.assigned_to ?? ""} className="input py-1 text-xs" aria-label="স্টাফ">{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                <Submit className="btn btn-ghost py-1 text-xs">দিন</Submit>
              </form>
            </div>
            <form action={logLeadCall} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 items-start">
              <input type="hidden" name="id" value={l.id} />
              <select name="outcome" required className="input py-1.5" aria-label="কলের ফলাফল" defaultValue=""><option value="" disabled>কলের ফলাফল</option>{OUTCOMES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <input name="next_at" type="datetime-local" defaultValue={toLocalInput(l.next_at)} className="input py-1.5" aria-label="আবার কল কখন" title="পরে কল করতে বললে সময় দিন" />
              <Submit className="btn btn-brand py-1.5">সেভ</Submit>
              <input name="note" className="input py-1.5 sm:col-span-3" placeholder="নোট (ঐচ্ছিক)" aria-label="নোট" />
            </form>
          </div>
        ))}
      </div>
      <Panel title="নতুন লিড যোগ করুন">
        <form action={addLead} className="grid sm:grid-cols-6 gap-2 text-sm items-end">
          <input name="name" className="input" placeholder="নাম" aria-label="নাম" />
          <input name="phone" required className="input" placeholder="01XXXXXXXXX" aria-label="মোবাইল" />
          <select name="source" className="input" aria-label="সোর্স"><option value="manual">ম্যানুয়াল</option><option value="facebook">Facebook</option><option value="customer">পুরনো কাস্টমার</option><option value="form">ফর্ম</option></select>
          <select name="assigned_to" defaultValue={me.id} className="input" aria-label="স্টাফ">{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <input name="next_at" type="datetime-local" className="input" aria-label="কখন কল" />
          <Submit className="btn btn-brand py-2">যোগ করুন</Submit>
          <input name="note" className="input sm:col-span-6" placeholder="নোট" aria-label="নোট" />
        </form>
      </Panel>
    </div>
  );
}
