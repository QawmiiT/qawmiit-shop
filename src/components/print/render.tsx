import type { ReactNode } from "react";
import { CUSTOM_DEFAULT, chunk, perUnit, type Custom, type PDoc, type PStore, type VDoc } from "./kit";
import { INVOICES } from "./invoices";
import { STICKERS, type Tpl } from "./stickers";
import { VOUCHERS, Voucher, type VTpl } from "./vouchers";

export type Kind = "invoice" | "sticker" | "voucher";
export type Meta = { id: string; kind: Kind; name: string; desc: string; w: number; h: number; accent: string };

/** The invoice that existed before the template gallery; it keeps its own settings (Storefront › Invoice). */
export const CLASSIC: Meta = { id: "classic", kind: "invoice", name: "Classic (আগের ইনভয়েস)", desc: "আগে যেটা প্রিন্ট হতো: Storefront Builder › Invoice এর লোগো, নোট, বারকোড সেটিং মেনে চলে", w: 210, h: 0, accent: "#0f766e" };

export const TEMPLATES: Meta[] = [
  CLASSIC,
  ...INVOICES.map((t) => ({ id: t.id, kind: "invoice" as const, name: t.name, desc: t.desc, w: t.w, h: t.h, accent: t.accent })),
  ...STICKERS.map((t) => ({ id: t.id, kind: "sticker" as const, name: t.name, desc: t.desc, w: t.w, h: t.h, accent: t.accent })),
  ...VOUCHERS.map((t) => ({ id: t.id, kind: "voucher" as const, name: t.name, desc: t.desc, w: t.w, h: t.h, accent: t.accent })),
];
export const findTpl = (id: string) => TEMPLATES.find((t) => t.id === id);
const orderTpl = (id: string): Tpl | undefined => INVOICES.find((t) => t.id === id) ?? STICKERS.find((t) => t.id === id);
const voucherTpl = (id: string): VTpl | undefined => VOUCHERS.find((t) => t.id === id);

export const mergeCustom = (c?: Partial<Custom> | Record<string, unknown> | null): Custom => ({ ...CUSTOM_DEFAULT, ...(c ?? {}) }) as Custom;
const MM = 3.7795;

/** @page rule for one template (auto-height roll labels only fix the width). */
export function pageCss(id: string) {
  const t = findTpl(id);
  if (!t || t.id === "classic") return "@page { size: A4; margin: 8mm; }";
  return t.h ? `@page { size: ${t.w}mm ${t.h}mm; margin: 0; }` : `@page { size: ${t.w}mm auto; margin: 0; }`;
}

function Sheet({ w, h, pad, font, c, children }: { w: number; h: number; pad?: number; font: number; c: Custom; children: ReactNode }) {
  return (
    <div
      className="print-sheet"
      style={{ width: `${w}mm`, height: h ? `${h}mm` : "auto", minHeight: h ? undefined : "20mm", padding: `${pad ?? 2.5}mm`, fontSize: `${(font * (c.scale || 100)) / 100}px`, lineHeight: 1.3, boxSizing: "border-box", overflow: "hidden", background: "#fff", color: "#000", breakAfter: "page", breakInside: "avoid" }}
    >
      {children}
    </div>
  );
}

/** All pages of one order printed with one template (multi-page templates split the items). */
export function OrderPages({ id, d, c }: { id: string; d: PDoc; c: Custom }) {
  const t = orderTpl(id);
  if (!t) return null;
  const rows = t.unit ? perUnit(d.items) : d.items;
  const parts = chunk(rows, t.per ?? 0);
  const accent = c.accent || t.accent;
  return (
    <>
      {parts.map((items, k) => (
        <Sheet key={k} w={t.w} h={t.h} pad={t.pad} font={t.font} c={c}>
          {t.R({ d, c, items, page: k + 1, pages: parts.length, last: k === parts.length - 1, accent })}
        </Sheet>
      ))}
    </>
  );
}

export function VoucherPage({ id, d, c }: { id: string; d: VDoc; c: Custom }) {
  const t = voucherTpl(id) ?? VOUCHERS[0];
  return (
    <Sheet w={t.w} h={t.h} pad={t.pad} font={t.font} c={c}>
      <Voucher t={t} d={d} c={c} />
    </Sheet>
  );
}

/** A scaled-down live preview that fits a box `box` px wide. Only the first page is shown. */
export function Thumb({ meta, box, children }: { meta: Meta; box: number; children: ReactNode }) {
  const wpx = meta.w * MM;
  const hpx = (meta.h || meta.w * 1.25) * MM;
  const s = box / wpx;
  return (
    <div style={{ width: box, height: Math.min(hpx * s, box * 1.6), overflow: "hidden", position: "relative", background: "#fff" }} aria-hidden="true">
      <div style={{ width: wpx, transform: `scale(${s})`, transformOrigin: "top left", position: "absolute", top: 0, left: 0, pointerEvents: "none" }}>{children}</div>
    </div>
  );
}

/* Sample data for previews in the gallery and the Customize screen. */
export function sampleOrder(store: PStore): PDoc {
  return {
    store,
    no: "INV-10045",
    date: new Date().toISOString(),
    customer: { name: "Md. Tanvir Rahman", phone: "01712345678", address: "Flat B-4, House 25, Road 11, Sector 10, Uttara, Dhaka" },
    courier: "Steadfast Courier",
    parcel: "SF123456789BD",
    items: [
      { name: "Premium Cotton Panjabi", variant: "Navy Blue", sku: "PNJ-NVY-L", qty: 1, price: 1850, total: 1850, regular: 2200, weight: 0.4 },
      { name: "Leather Wallet", variant: null, sku: "WLT-BRN-01", qty: 2, price: 650, total: 1300, regular: 800, weight: 0.15 },
    ],
    subtotal: 3150,
    shipping: 80,
    discount: 150,
    advance: 500,
    due: 2580,
    note: "Gift wrap the first item.",
    shipNote: "Call before delivery. Customer prefers evening delivery.",
    payment: "cod",
  };
}

export function sampleVoucher(store: PStore): VDoc {
  return {
    store,
    no: "PV-1024",
    date: new Date().toISOString(),
    supplier: { name: "Rahman Traders", phone: "01700000000", address: "Islampur, Dhaka" },
    items: [
      { name: "Cotton Fabric Roll - White", sku: "FAB-WH-01", qty: 20, received: 20, returned: 0, cost: 450, total: 9000 },
      { name: "Shirt Buttons (Pack of 100)", sku: "BTN-100", qty: 50, received: 48, returned: 2, cost: 120, total: 5760 },
      { name: "Thread Spool - Black", sku: "THR-BK", qty: 30, received: 30, returned: 0, cost: 60, total: 1800 },
    ],
    total: 16560,
    paid: 10000,
    due: 6560,
    note: "Remaining thread spools to be delivered next week.",
    status: "Partially Received",
  };
}
