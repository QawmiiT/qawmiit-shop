import type { CSSProperties, ReactNode } from "react";
import QRCode from "qrcode";
import { Barcode } from "@/components/common/barcode";

/* Shared data shapes and building blocks for the print templates (invoice, sticker, purchase voucher).
   Everything here is plain JSX with no hooks, so the same templates render on the print page (server)
   and in the live preview of the Customize screen (client). */

export type PItem = { name: string; variant?: string | null; sku?: string | null; qty: number; price: number; total: number; image?: string | null; weight?: number | null; regular?: number | null };
export type PStore = { name: string; phone: string; address: string; logo: string; website: string; email?: string };
export type PDoc = {
  store: PStore;
  no: string;
  date: string;
  customer: { name: string; phone: string; address: string };
  courier: string;
  parcel: string;
  items: PItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  advance: number;
  due: number;
  note: string;
  shipNote: string;
  payment: string;
};
export type VDoc = {
  store: PStore;
  no: string;
  date: string;
  supplier: { name: string; phone: string; address: string };
  items: { name: string; sku?: string | null; qty: number; received: number; returned: number; cost: number; total: number }[];
  total: number;
  paid: number;
  due: number;
  note: string;
  status: string;
};

/** What the merchant can change per template (Customize). */
export type Custom = { accent: string; logo: boolean; barcode: boolean; sku: boolean; image: boolean; note: boolean; footer: string; scale: number };
export const CUSTOM_DEFAULT: Custom = { accent: "", logo: true, barcode: true, sku: true, image: true, note: true, footer: "", scale: 100 };

export const n = (v: number | null | undefined) => Math.round(Number(v ?? 0)).toLocaleString("en-IN");
export const em = (v: number, extra?: CSSProperties): CSSProperties => ({ fontSize: `${v}em`, ...extra });
export const dmy = (d: string) => {
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return d;
  const p = (k: number) => String(k).padStart(2, "0");
  return `${p(x.getDate())}/${p(x.getMonth() + 1)}/${x.getFullYear()}`;
};
export const longDate = (d: string) => {
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
};
export const itemName = (i: PItem) => i.name + (i.variant ? ` - ${i.variant}` : "");
export const totalQty = (items: PItem[]) => items.reduce((a, i) => a + i.qty, 0);

/** Store logo, or the store name in a dark chip when there is no logo (or it is switched off). */
export function Logo({ d, c, h = 28, dark = true }: { d: { store: PStore }; c: Custom; h?: number; dark?: boolean }) {
  if (c.logo && d.store.logo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={d.store.logo} alt={d.store.name} style={{ height: h, width: "auto", maxWidth: h * 4, objectFit: "contain" }} />;
  return (
    <span style={{ display: "inline-block", background: dark ? "#111" : "transparent", color: dark ? "#fff" : "#111", fontWeight: 800, padding: "0.25em 0.7em", borderRadius: 3, fontSize: Math.max(9, h / 2.6), lineHeight: 1.2, maxWidth: h * 5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
      {d.store.name}
    </span>
  );
}

export function BC({ v, h = 30, full = true, label = true }: { v: string; h?: number; full?: boolean; label?: boolean }) {
  if (!v) return null;
  return (
    <div style={{ textAlign: "center", lineHeight: 1 }}>
      <Barcode value={v} height={h} full={full} />
      {label && <div style={em(0.8, { marginTop: 1 })}>{v}</div>}
    </div>
  );
}

export function QR({ v, size = 60 }: { v: string; size?: number }) {
  const q = QRCode.create(v || "-", { errorCorrectionLevel: "M" });
  const m = q.modules.size;
  const cells: ReactNode[] = [];
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) if (q.modules.get(x, y)) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} />);
  return (
    <svg viewBox={`-1 -1 ${m + 2} ${m + 2}`} width={size} height={size} role="img" aria-label={v}>
      <rect x={-1} y={-1} width={m + 2} height={m + 2} fill="#fff" />
      <g fill="#000">{cells}</g>
    </svg>
  );
}

/** Label/value rows for the money summary. */
export function totalsRows(d: PDoc, o: { advance?: boolean; dueLabel?: string } = {}): [string, string, boolean?][] {
  const r: [string, string, boolean?][] = [["Sub Total", n(d.subtotal)], ["Delivery Fee", n(d.shipping)]];
  if (d.discount) r.push(["Discount", `-${n(d.discount)}`]);
  if (o.advance !== false && d.advance) r.push(["Advance", `-${n(d.advance)}`]);
  r.push([o.dueLabel ?? "Due Amount", n(d.due), true]);
  return r;
}

