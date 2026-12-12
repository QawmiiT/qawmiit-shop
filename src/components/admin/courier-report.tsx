import { Truck } from "lucide-react";
import type { CourierReport } from "@/lib/integrations/courier-report";

const tone = (r: number | null) => (r === null ? "bg-slate-100 text-slate-600" : r >= 80 ? "bg-emerald-100 text-emerald-700" : r >= 50 ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-700");

/** Compact courier success ratio for order rows. */
export function CourierBadge({ r }: { r: CourierReport | null }) {
  if (!r) return null;
  const title = r.couriers.map((c) => `${c.courier}: ${c.error ? "error" : `${c.success}/${c.total}`}`).join(" · ");
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${tone(r.ratio)}`} title={title}>
      <Truck size={12} /> {r.total ? `${r.ratio}% (${r.success}/${r.total})` : r.couriers.length && r.couriers.every((c) => c.error) ? "চেক ব্যর্থ" : "নতুন"}
    </span>
  );
}

/** Full courier report with a bar per courier. */
export function CourierReportBox({ r }: { r: CourierReport }) {
  return (
    <div className="text-sm space-y-2">
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="bg-slate-50 rounded p-1"><b className="block text-base">{r.total}</b>মোট পার্সেল</div>
        <div className="bg-emerald-50 rounded p-1"><b className="block text-base">{r.success}</b>ডেলিভারড</div>
        <div className="bg-rose-50 rounded p-1"><b className="block text-base">{r.cancel}</b>ক্যান্সেল/রিটার্ন</div>
      </div>
      {r.couriers.map((c) => {
        const pct = c.total ? Math.round((c.success / c.total) * 100) : 0;
        return (
          <div key={c.courier}>
            <div className="flex justify-between text-xs"><span className="font-semibold">{c.courier}</span><span>{c.error ? <span className="text-rose-600" title={c.error}>সমস্যা: {c.error}</span> : `${c.success}/${c.total} (${pct}%)`}</span></div>
            <div className="h-2 rounded bg-rose-100 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${c.total ? pct : 0}%` }} /></div>
          </div>
        );
      })}
      <p className="text-[11px] text-slate-500">সব মার্চেন্টের কুরিয়ার হিস্টোরি · আপডেট: {new Date(r.checkedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</p>
    </div>
  );
}
