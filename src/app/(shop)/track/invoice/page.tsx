import { Suspense } from "react";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/format";
import { Invoice, invoiceItems, type InvOrder } from "@/components/common/invoice";
import { PrintButton } from "@/components/admin/print-button";

export const metadata = { title: "ইনভয়েস", robots: { index: false } };

export default function Page(props: PageProps<"/track/invoice">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={null}>
        <Content {...props} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: PageProps<"/track/invoice">) {
  const sp = await searchParams;
  const no = String(sp.no || "");
  const phone = normalizePhone(String(sp.phone || ""));
  const s = await loadSettings();
  if (!no || !phone || s.sf.tracking?.downloadInvoice === false) notFound();
  const o = await one<InvOrder>("SELECT * FROM orders WHERE order_no = $1 AND phone = $2", [no, phone]);
  if (!o) notFound();
  const items = await invoiceItems([o.id]);
  return (
    <>
      <div className="no-print mb-4 flex justify-end"><PrintButton /></div>
      <Invoice o={o} items={items} s={s} />
    </>
  );
}
