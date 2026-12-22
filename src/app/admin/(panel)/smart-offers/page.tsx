import Link from "next/link";
import { Gift, Layers, PackagePlus, Truck, UserPlus, Wallet, Percent, Zap, TicketPercent, Boxes, ShoppingBasket } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { toLocalInput } from "@/lib/format";
import { offerBadge, type SmartConfig, type SmartOffer, type SmartType } from "@/lib/offers";
import { PageHead, Panel } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { saveSmartOffer, deleteSmartOffer, toggleSmartOffer } from "../../actions/v6";

export const metadata = { title: "Smart Offers" };

const TYPES: { t: SmartType; icon: typeof Gift; name: string; ex: string; where: string }[] = [
  { t: "qty", icon: Layers, name: "Quantity offer", ex: "২টা নিলে ১০% ছাড় · ৩টা নিলে ১৫%", where: "প্রোডাক্ট পেজ" },
  { t: "bxgy", icon: PackagePlus, name: "Buy X, get Y", ex: "২টা কিনলে ১টা ফ্রি · ২য়টা অর্ধেক দামে", where: "প্রোডাক্ট পেজ" },
  { t: "gift", icon: Gift, name: "Free gift", ex: "৳১,৫০০+ অর্ডারে টুপি উপহার", where: "প্রোডাক্ট পেজ" },
  { t: "free_delivery", icon: Truck, name: "Free delivery", ex: "৳১,০০০-এর বেশি বা ২টা নিলে ফ্রি ডেলিভারি", where: "পুরো অর্ডার" },
  { t: "pay_online", icon: Wallet, name: "Pay online and save", ex: "বিকাশে আগে দিলে ৳৫০ ছাড়", where: "পুরো অর্ডার" },
  { t: "first_order", icon: UserPlus, name: "First order", ex: "প্রথম অর্ডারে ১০% ছাড়, ৳১৫০ পর্যন্ত", where: "নতুন কাস্টমার" },
  { t: "addon", icon: ShoppingBasket, name: "Checkout add-on", ex: "অর্ডারের আগে: টুপি ৳১৫০-এ যোগ করুন", where: "চেকআউট পেজ" },
];
const OTHER = [
  { href: "/admin/offers", icon: Zap, name: "Sale on products (Flash sale)" },
  { href: "/admin/bundles", icon: Boxes, name: "Box bundle" },
  { href: "/admin/discounts", icon: Percent, name: "Spend more, save more" },
  { href: "/admin/coupons", icon: TicketPercent, name: "Coupon code" },
];

type Row = SmartOffer & { active: boolean; starts_at: string | null; ends_at: string | null };

