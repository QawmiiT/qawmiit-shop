import Link from "next/link";
import { LogOut, ExternalLink } from "lucide-react";
import { NAV } from "./nav";
import { getAdmin, can } from "@/lib/auth";
import { redirect } from "next/navigation";
import { logout } from "@/app/admin/actions/auth";
import { SideLink } from "./side-link";

export async function Sidebar() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 h-14 flex items-center justify-between border-b border-slate-800">
        <span className="font-extrabold text-white">Qawmi iT <span className="text-teal-400">Admin</span></span>
        <Link href="/" target="_blank" className="text-slate-400 hover:text-white" aria-label="সাইট দেখুন"><ExternalLink size={16} /></Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 text-sm">
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(admin, i.key));
          if (!items.length) return null;
          return (
            <div key={g.title} className="mb-3">
              <p className="px-4 text-[11px] uppercase tracking-wide text-slate-500 mb-1">{g.title}</p>
              {items.map((i) => (
                <SideLink key={i.href} href={i.href}>
                  <i.icon size={18} /> {i.label}
                </SideLink>
              ))}
            </div>
          );
        })}
      </nav>
      <form action={logout} className="border-t border-slate-800 p-3">
        <p className="text-xs text-slate-400 mb-2">{admin.name} · {admin.role}</p>
        <button className="flex items-center gap-2 text-slate-300 hover:text-white text-sm"><LogOut size={16} /> লগআউট</button>
      </form>
    </div>
  );
}
