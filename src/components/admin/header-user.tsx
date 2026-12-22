import Link from "next/link";
import { Bell } from "lucide-react";
import { getAdmin, can } from "@/lib/auth";
import { one } from "@/lib/db";

/** Header bell (new/pending orders count) and the signed-in user's chip. */
export async function HeaderUser() {
  const admin = await getAdmin();
  if (!admin) return null;
  const pending = can(admin, "orders") ? (await one<{ n: number }>("SELECT count(*) n FROM orders WHERE status = 'pending'"))?.n ?? 0 : 0;
  const ini = admin.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "A";
  return (
    <div className="flex items-center gap-2 shrink-0">
      {can(admin, "orders") && (
        <Link href="/admin/orders?status=pending" className="relative p-2 rounded-full hover:bg-slate-100" aria-label={`নতুন অর্ডার ${pending}টি`} title="নতুন অর্ডার">
          <Bell size={20} />
          {pending > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold grid place-items-center">{pending > 99 ? "99+" : pending}</span>}
        </Link>
      )}
      <Link href="/admin/profile" className="hidden md:flex items-center gap-2 rounded-full pl-1 pr-3 py-1 hover:bg-slate-100">
        <span className="w-8 h-8 rounded-full bg-brand text-white grid place-items-center text-xs font-bold">{ini}</span>
        <span className="leading-tight"><span className="block text-sm font-semibold max-w-32 truncate">{admin.name}</span><span className="block text-[11px] text-slate-500 capitalize">{admin.role}</span></span>
      </Link>
    </div>
  );
}
