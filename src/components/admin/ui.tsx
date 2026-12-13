import Link from "next/link";
import { STATUS_COLOR, STATUS_LABEL } from "@/lib/format";

export function PageHead({ title, icon: Icon, children }: { title: string; icon?: React.ComponentType<{ size?: number; className?: string }>; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">{Icon && <Icon size={24} className="text-brand" />} {title}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-4 sm:p-5 ${className}`}>
      {title && <h2 className="font-semibold mb-3">{title}</h2>}
      {children}
    </section>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: Record<string, string> }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLOR[status] ?? "bg-slate-100"}`}>{label?.[status] ?? STATUS_LABEL[status] ?? status}</span>;
}

export function Stat({ label, value, sub, icon: Icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: React.ComponentType<{ size?: number; className?: string }> }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between text-sm text-slate-500">{label}{Icon && <Icon size={18} className="text-brand" />}</div>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

export function Field({ label, name, defaultValue, type = "text", placeholder, required, textarea, hint, rows = 3, step }: {
  label: string; name: string; defaultValue?: string | number | null; type?: string; placeholder?: string; required?: boolean; textarea?: boolean; hint?: string; rows?: number; step?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {textarea ? (
        <textarea id={name} name={name} className="input" defaultValue={defaultValue ?? ""} placeholder={placeholder} required={required} rows={rows} />
      ) : (
        <input id={name} name={name} type={type} step={step} className="input" defaultValue={defaultValue ?? ""} placeholder={placeholder} required={required} />
      )}
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

export function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="w-4 h-4 accent-teal-600" /> {label}
    </label>
  );
}

export function Select({ label, name, defaultValue, options }: { label: string; name: string; defaultValue?: string | number | null; options: [string | number, string][] }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={defaultValue ?? ""} className="input">
        {options.map(([v, l]) => <option key={String(v)} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

export function Empty({ text = "কোনো ডাটা নেই" }: { text?: string }) {
  return <p className="text-center text-slate-500 py-10 text-sm">{text}</p>;
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <div className="flex gap-1 justify-end mt-4 text-sm">
      {page > 1 && <Link className="btn btn-ghost py-1" href={href(page - 1)}>← আগে</Link>}
      <span className="px-3 py-1">{page} / {pages}</span>
      {page < pages && <Link className="btn btn-ghost py-1" href={href(page + 1)}>পরে →</Link>}
    </div>
  );
}
