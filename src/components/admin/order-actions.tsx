"use client";
import Link from "next/link";
import { useTransition } from "react";
import { Eye, CheckCircle2, XCircle, PackageCheck, Loader2 } from "lucide-react";
import { changeStatus } from "@/app/admin/actions/orders";

const ACTIONS = [
  { st: "confirmed", label: "Confirm", icon: CheckCircle2, cls: "bg-emerald-600 hover:bg-emerald-700 text-white" },
  { st: "delivered", label: "Complete", icon: PackageCheck, cls: "bg-sky-600 hover:bg-sky-700 text-white" },
  { st: "cancelled", label: "Cancel", icon: XCircle, cls: "bg-rose-600 hover:bg-rose-700 text-white" },
] as const;

/** One-click order actions: open, confirm, complete (delivered/paid), cancel. */
export function OrderActions({ id, status, size = "sm", disabled, onDone }: { id: number; status: string; size?: "sm" | "lg"; disabled?: boolean; onDone?: () => void }) {
  const [pending, start] = useTransition();
  const big = size === "lg";
  const btn = `inline-flex items-center gap-1 rounded-lg font-semibold disabled:opacity-50 ${big ? "px-4 py-2 text-sm" : "px-2 py-1 text-[11px]"}`;
  const set = (st: string, label: string) => {
    if (st === "cancelled" && !confirm(`অর্ডারটি ${label} করবেন?`)) return;
    const fd = new FormData();
    fd.set("id", String(id));
    fd.set("status", st);
    start(async () => {
      await changeStatus(fd);
      onDone?.();
    });
  };
  return (
    <div className={`flex flex-wrap gap-1 ${big ? "gap-2" : ""}`}>
      {!big && (
        <Link href={`/admin/orders/${id}`} className={`${btn} bg-slate-800 hover:bg-slate-900 text-white`} title="অর্ডার খুলুন">
          <Eye size={big ? 16 : 12} /> Open
        </Link>
      )}
      {ACTIONS.filter((a) => a.st !== status).map((a) => (
        <button key={a.st} type="button" disabled={pending || disabled} onClick={() => set(a.st, a.label)} className={`${btn} ${a.cls}`} title={a.label}>
          {pending ? <Loader2 size={big ? 16 : 12} className="animate-spin" /> : <a.icon size={big ? 16 : 12} />} {a.label}
        </button>
      ))}
    </div>
  );
}
