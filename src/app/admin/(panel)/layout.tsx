import { Suspense } from "react";
import { Menu, Globe } from "lucide-react";
import { SiteBrand } from "@/components/admin/site-domain";
import { Sidebar } from "@/components/admin/sidebar";
import { NewOrderAlert } from "@/components/admin/new-order-alert";
import { AdminSearch } from "@/components/admin/admin-search";
import { HeaderUser } from "@/components/admin/header-user";

/** Admin pages read the session on every request; instant (prefetched) navigation is not expected here. */
export const instant = false;

export const metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen flex bg-slate-100">
      <input id="nav-toggle" type="checkbox" className="peer hidden" />
      <aside className="fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 -translate-x-full peer-checked:translate-x-0 lg:translate-x-0 transition-transform no-print">
        <Suspense fallback={<div className="p-4 text-slate-500 text-sm">...</div>}>
          <Sidebar />
        </Suspense>
      </aside>
      <label htmlFor="nav-toggle" className="fixed inset-0 z-30 bg-black/40 hidden peer-checked:block lg:peer-checked:hidden no-print" />
      <div className="flex-1 lg:ml-64 min-w-0">
        <header className="h-14 bg-white border-b flex items-center px-3 sm:px-6 gap-3 sticky top-0 z-20 no-print">
          <label htmlFor="nav-toggle" className="p-2 cursor-pointer lg:hidden" aria-label="মেনু"><Menu size={22} /></label>
          <AdminSearch />
          <a href="/" target="_blank" className="ml-auto shrink-0 flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 max-w-[40vw] sm:max-w-[70vw]">
            <Suspense fallback={<span className="w-24" />}><SiteBrand fallbackIcon={<Globe size={16} className="text-brand shrink-0" />} /></Suspense>
          </a>
          <Suspense fallback={null}><HeaderUser /></Suspense>
        </header>
        <main className="p-3 sm:p-6">
          <Suspense fallback={<div className="animate-pulse space-y-3"><div className="h-8 w-48 bg-slate-200 rounded" /><div className="h-64 bg-white rounded-xl" /></div>}>
            {children}
          </Suspense>
        </main>
      </div>
      <NewOrderAlert />
    </div>
  );
}
