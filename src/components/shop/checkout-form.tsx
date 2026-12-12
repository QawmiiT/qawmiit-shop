"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Loader2, TicketPercent, Minus, Plus } from "lucide-react";
import { useCart, type CartItem } from "./cart";
import { track } from "./tracking";
import { tk, normalizePhone, tierDiscount } from "@/lib/format";
import type { PublicSettings } from "@/lib/settings";

type Zone = { id: number; name: string; charge: number };

function sessionKey() {
  let k = localStorage.getItem("qit_sk");
  if (!k) {
    k = crypto.randomUUID();
    localStorage.setItem("qit_sk", k);
  }
  return k;
}

export function CheckoutForm({
  zones,
  payments,
  checkout,
  discounts,
  qtyLimit,
  fixedItems,
  landingId,
  requireDistrict,
  bundle,
}: {
  zones: Zone[];
  payments: PublicSettings["payments"];
  checkout: PublicSettings["checkout"];
  discounts?: PublicSettings["discounts"];
  qtyLimit?: number | null;
  /** Landing page mode: order these items instead of the cart. */
  fixedItems?: CartItem[];
  landingId?: number;
  requireDistrict?: boolean;
  /** Bundle mode: the items cost one fixed price. */
  bundle?: { id: number; price: number };
}) {
  const cart = useCart();
  const router = useRouter();
  const [landingItems, setLandingItems] = useState<CartItem[]>(fixedItems ?? []);
  const items = bundle ? fixedItems ?? [] : fixedItems ? landingItems : cart.items;
  const subtotal = bundle ? bundle.price : items.reduce((a, b) => a + b.price * b.qty, 0);

  const [form, setForm] = useState({ name: "", phone: "", address: "", district: "", note: "", email: "", trx: "" });
  const [zoneId, setZoneId] = useState<number | null>(zones[0]?.id ?? null);
  const methods = useMemo(
    () =>
      [
        payments.cod && ["cod", "ক্যাশ অন ডেলিভারি"],
        payments.bkash && ["bkash", "বিকাশ (অনলাইন পেমেন্ট)"],
        payments.sslcommerz && ["sslcommerz", "কার্ড / মোবাইল ব্যাংকিং (SSLCommerz)"],
        payments.manual.enabled && payments.manual.bkashNumber && ["bkash_manual", `বিকাশ সেন্ড মানি (${payments.manual.bkashNumber})`],
        payments.manual.enabled && payments.manual.nagadNumber && ["nagad_manual", `নগদ সেন্ড মানি (${payments.manual.nagadNumber})`],
      ].filter(Boolean) as [string, string][],
    [payments],
  );
  const [method, setMethod] = useState(methods[0]?.[0] ?? "cod");
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState<{ code: string; amount: number; freeShipping: boolean } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const zone = zones.find((z) => z.id === zoneId);
  const freeShip = discount?.freeShipping || (checkout.freeShippingOver > 0 && subtotal >= checkout.freeShippingOver);
  const shipping = freeShip ? 0 : zone?.charge ?? 0;
  const autoDiscount = discounts ? tierDiscount(discounts, subtotal) : 0;
  const total = Math.max(0, subtotal + shipping - (discount?.amount ?? 0) - autoDiscount);

  const started = useRef(false);
  useEffect(() => {
    if (items.length && !started.current) {
      started.current = true;
      track("InitiateCheckout", { value: subtotal, currency: "BDT", num_items: items.length, content_ids: items.map((i) => String(i.productId)) });
    }
  }, [items, subtotal]);

  // Incomplete order capture: save the lead as soon as a valid phone is typed.
  useEffect(() => {
    if (!checkout.captureIncomplete) return;
    const phone = normalizePhone(form.phone);
    if (!phone || !items.length) return;
    const t = setTimeout(() => {
      fetch("/api/incomplete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key: sessionKey(), name: form.name, phone, address: form.address, cart: items, total: subtotal }),
        keepalive: true,
      }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [form.name, form.phone, form.address, items, subtotal, checkout.captureIncomplete]);

  const applyCoupon = async () => {
    setCouponMsg("");
    const res = await fetch("/api/coupon", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: coupon, subtotal, phone: normalizePhone(form.phone) }),
    });
    const d = await res.json();
    if (res.ok) {
      setDiscount({ code: d.code, amount: d.discount, freeShipping: d.freeShipping });
      setCouponMsg(`কুপন প্রয়োগ হয়েছে: -${tk(d.discount)}`);
    } else {
      setDiscount(null);
      setCouponMsg(d.error || "কুপন সঠিক নয়");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const phone = normalizePhone(form.phone);
    if (!phone) return setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন");
    if (!items.length) return setError("কার্টে কোনো পণ্য নেই");
    if (checkout.minOrder && subtotal < checkout.minOrder) return setError(`সর্বনিম্ন অর্ডার ${tk(checkout.minOrder)}`);
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...form,
          phone,
          zoneId,
          paymentMethod: method,
          coupon: discount?.code,
          items: items.map((i) => ({ productId: i.productId, variantId: i.variantId ?? null, qty: i.qty })),
          sessionKey: sessionKey(),
          landingId,
          bundleId: bundle?.id,
          fbp: document.cookie.match(/_fbp=([^;]+)/)?.[1],
          fbc: document.cookie.match(/_fbc=([^;]+)/)?.[1],
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "অর্ডার করা যায়নি");
      track("Purchase", { value: d.total, currency: "BDT", content_ids: items.map((i) => String(i.productId)), content_type: "product" }, d.eventId);
      if (!fixedItems) cart.clear();
      if (d.paymentUrl) {
        window.location.href = d.paymentUrl;
        return;
      }
      router.push(`/order/${d.orderNo}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isManual = method.endsWith("_manual");

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-5 gap-6">
      <div className="lg:col-span-3 card p-5 space-y-4">
        <div>
          <label className="label" htmlFor="c-name">আপনার নাম *</label>
          <input id="c-name" className="input" required value={form.name} onChange={set("name")} autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">মোবাইল নম্বর *</label>
          <input id="c-phone" className="input" required inputMode="tel" placeholder="01XXXXXXXXX" value={form.phone} onChange={set("phone")} autoComplete="tel" />
        </div>
        <div>
          <label className="label" htmlFor="c-address">সম্পূর্ণ ঠিকানা *</label>
          <textarea id="c-address" className="input" required rows={2} placeholder="বাসা, রোড, থানা, জেলা" value={form.address} onChange={set("address")} autoComplete="street-address" />
        </div>
        {requireDistrict && (
          <div>
            <label className="label" htmlFor="c-district">থানা ও জেলা *</label>
            <input id="c-district" className="input" required placeholder="যেমন: মিরপুর, ঢাকা" value={form.district} onChange={set("district")} />
          </div>
        )}
        {checkout.requireEmail && (
          <div>
            <label className="label" htmlFor="c-email">ইমেইল</label>
            <input id="c-email" type="email" className="input" value={form.email} onChange={set("email")} />
          </div>
        )}
        {zones.length > 0 && (
          <fieldset>
            <legend className="label">ডেলিভারি এলাকা</legend>
            <div className="grid sm:grid-cols-2 gap-2">
              {zones.map((z) => (
                <label key={z.id} className={`flex items-center justify-between gap-2 border rounded-lg px-3 py-2 cursor-pointer ${zoneId === z.id ? "border-brand bg-brand/5" : "border-slate-300"}`}>
                  <span className="flex items-center gap-2"><input type="radio" name="zone" checked={zoneId === z.id} onChange={() => setZoneId(z.id)} /> {z.name}</span>
                  <span className="font-semibold">{tk(z.charge)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend className="label">পেমেন্ট পদ্ধতি</legend>
          <div className="space-y-2">
            {methods.map(([k, l]) => (
              <label key={k} className={`flex items-center gap-2 border rounded-lg px-3 py-2 cursor-pointer ${method === k ? "border-brand bg-brand/5" : "border-slate-300"}`}>
                <input type="radio" name="pay" checked={method === k} onChange={() => setMethod(k)} /> {l}
              </label>
            ))}
          </div>
          {isManual && (
            <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm space-y-2">
              <p>{payments.manual.instructions} মোট {tk(total)} টাকা পাঠিয়ে Transaction ID দিন।</p>
              <input className="input" required placeholder="Transaction ID" value={form.trx} onChange={set("trx")} aria-label="Transaction ID" />
            </div>
          )}
        </fieldset>
        {checkout.showNote && (
          <div>
            <label className="label" htmlFor="c-note">অর্ডার নোট (ঐচ্ছিক)</label>
            <input id="c-note" className="input" value={form.note} onChange={set("note")} />
          </div>
        )}
      </div>

      <div className="lg:col-span-2 card p-5 h-fit space-y-4 lg:sticky lg:top-32">
        <p className="font-bold">অর্ডার সারাংশ</p>
        <ul className="divide-y divide-slate-100">
          {items.map((i) => (
            <li key={`${i.productId}-${i.variantId}`} className="py-2 flex gap-3 items-center">
              <div className="relative w-12 h-12 rounded bg-slate-100 overflow-hidden shrink-0">
                {i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}
              </div>
              <div className="flex-1 min-w-0 text-sm">
                <p className="line-clamp-1">{i.name}</p>
                {i.variantName && <p className="text-xs text-slate-500">{i.variantName}</p>}
                {fixedItems && !bundle ? (
                  <div className="flex items-center gap-1 mt-1">
                    <button type="button" className="border rounded p-0.5" aria-label="কমান" onClick={() => setLandingItems((l) => l.map((x) => (x === i ? { ...x, qty: Math.max(1, x.qty - 1) } : x)))}><Minus size={12} /></button>
                    <span className="w-6 text-center">{i.qty}</span>
                    <button type="button" className="border rounded p-0.5" aria-label="বাড়ান" onClick={() => setLandingItems((l) => l.map((x) => (x === i ? { ...x, qty: qtyLimit ? Math.min(qtyLimit, x.qty + 1) : x.qty + 1 } : x)))}><Plus size={12} /></button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">x {i.qty}</p>
                )}
              </div>
              {!bundle && <span className="text-sm font-semibold">{tk(i.price * i.qty)}</span>}
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input className="input" placeholder="কুপন কোড" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} aria-label="কুপন কোড" />
          <button type="button" className="btn btn-ghost" onClick={applyCoupon} disabled={!coupon}><TicketPercent size={16} /> প্রয়োগ</button>
        </div>
        {couponMsg && <p className="text-xs text-slate-600">{couponMsg}</p>}
        <div className="text-sm space-y-1.5">
          <div className="flex justify-between"><span>সাবটোটাল</span><span>{tk(subtotal)}</span></div>
          <div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{freeShip ? "ফ্রি" : tk(shipping)}</span></div>
          {autoDiscount > 0 && <div className="flex justify-between text-emerald-700"><span>অফার ডিসকাউন্ট</span><span>-{tk(autoDiscount)}</span></div>}
          {discount && <div className="flex justify-between text-emerald-700"><span>কুপন ডিসকাউন্ট</span><span>-{tk(discount.amount)}</span></div>}
          <div className="flex justify-between text-lg font-bold pt-2 border-t"><span>সর্বমোট</span><span>{tk(total)}</span></div>
        </div>
        {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}
        <button className="btn btn-brand w-full text-lg py-3" disabled={busy || !items.length}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : null} অর্ডার কনফার্ম করুন
        </button>
      </div>
    </form>
  );
}