export default async function Page({ searchParams }: PageProps<"/admin/smart-offers">) {
  await requireAdmin("marketing");
  const sp = await searchParams;
  const [rows, products] = await Promise.all([
    q<Row>(`SELECT id, type, title, product_ids, config, active, starts_at, ends_at FROM offers WHERE type IN ('qty','bxgy','gift','first_order','free_delivery','pay_online','addon') ORDER BY id DESC`),
    q<{ id: number; name: string }>("SELECT id, name FROM products WHERE active ORDER BY name LIMIT 2000"),
  ]);
  const edit = sp.edit ? rows.find((r) => r.id === Number(sp.edit)) : undefined;
  const type = (edit?.type ?? sp.type) as SmartType | undefined;
  const meta = TYPES.find((x) => x.t === type);

  return (
    <div className="space-y-4">
      <PageHead title="Smart Offers (সব ধরনের অফার)" icon={Gift} />
      {!meta && (
        <Panel title="নতুন অফার">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TYPES.map((x) => (
              <Link key={x.t} href={`/admin/smart-offers?type=${x.t}`} className="border rounded-xl p-3 hover:border-brand hover:bg-brand/5">
                <p className="font-semibold flex items-center gap-2"><x.icon size={18} className="text-brand" /> {x.name}</p>
                <p className="text-sm text-slate-600 mt-1">{x.ex}</p>
                <p className="text-xs text-slate-400 mt-1">{x.where}</p>
              </Link>
            ))}
            {OTHER.map((x) => (
              <Link key={x.href} href={x.href} className="border border-dashed rounded-xl p-3 hover:border-brand">
                <p className="font-semibold flex items-center gap-2"><x.icon size={18} className="text-brand" /> {x.name}</p>
                <p className="text-xs text-slate-400 mt-1">আলাদা পেজে</p>
              </Link>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-3">সব অফার একসাথে যোগ হয় (মোট ছাড় কখনো সাবটোটালের বেশি হবে না)। দাম সবসময় সার্ভারে আবার হিসাব হয়।</p>
        </Panel>
      )}

      {meta && <OfferForm meta={meta} o={edit} products={products} />}

      <Panel title={`চালু অফার (${rows.length})`}>
        {rows.length === 0 ? <p className="text-sm text-slate-500">এখনো কোনো অফার নেই।</p> : (
          <ul className="divide-y">
            {rows.map((r) => (
              <li key={r.id} className="py-2 flex flex-wrap items-center gap-3 text-sm">
                <span className={`badge ${r.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100"}`}>{r.active ? "চালু" : "বন্ধ"}</span>
                <div className="flex-1 min-w-48">
                  <p className="font-semibold">{r.title} <span className="text-xs text-slate-400">· {TYPES.find((x) => x.t === r.type)?.name}</span></p>
                  <p className="text-xs text-slate-500">{offerBadge(r)} · {r.product_ids.length ? `${r.product_ids.length}টি প্রোডাক্ট` : "সব প্রোডাক্ট"}</p>
                </div>
                <Link href={`/admin/smart-offers?edit=${r.id}`} className="text-brand">এডিট</Link>
                <form action={toggleSmartOffer}><input type="hidden" name="id" value={r.id} /><Submit className="text-slate-600">{r.active ? "বন্ধ করুন" : "চালু করুন"}</Submit></form>
                <form action={deleteSmartOffer}><input type="hidden" name="id" value={r.id} /><Submit className="text-rose-600" confirm="ডিলিট করবেন?">ডিলিট</Submit></form>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function OfferForm({ meta, o, products }: { meta: (typeof TYPES)[number]; o?: Row; products: { id: number; name: string }[] }) {
  const c: SmartConfig = o?.config ?? {};
  const t = meta.t;
  const num = (name: string, label: string, v?: number, ph?: string) => (
    <div><label className="label">{label}</label><input name={name} type="number" min={0} defaultValue={v ?? ""} placeholder={ph} className="input" /></div>
  );
  return (
    <Panel title={`${o ? "এডিট" : "নতুন"}: ${meta.name}`}>
      <form action={saveSmartOffer} className="grid sm:grid-cols-4 gap-3 items-end text-sm">
        {o && <input type="hidden" name="id" value={o.id} />}
        <input type="hidden" name="type" value={t} />
        <div className="sm:col-span-2"><label className="label">টাইটেল *</label><input name="title" required defaultValue={o?.title ?? meta.name} className="input" /></div>
        <div className="sm:col-span-2"><label className="label">প্রোডাক্ট পেজে লেখা (খালি রাখলে অটো)</label><input name="badge" defaultValue={c.badge ?? ""} placeholder={meta.ex} className="input" /></div>

        {t === "qty" && [1, 2, 3].map((i) => {
          const tr = c.tiers?.[i - 1];
          return (
            <div key={i} className="sm:col-span-4 grid grid-cols-3 gap-2">
              {num(`t${i}_min`, `ধাপ ${i}: কমপক্ষে কয়টা`, tr?.min, String(i + 1))}
              <div><label className="label">ছাড়ের ধরন</label><select name={`t${i}_type`} defaultValue={tr?.type ?? "percent"} className="input"><option value="percent">% ছাড়</option><option value="fixed">প্রতিটায় ৳ ছাড়</option></select></div>
              {num(`t${i}_value`, "ছাড়", tr?.value)}
            </div>
          );
        })}
        {t === "bxgy" && <>
          {num("buy", "কয়টা কিনলে (X)", c.buy ?? 2)}
          {num("get", "কয়টা পাবে (Y)", c.get ?? 1)}
          <div><label className="label">Y কিভাবে</label><select name="getType" defaultValue={c.getType ?? "free"} className="input"><option value="free">ফ্রি</option><option value="percent">% ছাড়ে</option></select></div>
          {num("getValue", "% ছাড় (যদি % হয়)", c.getValue)}
        </>}
        {t === "gift" && <>
          <div className="sm:col-span-2"><label className="label">উপহার প্রোডাক্ট *</label><select name="giftProductId" required defaultValue={c.giftProductId ?? ""} className="input"><option value="">বাছাই করুন</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          {num("giftQty", "উপহার কয়টা", c.giftQty ?? 1)}
          {num("minTotal", "সর্বনিম্ন অর্ডার ৳ (০ = যেকোনো)", c.minTotal)}
        </>}
        {t === "free_delivery" && <>
          {num("minTotal", "অর্ডার ৳ এর বেশি হলে", c.minTotal, "1000")}
          {num("minItems", "অথবা কয়টা পণ্য নিলে", c.minItems, "2")}
        </>}
        {t === "addon" && <>
          <div className="sm:col-span-2"><label className="label">কোন প্রোডাক্ট অফার করবেন *</label><select name="addonProductId" required defaultValue={c.addonProductId ?? ""} className="input"><option value="">বাছাই করুন</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          {num("addonPrice", "চেকআউটে বিশেষ দাম ৳", c.addonPrice)}
          <p className="text-xs text-slate-500 self-end">কাস্টমার চেকআউটে টিক দিলে এই দামে অর্ডারে যোগ হবে।</p>
        </>}
        {(t === "first_order" || t === "pay_online") && <>
          <div><label className="label">ছাড়ের ধরন</label><select name="dtype" defaultValue={c.type ?? (t === "pay_online" ? "fixed" : "percent")} className="input"><option value="percent">%</option><option value="fixed">৳</option></select></div>
          {num("value", "ছাড়", c.value)}
          {num("max", "সর্বোচ্চ ছাড় ৳ (ঐচ্ছিক)", c.max)}
          {num("minTotal", "সর্বনিম্ন অর্ডার ৳", c.minTotal)}
        </>}

        {t !== "first_order" && t !== "pay_online" && t !== "addon" && (
          <div className="sm:col-span-4">
            <label className="label">কোন প্রোডাক্টে (কিছু না বাছলে সব প্রোডাক্টে) · Ctrl/Cmd চেপে একাধিক</label>
            <select name="product_ids" multiple defaultValue={o?.product_ids.map(String)} className="input h-36">{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </div>
        )}
        <div><label className="label">শুরু (ঐচ্ছিক)</label><input name="starts_at" type="datetime-local" defaultValue={toLocalInput(o?.starts_at)} className="input" /></div>
        <div><label className="label">শেষ (ঐচ্ছিক)</label><input name="ends_at" type="datetime-local" defaultValue={toLocalInput(o?.ends_at)} className="input" /></div>
        <label className="flex items-center gap-2 pb-2"><input type="checkbox" name="active" defaultChecked={o?.active ?? true} /> চালু</label>
        <div className="flex gap-2"><Submit className="btn btn-brand py-2">{o ? "আপডেট" : "অফার চালু করুন"}</Submit><Link href="/admin/smart-offers" className="btn btn-ghost py-2">বাতিল</Link></div>
      </form>
    </Panel>
  );
}