export function Totals({ d, w = "100%", advance, dueLabel, line, bold = true }: { d: PDoc; w?: string; advance?: boolean; dueLabel?: string; line?: boolean; bold?: boolean }) {
  return (
    <div style={{ width: w, marginLeft: "auto" }}>
      {totalsRows(d, { advance, dueLabel }).map(([k, v, last]) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", fontWeight: last && bold ? 700 : 400, borderTop: last && line ? "1px solid #000" : undefined, paddingTop: last && line ? 2 : 0, fontSize: last && bold ? "1.1em" : undefined }}>
          <span>{k}</span>
          <span>{v}</span>
        </div>
      ))}
    </div>
  );
}

export type Col = "no" | "image" | "product" | "sku" | "weight" | "regular" | "price" | "qty" | "total";
const HEAD: Record<Col, string> = { no: "SL", image: "Image", product: "Product", sku: "SKU", weight: "Weight", regular: "Web Price", price: "Price", qty: "Qty", total: "Total" };

/** Product table. head: style of the header row; ruled: borders on every cell; striped: zebra rows. */
export function Items({ items, cols, c, head = "line", ruled, striped, accent, labels, skuUnder, start = 0 }: {
  items: PItem[]; cols: Col[]; c: Custom; head?: "line" | "dark" | "accent" | "light" | "none"; ruled?: boolean; striped?: boolean; accent?: string; labels?: Partial<Record<Col, string>>; skuUnder?: boolean; start?: number;
}) {
  const use = cols.filter((k) => (k === "image" ? c.image : k === "sku" ? c.sku : true));
  const bg = head === "dark" ? "#111" : head === "accent" ? accent || "#111" : head === "light" ? "#f1f5f9" : undefined;
  const fg = head === "dark" || head === "accent" ? "#fff" : undefined;
  const cell = (k: Col): CSSProperties => ({ padding: "0.25em 0.35em", textAlign: k === "product" || k === "sku" || k === "image" ? "left" : k === "no" || k === "qty" ? "center" : "right", border: ruled ? "1px solid #000" : undefined, verticalAlign: "top" });
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      {head !== "none" && (
        <thead>
          <tr style={{ background: bg, color: fg, borderBottom: head === "line" ? "1px solid #000" : undefined, borderTop: head === "line" ? "1px solid #000" : undefined }}>
            {use.map((k) => <th key={k} style={{ ...cell(k), fontWeight: 700 }}>{labels?.[k] ?? HEAD[k]}</th>)}
          </tr>
        </thead>
      )}
      <tbody>
        {items.map((i, r) => (
          <tr key={r} style={{ background: striped && r % 2 ? "#f1f5f9" : undefined, borderBottom: ruled ? undefined : "1px solid #e2e8f0" }}>
            {use.map((k) => (
              <td key={k} style={cell(k)}>
                {k === "no" ? start + r + 1
                  : k === "image" ? (i.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.image} alt="" style={{ width: "2.6em", height: "2.6em", objectFit: "cover", borderRadius: 3 }} />
                  ) : <span style={{ display: "inline-block", width: "2.6em", height: "2.6em", background: "#f1f5f9", borderRadius: 3 }} />)
                  : k === "product" ? (
                    <>
                      {itemName(i)}
                      {skuUnder && c.sku && i.sku ? <div style={em(0.8, { color: "#555" })}>{i.sku}</div> : null}
                    </>
                  )
                  : k === "sku" ? i.sku || "-"
                  : k === "weight" ? (i.weight ? `${i.weight}kg` : "-")
                  : k === "regular" ? (i.regular && i.regular > i.price ? <s>{n(i.regular)}</s> : "-")
                  : k === "price" ? n(i.price)
                  : k === "qty" ? i.qty
                  : n(i.total)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Small label/value line used in headers ("Date: 17/05/2026"). */
export function KV({ k, v, right, bold }: { k: string; v: ReactNode; right?: boolean; bold?: boolean }) {
  return (
    <div style={{ textAlign: right ? "right" : "left", fontWeight: bold ? 700 : undefined }}>
      <span>{k}: </span>
      <span>{v}</span>
    </div>
  );
}

export function Row({ children, gap = "0.6em", align = "flex-start", style }: { children: ReactNode; gap?: string; align?: CSSProperties["alignItems"]; style?: CSSProperties }) {
  return <div style={{ display: "flex", justifyContent: "space-between", alignItems: align, gap, ...style }}>{children}</div>;
}

export function Note({ title, text, box, style }: { title: string; text: string; box?: boolean; style?: CSSProperties }) {
  if (!text) return null;
  return (
    <div style={{ border: box ? "1px solid #000" : undefined, padding: box ? "0.3em 0.5em" : undefined, ...style }}>
      <b>{title}: </b>
      {text}
    </div>
  );
}

/** Split items into pages of `per` rows (multi-page templates). */
export function chunk<T>(a: T[], per: number) {
  if (!per || a.length <= per) return [a];
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += per) out.push(a.slice(i, i + per));
  return out;
}

/** One unit per row (picking labels list each piece separately). */
export const perUnit = (items: PItem[]) => items.flatMap((i) => Array.from({ length: Math.min(i.qty, 50) }, () => ({ ...i, qty: 1, total: i.price })));
