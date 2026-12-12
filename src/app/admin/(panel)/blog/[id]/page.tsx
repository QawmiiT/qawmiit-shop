import Link from "next/link";
import { notFound } from "next/navigation";
import { Newspaper, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { PageHead, Panel, Field, Check } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { ImageInput } from "@/components/admin/image-input";
import { savePost, deletePost } from "../../../actions/extra";

export default async function Page({ params, searchParams }: PageProps<"/admin/blog/[id]">) {
  await requireAdmin("website");
  const { id } = await params;
  const saved = (await searchParams).saved;
  const p = id === "new" ? null : await one<{ id: number; title: string; slug: string; category_id: number | null; cover: string | null; excerpt: string | null; content: string; seo_title: string | null; seo_desc: string | null; published: boolean }>("SELECT * FROM blog_posts WHERE id=$1", [Number(id)]);
  if (id !== "new" && !p) notFound();
  const cats = await q<{ id: number; name: string }>("SELECT id, name FROM blog_categories ORDER BY name");
  return (
    <div>
      <PageHead title={p ? "পোস্ট এডিট" : "নতুন পোস্ট"} icon={Newspaper}>{p && <Link href={`/blog/${p.slug}`} target="_blank" className="btn btn-ghost"><ExternalLink size={16} /> দেখুন</Link>}</PageHead>
      {saved && <p className="card p-3 mb-3 bg-emerald-50 text-emerald-800 text-sm">✓ সেভ হয়েছে</p>}
      <form action={savePost} className="grid lg:grid-cols-3 gap-4">
        {p && <input type="hidden" name="id" value={p.id} />}
        <Panel className="lg:col-span-2">
          <div className="space-y-3">
            <Field label="টাইটেল" name="title" defaultValue={p?.title} required />
            <Field label="সংক্ষেপ" name="excerpt" defaultValue={p?.excerpt} textarea rows={2} />
            <Field label="কনটেন্ট (Markdown: ## হেডিং, - লিস্ট)" name="content" defaultValue={p?.content} textarea rows={16} />
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel>
            <div className="space-y-3">
              <Field label="স্লাগ" name="slug" defaultValue={p?.slug} />
              <div><label className="label" htmlFor="category_id">ক্যাটাগরি</label><select id="category_id" name="category_id" defaultValue={p?.category_id ?? ""} className="input"><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <ImageInput name="cover" multiple={false} defaultValue={p?.cover ? [p.cover] : []} label="কভার ছবি" />
              <Field label="SEO টাইটেল" name="seo_title" defaultValue={p?.seo_title} />
              <Field label="মেটা ডিসক্রিপশন" name="seo_desc" defaultValue={p?.seo_desc} textarea rows={2} />
              <Check label="প্রকাশ করুন" name="published" defaultChecked={p?.published ?? true} />
              <Submit className="btn btn-brand w-full">সেভ করুন</Submit>
            </div>
          </Panel>
        </div>
      </form>
      {p && <form action={deletePost} className="mt-6"><input type="hidden" name="id" value={p.id} /><Submit className="btn btn-danger" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
    </div>
  );
}
