import { BC, Items, Logo, Note, QR, Row, Totals, dmy, em, itemName, longDate, n, totalQty, type Custom, type PDoc, type PItem } from "./kit";

/* Courier stickers / parcel labels. Sizes are in millimetres (h 0 = auto height for roll printers). */

export type PageProps = { d: PDoc; c: Custom; items: PItem[]; page: number; pages: number; last: boolean; accent: string };
export type Tpl = { id: string; name: string; desc: string; w: number; h: number; font: number; pad?: number; accent: string; per?: number; unit?: boolean; R: (p: PageProps) => React.ReactNode };

const parcel = (d: PDoc) => d.parcel || d.no;
const courier = (d: PDoc) => d.courier || "-";
const Phone = ({ v }: { v: string }) => <span>&#9742; {v}</span>;
const Pin = ({ v }: { v: string }) => <span>&#9906; {v}</span>;
const PageNo = ({ page, pages }: { page: number; pages: number }) => (pages > 1 ? <div style={em(0.8, { textAlign: "right" })}>Page {page}/{pages}</div> : null);
const More = ({ last }: { last: boolean }) => (last ? null : <div style={em(0.85, { textAlign: "center", fontStyle: "italic", marginTop: 4 })}>Continued on next page...</div>);

/** Shared header of the "logo + date / IV no" family (stickers 7–16, 22). */
function LogoHead({ d, c, big }: { d: PDoc; c: Custom; big?: boolean }) {
  return (
    <Row align="center">
      <Logo d={d} c={c} h={big ? 30 : 22} />
      <div style={em(0.9, { textAlign: "right", fontWeight: 600 })}>
        <div>Date: {dmy(d.date)}</div>
        <div>IV No: {d.no}</div>
      </div>
    </Row>
  );
}

function Recipient({ d, c, bc = true, bold }: { d: PDoc; c: Custom; bc?: boolean; bold?: boolean }) {
  return (
    <Row style={{ marginTop: 4 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700 }}>Courier: {courier(d)}</div>
        <div style={{ fontWeight: bold ? 700 : 600 }}>&#9786; {d.customer.name}</div>
        <div style={{ fontWeight: 700 }}><Phone v={d.customer.phone} /></div>
      </div>
      {bc && c.barcode && <div style={{ width: "48%" }}><BC v={d.no} h={22} /></div>}
    </Row>
  );
}

