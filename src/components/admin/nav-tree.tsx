"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { NAV, type NavGroup, type NavItem } from "./nav";

const isActive = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));

function Badge({ text }: { text?: string }) {
  return text ? <span className="ml-auto rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{text}</span> : null;
}

function Leaf({ href, label, icon: Icon, badge, path, sub }: { href: string; label: string; icon: NavItem["icon"]; badge?: string; path: string; sub?: boolean }) {
  // Highlight only the most specific link (e.g. /admin/marketing/tiktok, not also /admin/marketing).
  const active = isActive(path, href) && !NAV.some((g) => g.items.some((i) => "href" in i && i.href !== href && i.href.startsWith(href + "/") && isActive(path, i.href)));
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 mx-2 rounded-lg py-2 ${sub ? "pl-9 pr-3 text-[13px]" : "px-3"} ${active ? "bg-teal-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`}
    >
      <Icon size={sub ? 16 : 18} className="shrink-0" /> <span className="truncate">{label}</span> <Badge text={badge} />
    </Link>
  );
}

function Group({ g, allowed, path }: { g: NavGroup; allowed: string[] | null; path: string }) {
  const items = g.items.filter((i) => !("href" in i) || !allowed || allowed.includes(i.key));
  const links = items.filter((i): i is NavItem => "href" in i);
  const here = links.some((i) => isActive(path, i.href));
  const [open, setOpen] = useState(here);
  if (!links.length) return null;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open || here}
        className={`flex w-[calc(100%-1rem)] items-center gap-3 mx-2 px-3 py-2 rounded-lg ${here ? "text-white" : "text-slate-300"} hover:bg-slate-800 hover:text-white`}
      >
        <g.icon size={18} className="shrink-0" /> <span className="truncate">{g.title}</span>
        {g.badge && <Badge text={g.badge} />}
        <ChevronDown size={16} className={`ml-auto shrink-0 transition-transform ${open || here ? "rotate-180" : ""}`} />
      </button>
      {(open || here) && (
        <div className="mt-0.5 mb-1 space-y-0.5">
          {items.map((i, n) => {
            if (!("href" in i)) {
              // a sub-heading is shown only when a link follows it
              const next = items[n + 1];
              return next && "href" in next ? <p key={`h${n}`} className="pl-9 pt-1.5 text-[11px] uppercase tracking-wide text-slate-500">{i.heading}</p> : null;
            }
            return <Leaf key={i.href + i.label} href={i.href} label={i.label} icon={i.icon} badge={i.badge} path={path} sub />;
          })}
        </div>
      )}
    </div>
  );
}

/** `allowed` = permission keys of a staff user, or null for owner/manager (everything). */
export function NavTree({ allowed }: { allowed: string[] | null }) {
  const path = usePathname();
  return (
    <div className="space-y-0.5">
      {NAV.map((g) => [
        g.section ? <p key={`s-${g.section}`} className="px-4 pt-4 pb-1 text-[11px] uppercase tracking-wide text-slate-500">{g.section}</p> : null,
        g.href ? (
          !allowed || allowed.includes(g.key ?? "dashboard") ? <Leaf key={g.title} href={g.href} label={g.title} icon={g.icon} badge={g.badge} path={path} /> : null
        ) : (
          <Group key={g.title} g={g} allowed={allowed} path={path} />
        ),
      ])}
    </div>
  );
}
