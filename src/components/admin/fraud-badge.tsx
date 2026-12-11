import type { FraudReport } from "@/lib/fraud";

export function FraudBadge({ f }: { f: FraudReport | null }) {
  if (!f) return null;
  const map = { new: ["bg-slate-100 text-slate-600", "নতুন"], low: ["bg-emerald-100 text-emerald-700", "নিরাপদ"], medium: ["bg-amber-100 text-amber-800", "সতর্ক"], high: ["bg-rose-100 text-rose-700", "ঝুঁকি"] } as const;
  const [cls, label] = map[f.risk];
  return (
    <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${cls}`} title={`${f.delivered}/${f.total} ডেলিভারড ${f.reasons.join(", ")}`}>
      {label}{f.successRate !== null ? ` ${f.successRate}%` : ""}
    </span>
  );
}
