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
  unit: string | null; weight: string | null; item_condition: string; availability: string; preorder_note: string | null; extra_categories: number[]; video_position: string;
  discount_type: string | null; discount_value: number | null; delivery_type: string; offers: string[]; hot_deal: boolean; special_deal: boolean; is_latest: boolean; track_inventory: boolean;
  advance_type: string | null; advance_value: number | null;
};

function Sel({ label, name, value, options }: { label: string; name: string; value?: string | null; options: [string, string][] }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={value ?? options[0][0]} className="input">{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </div>
  );
}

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
            <div className="mt-3 grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2"><Field label="YouTube ভিডিও লিংক" name="video_url" defaultValue={p?.video_url} /></div>
              <Sel label="ভিডিওর পজিশন" name="video_position" value={p?.video_position ?? "last"} options={[["last", "বিবরণের নিচে"], ["first", "বিবরণের উপরে"], ["gallery", "ছবির নিচে"]]} />
            </div>
          </Panel>
          <Panel title="ভ্যারিয়েন্ট (সাইজ/কালার)">
            <Field label="প্রতি লাইনে একটি: নাম | দাম | অফার দাম | স্টক | SKU" name="variants" defaultValue={vtext} textarea rows={5} placeholder={"Red / M | 950 | 850 | 10 | SKU-RM\nRed / L | | | 5"} hint="দাম খালি রাখলে মূল দাম ব্যবহার হবে। ভ্যারিয়েন্ট থাকলে মোট স্টক ভ্যারিয়েন্ট থেকে হিসাব হবে।" />
          </Panel>
          <Panel title="অফার (প্রোডাক্ট পেজে দেখাবে)">
            <div className="grid gap-3">
              {[1, 2, 3].map((n) => <Field key={n} label={`অফার ০${n}`} name={`offer${n}`} defaultValue={p?.offers?.[n - 1]} placeholder={n === 1 ? "যেমন: ২টি কিনলে ডেলিভারি ফ্রি" : ""} />)}
            </div>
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
              <Field label="অফার দাম" name="sale_price" type="number" defaultValue={p?.sale_price} hint="ডিসকাউন্ট দিলে অটো হিসাব হবে" />
              <Sel label="ডিসকাউন্ট টাইপ" name="discount_type" value={p?.discount_type ?? ""} options={[["", "নেই"], ["flat", "ফ্ল্যাট (৳)"], ["percent", "পার্সেন্ট (%)"]]} />
              <Field label="ডিসকাউন্ট" name="discount_value" type="number" defaultValue={p?.discount_value} />
              <Field label="ক্রয় মূল্য" name="cost_price" type="number" defaultValue={p?.cost_price} hint="প্রফিট হিসাবের জন্য" />
              <Field label="স্টক" name="stock" type="number" defaultValue={p?.stock ?? 0} />
              <Field label="লো স্টক অ্যালার্ট" name="low_stock_alert" type="number" defaultValue={p?.low_stock_alert ?? 5} />
              <Field label="ইউনিট" name="unit" defaultValue={p?.unit} placeholder="পিস / কেজি / লিটার" />
              <Sel label="অ্যাভেইলেবিলিটি" name="availability" value={p?.availability ?? "auto"} options={[["auto", "স্টক অনুযায়ী"], ["in_stock", "স্টকে আছে"], ["out_of_stock", "স্টক শেষ"], ["pre_order", "প্রি-অর্ডার"]]} />
              <Sel label="কন্ডিশন" name="item_condition" value={p?.item_condition ?? "new"} options={[["new", "নতুন"], ["used", "ব্যবহৃত"], ["refurbished", "রিফার্বিশড"]]} />
              <div className="col-span-2"><Field label="প্রি-অর্ডার নোট" name="preorder_note" defaultValue={p?.preorder_note} placeholder="যেমন: ৭-১০ দিনে ডেলিভারি" /></div>
              <div className="col-span-2"><input type="hidden" name="track_inventory:present" value="1" /><Check label="ইনভেন্টরি ট্র্যাক করুন (বন্ধ থাকলে স্টক গোনা হবে না)" name="track_inventory" defaultChecked={p?.track_inventory ?? true} /></div>
            </div>
          </Panel>
          <Panel title="ডেলিভারি">
            <div className="grid grid-cols-2 gap-3">
              <Sel label="ডেলিভারি টাইপ" name="delivery_type" value={p?.delivery_type === "zone" && p?.free_shipping ? "free" : p?.delivery_type ?? "zone"} options={[["zone", "এরিয়া চার্জ"], ["free", "ফ্রি ডেলিভারি"], ["weight", "ওজন অনুযায়ী"]]} />
              <Field label="ওজন (কেজি)" name="weight" type="number" step="0.001" defaultValue={p?.weight ? Number(p.weight) : null} />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <Sel label="অগ্রিম পেমেন্ট" name="advance_type" value={p?.advance_type ?? ""} options={[["", "লাগবে না"], ["flat", "ফ্ল্যাট (৳)"], ["percent", "পার্সেন্ট (%)"]]} />
              <Field label="অগ্রিম পরিমাণ (প্রতি পিস)" name="advance_value" type="number" defaultValue={p?.advance_value} />
            </div>
            <p className="text-xs text-slate-500 mt-2">ওজন অনুযায়ী চার্জ সেট করুন <Link href="/admin/shipping" className="text-brand underline">ডেলিভারি চার্জ</Link> পেজে।</p>
          </Panel>
          <Panel title="অর্গানাইজ">
            <div className="space-y-3">
              <div><label className="label" htmlFor="category_id">ক্যাটাগরি</label><select id="category_id" name="category_id" defaultValue={p?.category_id ?? ""} className="input"><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              {cats.length > 1 && (
                <details className="text-sm">
                  <summary className="cursor-pointer label mb-0">আরও ক্যাটাগরি ({p?.extra_categories?.length ?? 0})</summary>
                  <div className="mt-2 max-h-44 overflow-y-auto space-y-1">
                    {cats.map((c) => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="extra_categories" value={c.id} defaultChecked={p?.extra_categories?.includes(c.id)} className="accent-teal-600" /> {c.name}</label>)}
                  </div>
                </details>
              )}
              <div><label className="label" htmlFor="brand_id">ব্র্যান্ড</label><select id="brand_id" name="brand_id" defaultValue={p?.brand_id ?? ""} className="input"><option value="">—</option>{brands.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <Check label="চালু (সাইটে দেখাবে)" name="active" defaultChecked={p?.active ?? true} />
              <Check label="ফিচার্ড (হোমপেজে)" name="featured" defaultChecked={p?.featured} />
              <Check label="🔥 হট ডিল" name="hot_deal" defaultChecked={p?.hot_deal} />
              <Check label="✨ স্পেশাল ডিল" name="special_deal" defaultChecked={p?.special_deal} />
              <Check label="🆕 লেটেস্ট" name="is_latest" defaultChecked={p?.is_latest} />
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
