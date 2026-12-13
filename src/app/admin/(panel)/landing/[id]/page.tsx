import Link from "next/link";
import { notFound } from "next/navigation";
import { LayoutTemplate, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import type { LandingBlock } from "@/lib/catalog";
import { PageHead, Panel, Field, Check } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { BlockBuilder } from "@/components/admin/block-builder";
import { saveLanding, deleteLanding } from "../../../actions/misc";

const TEMPLATE: LandingBlock[] = [
  { type: "hero", title: "আপনার প্রোডাক্টের আকর্ষণীয় শিরোনাম", subtitle: "এক লাইনে সবচেয়ে বড় সুবিধা", image: "", button: "এখনই অর্ডার করুন" },
  { type: "features", title: "কেন আমাদের থেকে কিনবেন?", items: ["১০০% অরিজিনাল প্রোডাক্ট", "ক্যাশ অন ডেলিভারি", "৭ দিনের রিটার্ন সুবিধা"] },
  { type: "reviews", title: "কাস্টমারদের মতামত", items: [{ name: "কাস্টমার", text: "খুবই ভালো প্রোডাক্ট!" }] },
  { type: "faq", title: "সচরাচর জিজ্ঞাসা", items: [{ q: "ডেলিভারি কত দিনে পাব?", a: "ঢাকায় ১-২ দিন, ঢাকার বাইরে ২-৩ দিন।" }] },
  { type: "order" },
];

export default async function Page({ params, searchParams }: PageProps<"/admin/landing/[id]">) {
  await requireAdmin("marketing");
  const { id } = await params;
  const saved = (await searchParams).saved;
  const lp = id === "new" ? null : await one<{ id: number; title: string; slug: string; product_id: number | null; blocks: LandingBlock[]; theme_color: string | null; active: boolean; footer_products: boolean }>("SELECT * FROM landing_pages WHERE id=$1", [Number(id)]);
  if (id !== "new" && !lp) notFound();
  const products = await q<{ id: number; name: string }>("SELECT id, name FROM products WHERE active ORDER BY name LIMIT 2000");
  return (
    <div>
      <PageHead title={lp ? "ল্যান্ডিং পেজ এডিট" : "নতুন ল্যান্ডিং পেজ"} icon={LayoutTemplate}>
        {lp && <Link href={`/lp/${lp.slug}`} target="_blank" className="btn btn-ghost"><ExternalLink size={16} /> দেখুন</Link>}
      </PageHead>
      {saved && <p className="card p-3 mb-3 bg-emerald-50 text-emerald-800 text-sm">✓ সেভ হয়েছে</p>}
      <form action={saveLanding} className="grid lg:grid-cols-3 gap-4">
        {lp && <input type="hidden" name="id" value={lp.id} />}
        <div className="lg:col-span-2"><BlockBuilder initial={lp?.blocks ?? TEMPLATE} /></div>
        <div className="space-y-4">
          <Panel>
            <div className="space-y-3">
              <Field label="টাইটেল" name="title" defaultValue={lp?.title} required />
              <Field label="URL স্লাগ" name="slug" defaultValue={lp?.slug} hint="সাইট/lp/স্লাগ" />
              <div><label className="label" htmlFor="product_id">প্রোডাক্ট (অর্ডার ফর্মের জন্য)</label><select id="product_id" name="product_id" defaultValue={lp?.product_id ?? ""} className="input" required><option value="">বাছাই করুন</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <Field label="থিম কালার" name="theme_color" type="color" defaultValue={lp?.theme_color ?? "#0f766e"} />
              <Check label="চালু" name="active" defaultChecked={lp?.active ?? true} />
              <Check label="নিচে আরও প্রোডাক্ট দেখান (Footer Products)" name="footer_products" defaultChecked={lp?.footer_products} />
              <Submit className="btn btn-brand w-full">সেভ করুন</Submit>
            </div>
          </Panel>
        </div>
      </form>
      {lp && <form action={deleteLanding} className="mt-6"><input type="hidden" name="id" value={lp.id} /><Submit className="btn btn-danger" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
    </div>
  );
}
