import Link from "next/link";
import { Zap } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { toLocalInput } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { ImageInput } from "@/components/admin/image-input";
import { saveOffer, deleteOffer } from "../../actions/misc";

export const metadata = { title: "অফার" };
type O = { id: number; type: string; title: string; product_ids: number[]; discount_type: string; discount_value: number; combo_price: number | null; starts_at: string | null; ends_at: string | null; active: boolean; config: { banner?: string; link?: string; serial?: number } };

export default async function Page() {
  await requireAdmin("marketing");
  const [rows, products] = await Promise.all([q<O>("SELECT * FROM offers WHERE type IN ('flash', 'combo') ORDER BY COALESCE(JSON_VALUE(config, '$.serial'), 999) + 0, id DESC"), q<{ id: number; name: string }>("SELECT id, name FROM products WHERE active ORDER BY name LIMIT 2000")]);
  return (
    <div className="space-y-4">
      <PageHead title="অফার ম্যানেজমেন্ট" icon={Zap} />
      <Panel>
        <p className="text-sm text-slate-600">
          <b>ফ্ল্যাশ সেল:</b> নির্দিষ্ট সময়ে প্রোডাক্টে অটো ছাড়, হোমপেজে কাউন্টডাউন দেখাবে। <b>কম্বো:</b> কয়েকটি প্রোডাক্ট একসাথে এক দামে (ল্যান্ডিং পেজে ব্যবহার করুন)।
          পপআপ অফার সেট করুন <Link href="/admin/theme" className="text-brand">থিম ও স্টোর</Link> পেজে।
        </p>
      </Panel>
      {[undefined, ...rows].map((o) => (
        <Panel key={o?.id ?? "new"} title={o ? `${o.type === "flash" ? "⚡ ফ্ল্যাশ সেল" : "🎁 কম্বো"}: ${o.title}` : "নতুন অফার"}>
          <form action={saveOffer} className="grid sm:grid-cols-6 gap-2 items-end text-sm">
            {o && <input type="hidden" name="id" value={o.id} />}
            <div><label className="label">টাইপ</label><select name="type" defaultValue={o?.type ?? "flash"} className="input"><option value="flash">ফ্ল্যাশ সেল</option><option value="combo">কম্বো</option></select></div>
            <div className="sm:col-span-2"><label className="label">টাইটেল</label><input name="title" defaultValue={o?.title} className="input" required /></div>
            <div><label className="label">ছাড়ের ধরন</label><select name="discount_type" defaultValue={o?.discount_type ?? "percent"} className="input"><option value="percent">%</option><option value="fixed">৳</option></select></div>
            <div><label className="label">ছাড়</label><input name="discount_value" type="number" defaultValue={o?.discount_value ?? 0} className="input" /></div>
            <div><label className="label">কম্বো দাম</label><input name="combo_price" type="number" defaultValue={o?.combo_price ?? ""} className="input" /></div>
            <div className="sm:col-span-4">
              <label className="label">প্রোডাক্ট (Ctrl/Cmd চেপে একাধিক)</label>
              <select name="product_ids" multiple defaultValue={o?.product_ids.map(String)} className="input h-32">{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </div>
            <div><label className="label">শুরু</label><input name="starts_at" type="datetime-local" defaultValue={toLocalInput(o?.starts_at)} className="input" /></div>
            <div><label className="label">শেষ *</label><input name="ends_at" type="datetime-local" defaultValue={toLocalInput(o?.ends_at)} className="input" required /></div>
            <div className="sm:col-span-3"><ImageInput name="banner" multiple={false} label="ব্যানার (1400 x 550)" defaultValue={o?.config?.banner ? [o.config.banner] : []} /></div>
            <div className="sm:col-span-2"><label className="label">ব্যানার লিংক</label><input name="link" defaultValue={o?.config?.link ?? ""} className="input" placeholder="/products বা /category/..." /></div>
            <div><label className="label">সিরিয়াল</label><input name="serial" type="number" defaultValue={o?.config?.serial ?? ""} className="input" /></div>
            <label className="flex items-center gap-2 pb-2"><input type="checkbox" name="active" defaultChecked={o?.active ?? true} /> চালু</label>
            <Submit className="btn btn-brand py-2">{o ? "আপডেট" : "তৈরি করুন"}</Submit>
          </form>
          {o && <form action={deleteOffer} className="mt-2"><input type="hidden" name="id" value={o.id} /><Submit className="text-xs text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>}
        </Panel>
      ))}
    </div>
  );
}
