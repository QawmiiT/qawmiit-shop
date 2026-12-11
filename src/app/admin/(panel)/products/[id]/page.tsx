import Link from "next/link";
import { notFound } from "next/navigation";
import { Package, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { PageHead, Panel, Field, Check } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { ImageInput } from "@/components/admin/image-input";
import { saveProduct, deleteProduct, duplicateProduct } from "../../../actions/catalog";

type P = {
  id: number; name: string; slug: string; sku: string | null; category_id: number | null; brand_id: number | null; short_desc: string | null; description: string | null; price: number; sale_price: number | null;
  cost_price: number | null; stock: number; low_stock_alert: number; images: string[]; video_url: string | null; tags: string[]; is_digital: boolean; featured: boolean; active: boolean; free_shipping: boolean; seo_title: string | null; seo_desc: string | null;
};

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin("products");
  const { id } = await params;
  const saved = (await searchParams).saved;
  const isNew = id === "new";
  const p = isNew ? null : await one<P>("SELECT * FROM products WHERE id=$1", [Number(id)]);
  if (!isNew && !p) notFound();
  const [cats, brands, variants] = await Promise.all([
    q<{ id: number; name: string }>("SELECT id, name FROM categories ORDER BY name"),
    q<{ id: number; name: string }>("SELECT id, name FROM brands ORDER BY name"),
    p ? q<{ name: string; price: number | null; sale_price: number | null; stock: number; sku: string | null }>("SELECT * FROM product_variants WHERE product_id=$1 ORDER BY id", [p.id]) : Promise.resolve([]),
  ]);
  const vtext = variants.map((v) => [v.name, v.price ?? "", v.sale_price ?? "", v.stock, v.sku ?? ""].join(" | ")).join("\n");
  return (
    <div>
      <PageHead title={isNew ? "নতুন প্রোডাক্ট" : "প্রোডাক্ট এডিট"} icon={Package}>
        {p && <Link href={`/product/${p.slug}`} target="_blank" className="btn btn-ghost"><ExternalLink size={16} /> সাইটে দেখুন</Link>}
        {p && <form action={duplicateProduct}><input type="hidden" name="id" value={p.id} /><Submit className="btn btn-ghost">কপি করুন</Submit></form>}
      </PageHead>
      {saved && <p className="card p-3 mb-3 bg-emerald-50 text-emerald-800 text-sm">✓ সেভ হয়েছে</p>}
      <form action={saveProduct} className="grid lg:grid-cols-3 gap-4">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="lg:col-span-2 space-y-4">
          <Panel>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2"><Field label="প্রোডাক্টের নাম *" name="name" defaultValue={p?.name} required /></div>
              <Field label="URL স্লাগ" name="slug" defaultValue={p?.slug} hint="খালি রাখলে নাম থেকে তৈরি হবে" />
              <Field label="SKU" name="sku" defaultValue={p?.sku} />
              <div className="sm:col-span-2"><Field label="সংক্ষিপ্ত বিবরণ" name="short_desc" defaultValue={p?.short_desc} textarea rows={3} /></div>
              <div className="sm:col-span-2"><Field label="বিস্তারিত বিবরণ" name="description" defaultValue={p?.description} textarea rows={8} /></div>
            </div>
          </Panel>
          <Panel title="ছবি ও ভিডিও">
            <ImageInput name="images" defaultValue={p?.images} />
            <div className="mt-3"><Field label="YouTube ভিডিও লিংক" name="video_url" defaultValue={p?.video_url} /></div>
          </Panel>
          <Panel title="ভ্যারিয়েন্ট (সাইজ/কালার)">
            <Field label="প্রতি লাইনে একটি: নাম | দাম | অফার দাম | স্টক | SKU" name="variants" defaultValue={vtext} textarea rows={5} placeholder={"Red / M | 950 | 850 | 10 | SKU-RM\nRed / L | | | 5"} hint="দাম খালি রাখলে মূল দাম ব্যবহার হবে। ভ্যারিয়েন্ট থাকলে মোট স্টক ভ্যারিয়েন্ট থেকে হিসাব হবে।" />
          </Panel>
          <Panel title="SEO">
            <div className="grid gap-3">
              <Field label="SEO টাইটেল" name="seo_title" defaultValue={p?.seo_title} />
              <Field label="মেটা ডিসক্রিপশন" name="seo_desc" defaultValue={p?.seo_desc} textarea rows={2} />
              <Field label="ট্যাগ (কমা দিয়ে)" name="tags" defaultValue={p?.tags.join(", ")} />
            </div>
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="দাম ও স্টক">
            <div className="grid grid-cols-2 gap-3">
              <Field label="রেগুলার দাম *" name="price" type="number" defaultValue={p?.price} required />
              <Field label="অফার দাম" name="sale_price" type="number" defaultValue={p?.sale_price} />
              <Field label="ক্রয় মূল্য" name="cost_price" type="number" defaultValue={p?.cost_price} hint="প্রফিট হিসাবের জন্য" />
              <Field label="স্টক" name="stock" type="number" defaultValue={p?.stock ?? 0} />
              <Field label="লো স্টক অ্যালার্ট" name="low_stock_alert" type="number" defaultValue={p?.low_stock_alert ?? 5} />
            </div>
          </Panel>
          <Panel title="অর্গানাইজ">
            <div className="space-y-3">
              <div><label className="label" htmlFor="category_id">ক্যাটাগরি</label><select id="category_id" name="category_id" defaultValue={p?.category_id ?? ""} className="input"><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><label className="label" htmlFor="brand_id">ব্র্যান্ড</label><select id="brand_id" name="brand_id" defaultValue={p?.brand_id ?? ""} className="input"><option value="">—</option>{brands.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <Check label="চালু (সাইটে দেখাবে)" name="active" defaultChecked={p?.active ?? true} />
              <Check label="ফিচার্ড (হোমপেজে)" name="featured" defaultChecked={p?.featured} />
              <Check label="ফ্রি ডেলিভারি" name="free_shipping" defaultChecked={p?.free_shipping} />
              <Check label="ডিজিটাল প্রোডাক্ট (স্টক লাগবে না)" name="is_digital" defaultChecked={p?.is_digital} />
            </div>
          </Panel>
          <Submit className="btn btn-brand w-full">সেভ করুন</Submit>
        </div>
      </form>
      {p && (
        <form action={deleteProduct} className="mt-6">
          <input type="hidden" name="id" value={p.id} />
          <Submit className="btn btn-danger" confirm="প্রোডাক্টটি ডিলিট করবেন?">প্রোডাক্ট ডিলিট</Submit>
        </form>
      )}
    </div>
  );
}
