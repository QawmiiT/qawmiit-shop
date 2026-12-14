import Link from "next/link";

const TABS = [
  ["", "সারাংশ"],
  ["chart", "Account List"],
  ["journal", "Journal"],
  ["expenses", "Expenses"],
  ["bank", "Bank / Cash"],
  ["vat", "VAT & Mushak"],
  ["reports", "Reports"],
] as const;

/** Sub navigation for the Accounting pages. */
export function AccNav({ active }: { active: string }) {
  return (
    <nav className="flex flex-wrap gap-1 mb-4 print:hidden" aria-label="Accounting">
      {TABS.map(([k, l]) => (
        <Link key={k} href={`/admin/accounts${k ? `/${k}` : ""}`} className={`px-3 py-1.5 rounded-lg text-sm border ${active === k ? "bg-brand text-white border-brand" : "bg-white border-slate-200 hover:bg-slate-50"}`}>
          {l}
        </Link>
      ))}
    </nav>
  );
}