export const STICKERS: Tpl[] = [
  {
    id: "st1", name: "Sticker 1", desc: "2 × 3 in: store-name banner, COD badge, product list, invoice barcode", w: 51, h: 76, font: 9, accent: "#000",
    R: ({ d, c, items, accent }) => (
      <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 3, height: "100%" }}>
        <div style={{ background: accent, color: "#fff", fontWeight: 800, fontStyle: "italic", fontSize: "1.7em", lineHeight: 1.1, padding: "0.2em 0.3em", borderRadius: 3 }}>{d.store.name}</div>
        <div style={{ fontWeight: 800, fontSize: "1.45em" }}>ID - {parcel(d)}</div>
        <div style={em(1.15)}>{d.customer.name}</div>
        <div style={em(1.2)}>{d.customer.phone}</div>
        <div><span style={{ background: accent, color: "#fff", fontWeight: 800, fontSize: "1.35em", padding: "0.1em 0.6em", borderRadius: 6 }}>COD - {d.due.toFixed(2)}</span></div>
        <div style={em(1.1)}>Products: {items.map((i) => `(${(c.sku && i.sku) || i.name}-${i.qty})`).join("+")}</div>
        {c.note && d.note && <div style={em(1.15, { fontWeight: 700 })}>Note - {d.note}</div>}
        <div style={{ marginTop: "auto" }}>{c.barcode && <BC v={d.no} h={26} />}</div>
      </div>
    ),
  },
  {
    id: "st2", name: "Sticker 2", desc: "3 × 4 in: full address block, ruled product table and totals", w: 76, h: 102, font: 8, accent: "#000",
    R: ({ d, c, items, last }) => (
      <div>
        <Row>
          <div style={{ fontWeight: 800, fontSize: "1.6em", lineHeight: 1.1 }}>{d.store.name}</div>
          <div style={em(0.85, { whiteSpace: "nowrap" })}>Help Line: {d.store.phone}</div>
        </Row>
        <Row style={{ marginTop: 4 }}>
          <div>
            <div>Courier: {courier(d)}</div>
            <div>Delivery ID: {parcel(d)}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div>Invoice No: {d.no}</div>
            <div>Date: {dmy(d.date)}</div>
          </div>
        </Row>
        <Row style={{ marginTop: 4 }}>
          <div style={{ flex: 1 }}>
            <b>Invoice To:</b>
            <div>&#9786; {d.customer.name}</div>
            <div style={{ fontWeight: 700 }}><Phone v={d.customer.phone} /></div>
            <div><Pin v={d.customer.address} /></div>
          </div>
          {c.barcode && <div style={{ width: "45%" }}><BC v={d.no} h={22} /></div>}
        </Row>
        <div style={{ marginTop: 6 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} ruled /></div>
        {last && <div style={{ marginTop: 6 }}><Totals d={d} w="60%" bold={false} /></div>}
      </div>
    ),
  },
  {
    id: "pos", name: "Pos Sticker", desc: "80 mm POS receipt: issued-to block, ruled items, black total band", w: 80, h: 0, font: 9, accent: "#000",
    R: ({ d, c, items, accent }) => (
      <div>
        <div style={{ textAlign: "center" }}><Logo d={d} c={c} h={26} /></div>
        <div style={em(1.2, { textAlign: "center", margin: "4px 0 8px" })}>POS Machine Bill</div>
        <Row>
          <div><b>ISSUED TO:</b><div>{d.customer.name}</div><div>{d.customer.phone}</div></div>
          <div style={{ textAlign: "right" }}><b>ORDER NO: {d.no}</b><div><b>DATE: {dmy(d.date)}</b></div></div>
        </Row>
        <div style={{ marginTop: 6 }}><Items items={items} cols={["product", "price", "qty", "total"]} c={c} head="accent" accent={accent} labels={{ product: "DESCRIPTION", price: "PRICE", qty: "QTY", total: "TOTAL" }} /></div>
        <div style={{ textAlign: "right", marginTop: 4 }}>
          <div>SUBTOTAL: {n(d.subtotal)}</div>
          {d.shipping > 0 && <div>Delivery: {n(d.shipping)}</div>}
          {d.discount > 0 && <div>Discount: -{n(d.discount)}</div>}
          {d.advance > 0 && <div>Advance: -{n(d.advance)}</div>}
        </div>
        <div style={{ background: accent, color: "#fff", fontWeight: 800, textAlign: "right", padding: "2px 4px", marginTop: 2, fontSize: "1.15em" }}>TOTAL: {n(d.due)}</div>
        <Row style={{ marginTop: 8 }}><div><b>SELLER</b><div>{d.store.name}</div></div><b>THANK YOU</b></Row>
        {c.barcode && <div style={{ width: "70%", margin: "8px auto 0" }}><BC v={d.no} h={30} /></div>}
      </div>
    ),
  },
  {
    id: "st4", name: "Sticker 4", desc: "3 × 4 in: parcel-id band and barcode, striped product table, order note box", w: 76, h: 102, font: 7.5, accent: "#111",
    R: ({ d, c, items, last, accent }) => (
      <div>
        <Row>
          <div>
            <Logo d={d} c={c} h={20} />
            <div style={{ fontWeight: 700, marginTop: 3 }}>Hotline: {d.store.phone}</div>
            <div>DATE: {longDate(d.date)}</div>
            <div>Courier : {courier(d)}</div>
          </div>
          <div style={{ width: "50%", textAlign: "center" }}>
            <div style={em(1.4, { fontWeight: 700 })}>Parcel Id</div>
            <div style={{ background: accent, color: "#fff", fontWeight: 800, fontSize: "1.1em" }}>{parcel(d)}</div>
            {c.barcode && <div style={{ marginTop: 2 }}><BC v={d.no} h={22} /></div>}
          </div>
        </Row>
        <div style={{ marginTop: 3 }}>
          <b>Invoice To:</b>
          <div>&#9786; {d.customer.name}</div>
          <div style={{ fontWeight: 700 }}><Phone v={d.customer.phone} /></div>
          <div><Pin v={d.customer.address} /></div>
        </div>
        <div style={{ marginTop: 4 }}><Items items={items} cols={["product", "qty", "price"]} c={c} head="light" striped /></div>
        {last && <div style={{ marginTop: 6 }}><Totals d={d} /></div>}
        {last && c.note && d.note && (
          <div style={{ marginTop: 5, textAlign: "center" }}>
            Order Note:
            <div style={{ border: "1px solid #000", padding: "3px 4px" }}>{d.note}</div>
          </div>
        )}
      </div>
    ),
  },
  {
    id: "st5", name: "Sticker 5", desc: "3 × 4 in: no barcode, oversized parcel ID and a boxed shipping note", w: 76, h: 102, font: 7.5, accent: "#000",
    R: ({ d, c, items, last }) => (
      <div>
        <Row>
          <div style={{ fontWeight: 800, fontSize: "1.6em", lineHeight: 1.1 }}>{d.store.name}</div>
          <div style={em(0.8, { whiteSpace: "nowrap" })}>Help Line: {d.store.phone}</div>
        </Row>
        <Row style={{ marginTop: 3 }}>
          <div>Courier: {courier(d)}</div>
          <div style={{ textAlign: "right" }}><div>Invoice No: {d.no}</div><div>Date: {dmy(d.date)}</div></div>
        </Row>
        <div style={{ fontWeight: 800, fontSize: "1.7em", lineHeight: 1.1 }}>Parcel ID:<br />{parcel(d)}</div>
        <div style={{ fontWeight: 700 }}><Phone v={d.customer.phone} /></div>
        <div>&#9786; {d.customer.name}</div>
        <b>Invoice To:</b>
        <div><Pin v={d.customer.address} /></div>
        <div style={{ marginTop: 4 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} ruled /></div>
        {last && <div style={{ marginTop: 5 }}><Totals d={d} /></div>}
        {last && <Note title="Note" text={c.note ? d.shipNote || d.note : ""} box style={{ marginTop: 5 }} />}
      </div>
    ),
  },
  {
    id: "st7", name: "Sticker 7", desc: "50 × 75 mm courier label: recipient beside the invoice barcode, big parcel barcode", w: 50, h: 75, font: 6.5, accent: "#000",
    R: ({ d, c, items, last }) => (
      <div>
        <LogoHead d={d} c={c} />
        <Row style={{ marginTop: 3 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>&#9786; {d.customer.name}</div>
            <div style={{ fontWeight: 700 }}><Phone v={d.customer.phone} /></div>
          </div>
          {c.barcode && <div style={{ width: "50%" }}><BC v={d.no} h={18} /></div>}
        </Row>
        <div><Pin v={d.customer.address} /></div>
        <Row style={{ fontWeight: 700, marginTop: 2 }}><span>{courier(d)}</span><span>Parcel ID: {parcel(d)}</span></Row>
        {c.barcode && <BC v={parcel(d)} h={26} label={false} />}
        <div style={{ marginTop: 3 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} /></div>
        {last && <div style={{ marginTop: 4 }}><Totals d={d} advance={false} bold={false} /></div>}
      </div>
    ),
  },
  {
    id: "st8", name: "Sticker 8 Multi Page Supported", desc: "70 × 88 mm: carries 4 products, then continues onto extra pages", w: 70, h: 88, font: 7, per: 4, accent: "#000",
    R: ({ d, c, items, last, page, pages }) => (
      <div>
        <LogoHead d={d} c={c} big />
        <PageNo page={page} pages={pages} />
        <Recipient d={d} c={c} />
        <div><Pin v={d.customer.address} /></div>
        <div style={{ fontWeight: 700, marginTop: 3 }}>Parcel ID: {parcel(d)}</div>
        <div style={{ marginTop: 3 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} skuUnder /></div>
        {last ? <div style={{ marginTop: 6 }}><Totals d={d} advance={false} /></div> : <More last={last} />}
        {last && <Note title="Shipping Note" text={c.note ? d.shipNote : ""} box style={{ marginTop: 5, fontSize: "0.9em" }} />}
      </div>
    ),
  },
  {
    id: "st9", name: "Sticker 9 - Enhanced Print", desc: "50 × 75 mm: SKU-led product rows, facing totals, shipping note", w: 50, h: 75, font: 7.5, accent: "#000",
    R: ({ d, c, items, last }) => (
      <div>
        <LogoHead d={d} c={c} />
        <Recipient d={d} c={c} bold />
        <div><Pin v={d.customer.address} /></div>
        <div style={{ fontWeight: 800, fontSize: "1.2em", marginTop: 2 }}>Parcel ID: {parcel(d)}</div>
        <div style={{ marginTop: 3 }}><Items items={items.map((i) => ({ ...i, name: (c.sku && i.sku) || i.name, variant: c.sku && i.sku ? i.name : i.variant }))} cols={["product", "qty", "price", "total"]} c={{ ...c, sku: false }} head="none" /></div>
        {last && (
          <>
            <Row style={{ marginTop: 6 }}><span>Sub Total: {n(d.subtotal)}</span><span>Delivery: {n(d.shipping)}</span></Row>
            {d.discount > 0 && <Row><span>Discount:</span><span>-{n(d.discount)}</span></Row>}
            <Row style={{ fontWeight: 800, fontSize: "1.3em" }}><span>Due Amount</span><span>{n(d.due)}</span></Row>
            {c.note && d.shipNote && <div style={{ marginTop: 4 }}><b>Shipping Note:</b><div>{d.shipNote}</div></div>}
          </>
        )}
      </div>
    ),
  },
  {
    id: "st10", name: "Sticker 10 - 2 inch Auto Height", desc: "2 in wide, cut to length: sticker 9 on a roll", w: 51, h: 0, font: 7, accent: "#000",
    R: ({ d, c, items }) => (
      <div>
        <LogoHead d={d} c={c} />
        <Recipient d={d} c={c} bold />
        <div><Pin v={d.customer.address} /></div>
        <div style={{ fontWeight: 700, marginTop: 2 }}>Parcel ID: {parcel(d)}</div>
        <div style={{ marginTop: 3 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} skuUnder /></div>
        <Row style={{ marginTop: 4 }}><span>Sub Total: {n(d.subtotal)}</span><span>Delivery: {n(d.shipping)}</span></Row>
        <Row style={{ fontWeight: 800, fontSize: "1.2em" }}><span>Due Amount</span><span>{n(d.due)}</span></Row>
        {c.note && d.shipNote && <div style={{ marginTop: 4 }}><b>Shipping Note:</b><div>{d.shipNote}</div></div>}
      </div>
    ),
  },
  {
    id: "st11", name: "Sticker 11 - 3 inch Auto Height", desc: "3 in wide, cut to length: sticker 9 on a roll, set larger", w: 76, h: 0, font: 8, accent: "#000",
    R: ({ d, c, items }) => (
      <div>
        <LogoHead d={d} c={c} big />
        <Recipient d={d} c={c} bold />
        <div><Pin v={d.customer.address} /></div>
        <div style={{ fontWeight: 700, marginTop: 3, fontSize: "1.1em" }}>Parcel ID: {parcel(d)}</div>
        <div style={{ marginTop: 3 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} skuUnder /></div>
        <Row style={{ marginTop: 6 }}><span>Sub Total: {n(d.subtotal)}</span><span>Delivery: {n(d.shipping)}</span></Row>
        <Row style={{ fontWeight: 800, fontSize: "1.2em" }}><span>Due Amount</span><span>{n(d.due)}</span></Row>
        {c.note && d.shipNote && <div style={{ marginTop: 5 }}><b>Shipping Note:</b><div>{d.shipNote}</div></div>}
      </div>
    ),
  },
  {
    id: "st12", name: "Sticker 12 - Print Ready", desc: "50 × 74 mm framed: boxed invoice and courier barcodes, pill COD", w: 50, h: 74, font: 7, accent: "#000",
    R: ({ d, c, accent }) => (
      <div style={{ border: `2px solid ${accent}`, borderRadius: 4, padding: 4, height: "100%", display: "flex", flexDirection: "column", gap: 3 }}>
        <Row><b style={em(1.3, { lineHeight: 1.1 })}>{d.store.name}</b><div style={{ textAlign: "right" }}><div>Date: {dmy(d.date)}</div><b>Iv No: {d.no}</b></div></Row>
        <div><span style={{ display: "inline-block", width: "3.5em" }}>NAME</span><b>{d.customer.name}</b></div>
        <div><span style={{ display: "inline-block", width: "3.5em" }}>PHONE</span><b>{d.customer.phone}</b></div>
        {c.barcode && <div style={{ border: "1px solid #000", padding: 2 }}><BC v={d.no} h={24} /></div>}
        <b>Courier: {courier(d)}</b>
        <b style={em(1.15)}>Parcel ID: {parcel(d)}</b>
        {c.barcode && <div style={{ border: "1px solid #000", padding: 2 }}><div style={em(0.8, { textAlign: "center" })}>COURIER BARCODE</div><BC v={parcel(d)} h={26} label={false} /></div>}
        <div style={{ marginTop: "auto", background: accent, color: "#fff", fontWeight: 800, fontSize: "1.5em", textAlign: "center", borderRadius: 99, padding: "2px 0" }}>COD - {n(d.due)}</div>
      </div>
    ),
  },
  {
    id: "st14", name: "Sticker 14 - 4x3 (SKU rows)", desc: "3 × 4 in picking label: one row per unit, oversized phone", w: 76, h: 102, font: 8, unit: true, per: 12, accent: "#000",
    R: ({ d, c, items, last, page, pages }) => (
      <div>
        <LogoHead d={d} c={c} big />
        <PageNo page={page} pages={pages} />
        <Row style={{ marginTop: 3 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>Courier: {courier(d)}</div>
            <div style={{ fontWeight: 700 }}>&#9786; {d.customer.name}</div>
            <div style={{ fontWeight: 800, fontSize: "1.4em" }}><Phone v={d.customer.phone} /></div>
          </div>
          {c.barcode && <div style={{ width: "45%" }}><BC v={d.no} h={22} /></div>}
        </Row>
        <div style={{ marginTop: 3 }}><Items items={items.map((i) => ({ ...i, name: i.sku || i.name, variant: null }))} cols={["product", "price", "total"]} c={c} head="line" labels={{ product: "SKU" }} /></div>
        {last ? (
          <div style={{ marginTop: 8 }}>
            <Row><span>Sub Total: {n(d.subtotal)}</span><span>Delivery: {n(d.shipping)}</span></Row>
            <Row style={{ fontWeight: 800, fontSize: "1.2em" }}><span>Due Amount</span><span>{n(d.due)}</span></Row>
            {c.note && d.shipNote && <div><b>Shipping Note:</b> {d.shipNote}</div>}
          </div>
        ) : <More last={last} />}
      </div>
    ),
  },
  {
    id: "st15", name: "Sticker 15 - 3 inch with Order Note", desc: "3 in wide, cut to length: sticker 11 with the order note in place of the shipping note", w: 76, h: 0, font: 8, accent: "#000",
    R: ({ d, c, items }) => (
      <div>
        <LogoHead d={d} c={c} big />
        <Recipient d={d} c={c} bold />
        <div><Pin v={d.customer.address} /></div>
        <div style={{ fontWeight: 700, marginTop: 3, fontSize: "1.1em" }}>Parcel ID: {parcel(d)}</div>
        <div style={{ marginTop: 3 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} skuUnder /></div>
        <Row style={{ marginTop: 6 }}><span>Sub Total: {n(d.subtotal)}</span><span>Delivery: {n(d.shipping)}</span></Row>
        <Row style={{ fontWeight: 800, fontSize: "1.2em" }}><span>Due Amount</span><span>{n(d.due)}</span></Row>
        {c.note && d.note && <div style={{ marginTop: 6 }}><b>Order Note:</b><div>{d.note}</div></div>}
      </div>
    ),
  },
  {
    id: "st16", name: "Sticker 16 - 3x3 inch", desc: "3 × 3 in square picking label: one row per unit, continues onto extra pages", w: 76, h: 76, font: 7.5, unit: true, per: 7, accent: "#000",
    R: ({ d, c, items, last, page, pages }) => (
      <div>
        <LogoHead d={d} c={c} />
        <PageNo page={page} pages={pages} />
        <Row style={{ marginTop: 2 }}>
          <div style={{ flex: 1 }}>
            <div>Courier: {courier(d)}</div>
            <div>{d.customer.name}</div>
            <div style={{ fontWeight: 800, fontSize: "1.3em" }}>{d.customer.phone}</div>
          </div>
          {c.barcode && <div style={{ width: "48%" }}><BC v={d.no} h={20} /></div>}
        </Row>
        <div>{d.customer.address}</div>
        <div style={{ marginTop: 3 }}><Items items={items.map((i) => ({ ...i, name: i.sku || i.name, variant: null }))} cols={["product", "price", "total"]} c={c} head="line" labels={{ product: "SKU" }} /></div>
        {last ? (
          <div style={{ marginTop: 6 }}>
            <Row><span>Sub Total: {n(d.subtotal)}</span><span>Delivery: {n(d.shipping)}</span></Row>
            <Row style={{ fontWeight: 800 }}><span>Due Amount</span><span>{n(d.due)}</span></Row>
            {c.note && d.shipNote && <div style={{ fontWeight: 700 }}>Note: {d.shipNote}</div>}
          </div>
        ) : <More last={last} />}
      </div>
    ),
  },
  {
    id: "st17", name: "Sticker 17 - 38x25mm", desc: "38 × 25 mm mini: invoice barcode and COD amount only", w: 38, h: 25, font: 6, pad: 1.5, accent: "#000",
    R: ({ d, c }) => (
      <div style={{ textAlign: "center", lineHeight: 1.05 }}>
        <div style={{ fontWeight: 700, fontSize: "1.25em", whiteSpace: "nowrap", overflow: "hidden" }}>{d.store.name}</div>
        <div style={em(1.05)}>Invoice: {d.no}</div>
        {c.barcode && <BC v={d.no} h={30} label={false} />}
        <div style={em(1.05)}>Parcel ID: {parcel(d)}</div>
        <div style={{ fontWeight: 800, fontSize: "1.9em" }}>COD: {n(d.due)} TK</div>
      </div>
    ),
  },
  {
    id: "st18", name: "Sticker 18 - 3x4 client", desc: "3 × 4 in: heavy black frame, parcel-id band, ruled product/qty table", w: 76, h: 102, font: 7.5, accent: "#000",
    R: ({ d, c, items, accent }) => (
      <div style={{ border: `3px solid ${accent}`, height: "100%", padding: 5, display: "flex", flexDirection: "column" }}>
        <Row align="center">
          <Logo d={d} c={c} h={26} />
          <div style={{ width: "62%", textAlign: "center" }}>
            <div style={{ fontWeight: 700 }}>PARCEL ID</div>
            <div style={{ background: accent, color: "#fff", fontWeight: 800, fontSize: "1.3em" }}>{parcel(d)}</div>
            {c.barcode && <BC v={parcel(d)} h={20} label={false} />}
            <div style={em(0.8)}>Invoice: {d.no}</div>
          </div>
        </Row>
        <div style={{ display: "grid", gridTemplateColumns: "6em 1fr", marginTop: 6, rowGap: 1 }}>
          <span>Name:</span><b>{d.customer.name}</b>
          <span>Number:</span><b>{d.customer.phone}</b>
          <span>Date/Time:</span><b>{longDate(d.date)}</b>
        </div>
        <div style={{ marginTop: 6 }}><Items items={items} cols={["product", "qty"]} c={c} ruled labels={{ qty: "QTY" }} /></div>
        <div style={{ marginTop: "auto" }}>
          <Row style={{ fontWeight: 700, borderBottom: "1px solid #000" }}><span>Total Product:</span><span>{totalQty(items)}</span></Row>
          <Row style={{ fontWeight: 800, fontSize: "1.2em" }}><span>Total Bill:</span><span>{n(d.due)}</span></Row>
        </div>
      </div>
    ),
  },
  {
    id: "st19", name: "Sticker 19 - 45x35mm", desc: "45 × 35 mm: store, phone, product names and the parcel ID", w: 45, h: 35, font: 7, accent: "#000",
    R: ({ d, items }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ fontWeight: 800, fontSize: "1.6em", lineHeight: 1.1 }}>{d.store.name}</div>
        <div style={{ fontWeight: 800, fontSize: "1.5em" }}>{d.customer.phone}</div>
        <div style={{ marginTop: 3, paddingLeft: 4 }}>{items.slice(0, 4).map((i, k) => <div key={k}>{itemName(i)}</div>)}</div>
        <div style={{ marginTop: "auto", fontWeight: 800, fontSize: "1.25em" }}>Parcel ID: {parcel(d)}</div>
      </div>
    ),
  },
  {
    id: "st20", name: "Sticker 20 - 3x4 reference", desc: "75 × 100 mm: full-width name band, both barcodes, COD band and order note", w: 75, h: 100, font: 7.5, accent: "#000",
    R: ({ d, c, items, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 3 }}>
        <div style={{ background: accent, color: "#fff", textAlign: "center", fontWeight: 800, fontSize: "1.6em" }}>{d.store.name}</div>
        <Row align="flex-end">
          <div><div style={em(0.85)}>{d.customer.name}</div><div style={{ fontWeight: 800, fontSize: "1.3em" }}>{d.customer.phone}</div></div>
          {c.barcode && <div style={{ width: "48%" }}><BC v={d.no} h={20} /></div>}
        </Row>
        <div style={{ textAlign: "center", fontWeight: 700 }}>Parcel ID - {parcel(d)}</div>
        {c.barcode && <BC v={parcel(d)} h={26} label={false} />}
        <div style={{ textAlign: "center", fontWeight: 800, fontSize: "1.3em" }}>Products</div>
        <Items items={items.slice(0, 5)} cols={["product", "qty", "total"]} c={c} ruled head="none" />
        <div style={{ marginTop: "auto", background: accent, color: "#fff", textAlign: "center", fontWeight: 800, fontSize: "1.6em" }}>COD - {n(d.due)}/=</div>
        {c.note && d.note && <div style={{ textAlign: "center" }}><b style={em(1.2)}>Order Note</b><div>{d.note}</div></div>}
      </div>
    ),
  },
  {
    id: "st21", name: "Sticker 21 - 50x75mm QR COD", desc: "50 × 75 mm: invoice QR, rounded COD band, full-width courier barcode", w: 50, h: 75, font: 6.5, accent: "#000",
    R: ({ d, c, items, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 2 }}>
        <Row align="flex-start"><Logo d={d} c={c} h={20} />{c.barcode && <QR v={d.no} size={52} />}</Row>
        <b style={em(1.2)}>{d.store.name}</b>
        <div>{d.store.phone}</div>
        <div style={{ background: accent, color: "#fff", fontWeight: 800, fontSize: "1.5em", textAlign: "center", borderRadius: 4 }}>COD: ৳{n(d.due)}</div>
        <div style={em(0.85, { fontWeight: 700, letterSpacing: 1 })}>RECIPIENT</div>
        <b style={em(1.15)}>{d.customer.name}</b>
        <div>{d.customer.phone}</div>
        <div>{d.customer.address}</div>
        <div style={{ borderTop: "1px dashed #000", paddingTop: 2 }}>Invoice: {d.no}<br />{courier(d)}<br />{parcel(d)}</div>
        <div style={{ borderTop: "1px dashed #000", paddingTop: 2 }}><div style={em(0.85, { fontWeight: 700 })}>PRODUCT</div>{items.map(itemName).join(", ")}</div>
        <div style={{ marginTop: "auto" }}>{c.barcode && <BC v={parcel(d)} h={24} />}</div>
      </div>
    ),
  },
  {
    id: "st22", name: "Sticker 22 - No Price (Multi Page)", desc: "70 × 88 mm: product and quantity only, no prices anywhere", w: 70, h: 88, font: 7, per: 6, accent: "#000",
    R: ({ d, c, items, last, page, pages }) => (
      <div>
        <LogoHead d={d} c={c} big />
        <PageNo page={page} pages={pages} />
        <Recipient d={d} c={c} />
        <div><Pin v={d.customer.address} /></div>
        <div style={{ fontWeight: 700, marginTop: 3 }}>Parcel ID: {parcel(d)}</div>
        <div style={{ marginTop: 3 }}><Items items={items} cols={["product", "qty"]} c={c} skuUnder /></div>
        {last ? <Note title="Shipping Note" text={c.note ? d.shipNote : ""} box style={{ marginTop: 8, fontWeight: 700 }} /> : <More last={last} />}
      </div>
    ),
  },
];

