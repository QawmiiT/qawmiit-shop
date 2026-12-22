import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, ArrowLeft, RotateCcw } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/settings";
import { printStore } from "@/lib/print";
import { PageHead } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { PrintCustomizer } from "@/components/admin/print-customizer";
import { findTpl, mergeCustom } from "@/components/print/render";
import { resetPrintCustom } from "../../../actions/print";

export const metadata = { title: "Customize template" };

export default async function Page({ params }: PageProps<"/admin/print-templates/[id]">) {
  await requireAdmin("settings");
  const { id } = await params;
  const meta = findTpl(id);
  if (!meta || meta.id === "classic") notFound();
  const s = await loadSettings();
  return (
    <div>
      <PageHead title={`Customize: ${meta.name}`} icon={Pencil}>
        <Link href={`/admin/print-templates?tab=${meta.kind}`} className="btn btn-ghost"><ArrowLeft size={16} /> সব টেমপ্লেট</Link>
        <form action={resetPrintCustom}><input type="hidden" name="id" value={meta.id} /><Submit className="btn btn-ghost" confirm="এই টেমপ্লেটের সব পরিবর্তন মুছে আগের মতো করবেন?"><RotateCcw size={16} /> রিসেট</Submit></form>
      </PageHead>
      <p className="text-sm text-slate-500 mb-4">{meta.desc}</p>
      <PrintCustomizer meta={meta} initial={mergeCustom(s.print.custom[meta.id])} isDefault={s.print[meta.kind] === meta.id} store={printStore(s)} />
    </div>
  );
}
