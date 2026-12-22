import type { CSSProperties } from "react";
import { Logo, Row, dmy, em, n, type Custom, type VDoc } from "./kit";

/* Purchase vouchers (A4) for supplier purchases. Five looks over one layout. */

export type VProps = { d: VDoc; c: Custom; accent: string };
export type VTpl = { id: string; name: string; desc: string; w: number; h: number; font: number; pad?: number; accent: string; look: "standard" | "bold" | "minimal" | "ledger" | "amber"; R?: undefined };

type Look = { panel?: string; chip?: CSSProperties; title?: CSSProperties; head: CSSProperties; grid?: boolean; striped?: boolean; frame?: boolean; divider: string };

function look(l: VTpl["look"], a: string): Look {
  switch (l) {
    case "bold": return { chip: { background: a, color: "#fff", padding: "0.2em 0.8em", fontWeight: 700 }, head: { background: a, color: "#fff" }, divider: a, frame: false };
    case "minimal": return { title: { color: "#555", fontWeight: 600 }, head: { borderBottom: "1px solid #cbd5e1", color: "#333" }, divider: "#cbd5e1" };
    case "ledger": return { panel: "#eff6ff", title: { color: a, fontWeight: 700 }, head: { background: a, color: "#fff" }, grid: true, striped: true, frame: true, divider: a };
    case "amber": return { panel: "#fffbeb", chip: { background: "#facc15", color: "#000", padding: "0.2em 0.8em", fontWeight: 700 }, head: { background: a, color: "#fff" }, divider: a };
    default: return { panel: "#f8fafc", title: { color: a, fontWeight: 700 }, head: { borderBottom: "1px solid #94a3b8", borderTop: "1px solid #94a3b8" }, frame: true, divider: "#cbd5e1" };
  }
}

