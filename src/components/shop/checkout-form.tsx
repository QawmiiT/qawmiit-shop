"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Loader2, TicketPercent, Minus, Plus, Trash2 } from "lucide-react";
import { useCart, type CartItem } from "./cart";
import { track } from "./tracking";
import { tk, normalizePhone, tierDiscount } from "@/lib/format";
import type { PublicSettings } from "@/lib/settings";

import { zoneCharge, type ShipZone } from "@/lib/shipping";
import { isOutsideDhaka } from "@/lib/advance";
import { applyOffers, type SmartOffer } from "@/lib/offers";
import { Gift } from "lucide-react";

type Zone = ShipZone;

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
  sf = {},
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
  /** Storefront Builder › Checkout options (labels, toggles, custom fields). */
  sf?: Record<string, string | number | boolean>;
}) {
  const L = (k: string, d: string) => (typeof sf[k] === "string" && sf[k] ? String(sf[k]) : d);
  const on = (k: string, d: boolean) => (typeof sf[k] === "boolean" ? (sf[k] as boolean) : d);
  const customs = [1, 2, 3, 4, 5].map((n) => ({ n, label: L(`custom${n}`, ""), req: on(`custom${n}Req`, false) })).filter((c) => c.label);
  const [extra, setExtra] = useState<Record<number, string>>({});
  const cart = useCart();
  const router = useRouter();
  const [landingItems, setLandingItems] = useState<CartItem[]>(fixedItems ?? []);
  const items = bundle ? fixedItems ?? [] : fixedItems ? landingItems : cart.items;
  const [addons, setAddons] = useState<number[]>([]);
  const [addonList, setAddonList] = useState<SmartOffer[]>([]);
  const addonTotal = addonList.filter((a) => addons.includes(a.id)).reduce((t, a) => t + (a.config.addonPrice ?? 0), 0);
  const subtotal = (bundle ? bundle.price : items.reduce((a, b) => a + b.price * b.qty, 0)) + addonTotal;

  const [form, setForm] = useState({ name: "", phone: "", address: "", district: "", note: "", email: "", trx: "" });
  const [zoneId, setZoneId] = useState<number | null>(() => {
    const pick = L("defaultZone", "outside");
    if (pick === "none") return zones.length === 1 ? zones[0].id : null;
    const re = pick === "inside" ? /ভিতরে|inside/i : /বাইরে|outside/i;
    return (zones.find((z) => re.test(z.name)) ?? zones[0])?.id ?? null;
  });
  // Billing prefill: remember the last name/phone/address on this device.
  useEffect(() => {
    if (!on("prefill", true)) return;
    try {
      const saved = JSON.parse(localStorage.getItem("qit_billing") || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setForm((f) => ({ ...f, name: saved.name || "", phone: saved.phone || "", address: saved.address || "", district: saved.district || "" }));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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

  // Smart offers preview (the server recomputes on order).
  const [smartOffers, setSmartOffers] = useState<SmartOffer[]>([]);
  const [isFirst, setIsFirst] = useState(false);
  const offerPhone = normalizePhone(form.phone);
  useEffect(() => {
    if (bundle) return;
    let live = true;
    fetch(`/api/offers${offerPhone ? `?phone=${offerPhone}` : ""}`).then((r) => r.json()).then((d) => {
      if (!live) return;
      setSmartOffers((d.offers ?? []).filter((o: SmartOffer) => o.type !== "addon"));
      setAddonList((d.offers ?? []).filter((o: SmartOffer) => o.type === "addon" && !items.some((i) => i.productId === o.config.addonProductId)));
      setIsFirst(!!d.isFirst);
    }).catch(() => {});
    return () => { live = false; };
  }, [offerPhone, bundle]);
  const smart = useMemo(
    () => applyOffers(smartOffers, items.map((i) => ({ productId: i.productId, qty: i.qty, price: i.price })), { isFirst, payOnline: method !== "cod" }),
    [smartOffers, items, isFirst, method],
  );
  const zone = zones.find((z) => z.id === zoneId);
  const freeShip = smart.freeShipping || discount?.freeShipping || (checkout.freeShippingOver > 0 && subtotal >= checkout.freeShippingOver);
  const kg = items.reduce((a, b) => a + (b.kg ?? 0) * b.qty, 0);
  const allFree = items.length > 0 && items.every((i) => i.free);
  const shipping = freeShip || allFree ? 0 : zoneCharge(zone, kg);
  const advance = Math.min(
    items.reduce((a, b) => a + (b.adv ?? 0) * b.qty, 0) + (checkout.advanceForOutsideDhaka > 0 && isOutsideDhaka(zone?.name) ? checkout.advanceForOutsideDhaka : 0),
    subtotal + shipping,
  );
  const autoDiscount = Math.min(subtotal, (discounts ? tierDiscount(discounts, subtotal) : 0) + smart.discount);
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
    if (zones.length && !zoneId) return setError(`${L("areaLabel", "ডেলিভারি এলাকা")} বাছাই করুন`);
    if (advance > 0 && method === "cod" && !form.trx.trim()) return setError(`${tk(advance)} অগ্রিম পাঠিয়ে Transaction ID দিন`);
    const missing = customs.find((c) => c.req && !extra[c.n]?.trim());
    if (missing) return setError(`${missing.label} দিন`);
    const extraNote = customs.filter((c) => extra[c.n]?.trim()).map((c) => `${c.label}: ${extra[c.n].trim()}`).join("\n");
    if (on("prefill", true)) localStorage.setItem("qit_billing", JSON.stringify({ name: form.name, phone: form.phone, address: form.address, district: form.district }));
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...form,
          note: [form.note, extraNote].filter(Boolean).join("\n"),
          phone,
          zoneId,
          paymentMethod: method,
          coupon: discount?.code,
          items: items.map((i) => ({ productId: i.productId, variantId: i.variantId ?? null, qty: i.qty })),
          sessionKey: sessionKey(),
          landingId,
          bundleId: bundle?.id,
          addons: addons.length ? addons : undefined,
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
          <label className="label" htmlFor="c-name">{L("nameLabel", "আপনার নাম")} *</label>
          <input id="c-name" className="input" required placeholder={L("namePh", "")} value={form.name} onChange={set("name")} autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">{L("phoneLabel", "মোবাইল নম্বর")} *</label>
          <input id="c-phone" className="input" required inputMode="tel" placeholder={L("phonePh", "01XXXXXXXXX")} value={form.phone} onChange={set("phone")} autoComplete="tel" />
        </div>
        <div>
          <label className="label" htmlFor="c-address">{L("addressLabel", "সম্পূর্ণ ঠিকানা")} *</label>
          <textarea id="c-address" className="input" required rows={2} placeholder={L("addressPh", "বাসা, রোড, থানা, জেলা")} value={form.address} onChange={set("address")} autoComplete="street-address" />
        </div>
        {requireDistrict && (
          <div>
            <label className="label" htmlFor="c-district">{L("thanaLabel", "থানা")} ও {L("districtLabel", "জেলা")} *</label>
            <input id="c-district" className="input" required placeholder="যেমন: মিরপুর, ঢাকা" value={form.district} onChange={set("district")} />
          </div>
        )}
        {(checkout.requireEmail || on("emailField", false)) && (
          <div>
            <label className="label" htmlFor="c-email">{L("emailLabel", "ইমেইল")}{on("emailRequired", false) ? " *" : ""}</label>
            <input id="c-email" type="email" className="input" required={on("emailRequired", false)} value={form.email} onChange={set("email")} />
          </div>
        )}
        {zones.length > 0 && (
          <fieldset>
            <legend className="label">{L("areaLabel", "ডেলিভারি এলাকা")} *</legend>
            {!on("radioArea", true) ? (
              <select className="input" aria-label={L("areaLabel", "ডেলিভারি এলাকা")} value={zoneId ?? ""} onChange={(e) => setZoneId(Number(e.target.value) || null)}>
                <option value="">বাছাই করুন</option>
                {zones.map((z) => <option key={z.id} value={z.id}>{z.name} ({tk(zoneCharge(z, kg))})</option>)}
              </select>
            ) : (
            <div className="grid sm:grid-cols-2 gap-2">
              {zones.map((z) => (
                <label key={z.id} className={`flex items-center justify-between gap-2 border rounded-lg px-3 py-2 cursor-pointer ${zoneId === z.id ? "border-brand bg-brand/5" : "border-slate-300"}`}>
                  <span className="flex items-center gap-2"><input type="radio" name="zone" checked={zoneId === z.id} onChange={() => setZoneId(z.id)} /> {z.name}</span>
                  <span className="font-semibold">{tk(zoneCharge(z, kg))}</span>
                </label>
              ))}
            </div>
            )}
          </fieldset>
        )}
        {customs.map((c) => (
          <div key={c.n}>
            <label className="label" htmlFor={`c-x${c.n}`}>{c.label}{c.req ? " *" : ""}</label>
            <input id={`c-x${c.n}`} className="input" required={c.req} value={extra[c.n] ?? ""} onChange={(e) => setExtra((x) => ({ ...x, [c.n]: e.target.value }))} />
          </div>
        ))}
        <fieldset>
          <legend className="label">পেমেন্ট পদ্ধতি</legend>
          <div className="space-y-2">
            {methods.map(([k, l]) => (
              <label key={k} className={`flex items-center gap-2 border rounded-lg px-3 py-2 cursor-pointer ${method === k ? "border-brand bg-brand/5" : "border-slate-300"}`}>
                <input type="radio" name="pay" checked={method === k} onChange={() => setMethod(k)} /> {l}
              </label>
            ))}
          </div>
          {advance > 0 && method === "cod" && (
            <div className="mt-3 rounded-lg bg-sky-50 border border-sky-200 p-3 text-sm space-y-2">
              <p className="font-semibold">অর্ডার কনফার্ম করতে {tk(advance)} অগ্রিম দিতে হবে।</p>
              <p>
                {[payments.manual.bkashNumber && `বিকাশ: ${payments.manual.bkashNumber}`, payments.manual.nagadNumber && `নগদ: ${payments.manual.nagadNumber}`, payments.manual.rocketNumber && `রকেট: ${payments.manual.rocketNumber}`].filter(Boolean).join(" · ") || "আমাদের নম্বরে"} সেন্ড মানি করে Transaction ID দিন। বাকি {tk(total - advance)} ডেলিভারির সময় দিবেন।
              </p>
              <input className="input" required placeholder="Transaction ID" value={form.trx} onChange={set("trx")} aria-label="অগ্রিমের Transaction ID" />
            </div>
          )}
          {isManual && (
            <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm space-y-2">
              <p>{payments.manual.instructions} মোট {tk(total)} টাকা পাঠিয়ে Transaction ID দিন।</p>
              <input className="input" required placeholder="Transaction ID" value={form.trx} onChange={set("trx")} aria-label="Transaction ID" />
            </div>
          )}
        </fieldset>
        {checkout.showNote && on("noteField", true) && (
          <div>
            <label className="label" htmlFor="c-note">{L("noteLabel", "অর্ডার নোট (ঐচ্ছিক)")}</label>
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
                {bundle ? (
                  <p className="text-xs text-slate-500">x {i.qty}</p>
                ) : (
                  <div className="flex items-center gap-1 mt-1">
                    <button type="button" className="border rounded p-0.5" aria-label="কমান" onClick={() => fixedItems ? setLandingItems((l) => l.map((x) => (x === i ? { ...x, qty: Math.max(1, x.qty - 1) } : x))) : cart.setQty(i.productId, i.variantId, Math.max(1, i.qty - 1))}><Minus size={12} /></button>
                    <span className="w-6 text-center">{i.qty}</span>
                    <button type="button" className="border rounded p-0.5" aria-label="বাড়ান" onClick={() => fixedItems ? setLandingItems((l) => l.map((x) => (x === i ? { ...x, qty: qtyLimit ? Math.min(qtyLimit, x.qty + 1) : x.qty + 1 } : x))) : cart.setQty(i.productId, i.variantId, qtyLimit ? Math.min(qtyLimit, i.qty + 1) : i.qty + 1)}><Plus size={12} /></button>
                    {(!fixedItems || items.length > 1) && (
                      <button type="button" className="ml-2 p-0.5 text-rose-600 hover:text-rose-700" aria-label="প্রোডাক্ট বাদ দিন" title="বাদ দিন" onClick={() => fixedItems ? setLandingItems((l) => l.filter((x) => x !== i)) : cart.remove(i.productId, i.variantId)}><Trash2 size={14} /></button>
                    )}
                  </div>
                )}
              </div>
              {!bundle && <span className="text-sm font-semibold">{tk(i.price * i.qty)}</span>}
            </li>
          ))}
        </ul>
        {addonList.length > 0 && (
          <div className="space-y-2">
            {addonList.map((a) => (
              <label key={a.id} className={`flex items-center gap-3 rounded-lg border-2 border-dashed p-2 cursor-pointer ${addons.includes(a.id) ? "border-brand bg-brand/5" : "border-amber-400 bg-amber-50"}`}>
                <input type="checkbox" className="w-5 h-5" checked={addons.includes(a.id)} onChange={(e) => setAddons((x) => (e.target.checked ? [...x, a.id] : x.filter((y) => y !== a.id)))} />
                {a.config.addonImage && <span className="relative w-10 h-10 rounded overflow-hidden shrink-0 bg-slate-100"><Image src={a.config.addonImage} alt="" fill sizes="40px" className="object-cover" /></span>}
                <span className="text-sm flex-1"><b>{a.title || "অর্ডারের সাথে যোগ করুন"}</b><br />{a.config.addonName} <b className="text-brand">{tk(a.config.addonPrice ?? 0)}</b>{a.config.addonRegular && a.config.addonRegular > (a.config.addonPrice ?? 0) ? <s className="text-xs text-slate-400 ml-1">{tk(a.config.addonRegular)}</s> : null}</span>
              </label>
            ))}
          </div>
        )}
        {smart.applied.length > 0 && (
          <ul className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-xs text-emerald-800 space-y-1">
            {smart.applied.map((a) => <li key={a.id} className="flex justify-between gap-2"><span className="flex items-center gap-1"><Gift size={12} /> {a.title}</span>{a.amount > 0 && <span>-{tk(a.amount)}</span>}</li>)}
            {smart.gifts.map((g) => <li key={`g${g.productId}`}>🎁 উপহার: {g.name} x{g.qty}</li>)}
          </ul>
        )}
        {on("coupon", true) && <div className="flex gap-2">
          <input className="input" placeholder="কুপন কোড" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} aria-label="কুপন কোড" />
          <button type="button" className="btn btn-ghost" onClick={applyCoupon} disabled={!coupon}><TicketPercent size={16} /> প্রয়োগ</button>
        </div>}
        {couponMsg && <p className="text-xs text-slate-600">{couponMsg}</p>}
        <div className="text-sm space-y-1.5">
          <div className="flex justify-between"><span>{L("subtotalLabel", "সাবটোটাল")}</span><span>{tk(subtotal)}</span></div>
          <div className="flex justify-between"><span>{L("deliveryLabel", "ডেলিভারি চার্জ")}</span><span>{freeShip || allFree ? "ফ্রি" : tk(shipping)}</span></div>
          {autoDiscount > 0 && <div className="flex justify-between text-emerald-700"><span>{L("discountLabel", "অফার ডিসকাউন্ট")}</span><span>-{tk(autoDiscount)}</span></div>}
          {discount && <div className="flex justify-between text-emerald-700"><span>কুপন ডিসকাউন্ট</span><span>-{tk(discount.amount)}</span></div>}
          <div className="flex justify-between text-lg font-bold pt-2 border-t"><span>{L("totalLabel", "সর্বমোট")}</span><span>{tk(total)}</span></div>
        </div>
        {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}
        <button className={`btn btn-brand w-full text-lg py-3 ${on("stickySubmit", false) ? "max-lg:fixed max-lg:bottom-[var(--bn,0px)] max-lg:inset-x-0 max-lg:z-40 max-lg:rounded-none" : ""}`} disabled={busy || !items.length}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : null} {L("buttonLabel", "অর্ডার কনফার্ম করুন")}
        </button>
      </div>
    </form>
  );
}
