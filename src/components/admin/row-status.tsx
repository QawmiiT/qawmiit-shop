"use client";
import { useTransition } from "react";
import { changeStatus } from "@/app/admin/actions/orders";
import { ORDER_STATUSES, STATUS_LABEL, STATUS_COLOR } from "@/lib/format";

/** Status dropdown on each order row: changes the status right away. */
export function RowStatus({ id, status, list = ORDER_STATUSES, label = STATUS_LABEL, disabled }: { id: number; status: string; list?: readonly string[]; label?: Record<string, string>; disabled?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="স্ট্যাটাস"
      form="__none"
      defaultValue={status}
      disabled={pending || disabled}
      onChange={(e) => {
        const fd = new FormData();
        fd.set("id", String(id));
        fd.set("status", e.target.value);
        start(() => changeStatus(fd));
      }}
      className={`rounded-full border-0 px-2 py-1 text-xs font-semibold cursor-pointer ${STATUS_COLOR[status] ?? "bg-slate-100"} ${pending ? "opacity-50" : ""}`}
    >
      {list.map((s) => <option key={s} value={s}>{label[s]}</option>)}
    </select>
  );
}