export function Voucher({ t, d, c }: { t: VTpl; d: VDoc; c: Custom }) {
  const a = c.accent || t.accent;
  const L = look(t.look, a);
  const cell: CSSProperties = { padding: "0.35em 0.4em", border: L.grid ? `1px solid ${a}55` : undefined };
  const q = d.items.reduce((s, i) => ({ o: s.o + i.qty, r: s.r + i.received, x: s.x + i.returned }), { o: 0, r: 0, x: 0 });
  const panel = (style?: CSSProperties): CSSProperties => ({ background: L.panel, padding: L.panel ? "0.6em 0.8em" : 0, borderRadius: 3, ...style });
  return (
    <div style={{ border: L.frame ? "1px solid #cbd5e1" : undefined, padding: L.frame ? 14 : 4, height: "100%", display: "flex", flexDirection: "column" }}>
      <Row align="flex-start">
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Logo d={d} c={c} h={30} />
          <div><div style={{ fontWeight: 700, fontSize: "1.2em" }}>{d.store.name}</div><div style={em(0.85)}>{d.store.address}</div><div style={em(0.85)}>Phone: {d.store.phone}</div></div>
        </div>
        <div style={{ fontSize: "1.3em", ...(L.chip ?? L.title) }}>PURCHASE VOUCHER</div>
      </Row>
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr", gap: 10, marginTop: 14 }}>
        <div style={panel()}><div style={em(0.8, { color: "#64748b" })}>SUPPLIER</div><div style={{ fontWeight: 700 }}>{d.supplier.name || "-"}</div><div>{d.supplier.phone}</div><div>{d.supplier.address}</div></div>
        <div style={panel()}><div style={em(0.8, { color: "#64748b" })}>PURCHASE DATE</div><div>{dmy(d.date)}</div><div style={em(0.8, { color: "#64748b", marginTop: 4 })}>VOUCHER NO</div><div>{d.no}</div></div>
        <div style={panel()}><div style={em(0.8, { color: "#64748b" })}>PAYMENT</div><div>{d.due <= 0 ? "Paid" : d.paid > 0 ? "Partially Paid" : "Unpaid"}</div><div style={em(0.8, { color: "#64748b", marginTop: 4 })}>STATUS</div><div>{d.status}</div></div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}>
        <thead>
          <tr style={L.head}>
            {["#", "Item", "Ordered", "Received", "Returned", "Rate", "Total"].map((h, k) => <th key={h} style={{ ...cell, textAlign: k < 2 ? "left" : "right" }}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {d.items.map((i, r) => (
            <tr key={r} style={{ background: L.striped && r % 2 ? "#f1f5f9" : undefined, borderBottom: L.grid ? undefined : `1px solid ${L.divider}` }}>
              <td style={cell}>{r + 1}</td>
              <td style={cell}>{i.name}{c.sku && i.sku ? <div style={em(0.8, { color: "#64748b" })}>{i.sku}</div> : null}</td>
              <td style={{ ...cell, textAlign: "right" }}>{i.qty}</td>
              <td style={{ ...cell, textAlign: "right" }}>{i.received}</td>
              <td style={{ ...cell, textAlign: "right" }}>{i.returned}</td>
              <td style={{ ...cell, textAlign: "right" }}>৳{n(i.cost)}</td>
              <td style={{ ...cell, textAlign: "right" }}>৳{n(i.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: "auto" }}>
        <Row style={{ borderTop: `1px solid ${L.divider}`, borderBottom: `1px solid ${L.divider}`, padding: "0.3em 0", fontWeight: 600 }}>
          <span>Total Quantity</span><span>Ordered {q.o} · Received {q.r} · Returned {q.x}</span>
        </Row>
        <Row style={{ marginTop: 10 }} align="flex-start">
          <div style={panel({ flex: 1, minHeight: "4em" })}><div style={em(0.8, { color: "#64748b" })}>NOTE</div>{c.note ? d.note : ""}</div>
          <div style={{ width: "34%", border: t.look === "bold" || t.look === "ledger" || t.look === "amber" ? `1px solid ${a}` : undefined, padding: 6 }}>
            <Row><span>Subtotal</span><span>৳{n(d.total)}</span></Row>
            <Row style={{ fontWeight: 700 }}><span>Grand Total</span><span>৳{n(d.total)}</span></Row>
            <Row><span>Paid</span><span>৳{n(d.paid)}</span></Row>
            <Row style={{ fontWeight: 700 }}><span>Due</span><span>৳{n(d.due)}</span></Row>
          </div>
        </Row>
        <Row style={{ marginTop: 40, color: "#64748b" }}>
          <span style={{ borderTop: "1px solid #94a3b8", paddingTop: 2, width: "30%" }}>Prepared by</span>
          <span style={{ borderTop: "1px solid #94a3b8", paddingTop: 2, width: "30%", textAlign: "right" }}>Authorized Signature</span>
        </Row>
        {c.footer && <div style={{ textAlign: "center", marginTop: 8 }}>{c.footer}</div>}
      </div>
    </div>
  );
}

export const VOUCHERS: VTpl[] = [
  { id: "v1", name: "Voucher 1 - Standard", desc: "Framed A4 sheet, light panels and a purple title", w: 210, h: 297, font: 10, pad: 10, accent: "#7e22ce", look: "standard" },
  { id: "v2", name: "Voucher 2 - Bold Black", desc: "Black and white: a solid title chip, black table head and black dividers", w: 210, h: 297, font: 10, pad: 10, accent: "#111111", look: "bold" },
  { id: "v3", name: "Voucher 3 - Minimal", desc: "No frame and no fills, just thin grey dividers. Light on toner", w: 210, h: 297, font: 10, pad: 10, accent: "#475569", look: "minimal" },
  { id: "v4", name: "Voucher 4 - Blue Ledger", desc: "Framed sheet with blue panels, a blue table head and a full grid with striped rows", w: 210, h: 297, font: 10, pad: 10, accent: "#1d4ed8", look: "ledger" },
  { id: "v5", name: "Voucher 5 - Amber Band", desc: "Warm panels, a yellow title chip and an amber table head", w: 210, h: 297, font: 10, pad: 10, accent: "#d97706", look: "amber" },
];
