import Link from "next/link";
import { LogOut, ExternalLink } from "lucide-react";
import { NavTree } from "./nav-tree";
import { getAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { logout } from "@/app/admin/actions/auth";
import { SiteBrand } from "./site-domain";

export async function Sidebar() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 h-16 flex items-center justify-between border-b border-slate-800">
        <SiteBrand twoLine className="text-white" imgClass="h-9 w-9! max-w-9! bg-white p-0.5" />
        <Link href="/" target="_blank" className="text-slate-400 hover:text-white" aria-label="সাইট দেখুন"><ExternalLink size={16} /></Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 text-sm">
        <NavTree allowed={admin.role === "owner" || admin.role === "manager" ? null : [...admin.permissions.filter((p) => !p.includes(":") || p.endsWith(":view")).map((p) => p.split(":")[0]), "self"]} />
      </nav>
      <form action={logout} className="border-t border-slate-800 p-3">
        <p className="text-xs text-slate-400 mb-2">{admin.name} · {admin.role}</p>
        <button className="flex items-center gap-2 text-slate-300 hover:text-white text-sm"><LogOut size={16} /> লগআউট</button>
      </form>
    </div>
  );
}
