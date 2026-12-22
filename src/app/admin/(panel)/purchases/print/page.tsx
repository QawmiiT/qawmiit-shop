import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, LayoutGrid } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { voucherDoc } from "@/lib/print";
import { PageHead } from "@/components/admin/ui";
import { PrintButton } from "@/components/admin/print-button";
import { TEMPLATES, VoucherPage, findTpl, mergeCustom, pageCss } from "@/components/print/render";

export const metadata = { title: "পারচেজ ভাউচার প্রিন্ট" };

export default async function Page({ searchParams }: PageProps<"/admin/purchases/print">) {
  await requireAdmin("products");
  const sp = await searchParams;
  const id = Number(sp.id) || 0;
  const s = await loadSettings();
  const d = await voucherDoc(id, s);
  if (!d) notFound();
  const pick = findTpl(String(sp.tpl || ""));
  const tpl = pick?.kind === "voucher" ? pick.id : findTpl(s.print.voucher)?.id ?? "v1";
  return (
    <div>
      {/* eslint-disable-next-line react/no-danger */}
      <style dangerouslySetInnerHTML={{ __html: `${pageCss(tpl)} @media print { body { background: #fff !important; } .lg\\:ml-64 { margin-left: 0 !important; } main { padding: 0 !important; } .print-sheet { box-shadow: none !important; } }` }} />
      <div className="no-print">
        <PageHead title="পারচেজ ভাউচার" icon={Printer}><PrintButton /></PageHead>
        <div className="card p-3 mb-4 flex flex-wrap items-center gap-2 text-sm">
          <form className="flex gap-2">
            <input type="hidden" name="id" value={id} />
            <select name="tpl" defaultValue={tpl} className="input w-auto" aria-label="টেমপ্লেট">
              {TEMPLATES.filter((t) => t.kind === "voucher").map((t) => <option key={t.id} value={t.id}>{t.name}{t.id === s.print.voucher ? " (ডিফল্ট)" : ""}</option>)}
            </select>
            <button className="btn btn-ghost px-3! py-1.5!">দেখুন</button>
          </form>
          <Link href="/admin/print-templates?tab=voucher" className="btn btn-ghost px-3! py-1.5! ml-auto"><LayoutGrid size={15} /> সব টেমপ্লেট</Link>
        </div>
      </div>
      <div className="flex justify-center [&_.print-sheet]:shadow-md">
        <VoucherPage id={tpl} d={d} c={mergeCustom(s.print.custom[tpl])} />
      </div>
    </div>
  );
}
