"use client";
import { useTransition } from "react";
import { changeStatus } from "@/app/admin/actions/orders";
import { ORDER_STATUSES, STATUS_LABEL, STATUS_COLOR } from "@/lib/format";

/** Status dropdown on each order row: changes the status right away. */
export function RowStatus({ id, status }: { id: number; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="স্ট্যাটাস"
      form="__none"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const fd = new FormData();
        fd.set("id", String(id));
        fd.set("status", e.target.value);
        start(() => changeStatus(fd));
      }}
      className={`rounded-full border-0 px-2 py-1 text-xs font-semibold cursor-pointer ${STATUS_COLOR[status] ?? "bg-slate-100"} ${pending ? "opacity-50" : ""}`}
    >
      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
    </select>
  );
}
