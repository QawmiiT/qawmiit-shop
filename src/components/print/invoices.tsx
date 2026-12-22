import { BC, Items, Logo, Note, Row, Totals, dmy, em, itemName, longDate, n, totalQty, type Custom, type PDoc } from "./kit";
import type { Tpl } from "./stickers";

/* Full-page invoices (A4, A5 and 200 mm half sheets). Sizes in millimetres. */

const parcel = (d: PDoc) => d.parcel || "-";
const thanks = (c: Custom) => c.footer || "Thank you for your business.";

function BillTo({ d, title = "BILLING TO", big }: { d: PDoc; title?: string; big?: boolean }) {
  return (
    <div>
      <div style={em(0.85, { fontWeight: 700, color: "#555" })}>{title}</div>
      <div style={{ fontWeight: 700, fontSize: big ? "1.15em" : undefined }}>{d.customer.name}</div>
      <div style={{ fontWeight: big ? 800 : 400, fontSize: big ? "1.4em" : undefined }}>{d.customer.phone}</div>
      <div style={{ maxWidth: "26em" }}>{d.customer.address}</div>
    </div>
  );
}

function SentFrom({ d }: { d: PDoc }) {
  return (
    <div>
      <div style={em(1.2)}>Sent From</div>
      <div style={{ fontWeight: 700 }}>{d.store.name}</div>
      <div>{d.store.phone}</div>
      <div style={{ maxWidth: "18em" }}>{d.store.address}</div>
    </div>
  );
}

function Contact({ d, grey = true }: { d: PDoc; grey?: boolean }) {
  return (
    <div style={{ background: grey ? "#f1f5f9" : undefined, padding: grey ? "0.5em 0.7em" : 0, borderRadius: 4, maxWidth: "20em" }}>
      <div style={{ fontWeight: 700 }}>Contact Us</div>
      <div>{d.store.name}</div>
      <div>{d.store.phone}</div>
      <div>{d.store.address}</div>
    </div>
  );
}

function Facts({ d, courier }: { d: PDoc; courier?: boolean }) {
  return (
    <div style={{ textAlign: "right" }}>
      <div>Invoice No: <b>{d.no}</b></div>
      <div>Invoice Date: {dmy(d.date)}</div>
      <div>Total Items: {totalQty(d.items)}</div>
      {courier && <div>Delivery: {d.courier || "-"}</div>}
      {courier && <div>Tracking: {parcel(d)}</div>}
    </div>
  );
}

const More = ({ last }: { last: boolean }) => (last ? null : <div style={em(0.9, { textAlign: "center", fontStyle: "italic", marginTop: 6 })}>Continued on next page...</div>);

export const INVOICES: Tpl[] = [
  {
    id: "inv1", name: "Invoice 1", desc: "A4: yellow bands, a product photo column and an orange payable band", w: 210, h: 297, font: 11, pad: 12, accent: "#facc15", per: 14,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><Logo d={d} c={c} h={30} /><div style={{ fontWeight: 700, marginTop: 4 }}>{d.store.name}</div><div style={em(0.85)}>{thanks(c)}</div></div>
          <div style={{ background: "#111", color: "#fff", fontWeight: 700, padding: "0.2em 0.8em" }}>INVOICE</div>
        </Row>
        <Row align="center" style={{ marginTop: 10 }}><div style={{ flex: 1, height: 18, background: accent }} /><div style={{ fontWeight: 800, fontSize: "1.8em" }}>INVOICE</div><div style={{ width: 18, height: 18, background: accent }} /></Row>
        <Row style={{ marginTop: 10 }}>
          <BillTo d={d} title="INVOICE TO:" />
          <div style={{ textAlign: "right" }}><div>Invoice No: {d.no}</div><div>Invoice Date: {dmy(d.date)}</div>{c.barcode && <div style={{ width: 150, marginLeft: "auto" }}><BC v={d.no} h={26} /></div>}</div>
        </Row>
        <div style={{ marginTop: 12 }}><Items items={items} cols={["image", "product", "qty", "price", "total"]} c={c} head="dark" labels={{ price: "UNIT PRICE", total: "AMOUNT", product: "PRODUCTS", image: "Img" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: "auto", paddingTop: 16 }} align="flex-end">
            <div><div style={{ fontWeight: 700, marginBottom: 6 }}>{thanks(c)}</div><Contact d={d} /></div>
            <div style={{ width: "36%" }}>
              <Totals d={d} bold={false} />
              <Row style={{ background: "#fb923c", fontWeight: 800, padding: "0.2em 0.4em", marginTop: 4 }}><span>Total</span><span>{n(d.due)}</span></Row>
            </div>
          </Row>
        )}
        {last && <Row align="center" style={{ marginTop: 16 }}><div style={{ flex: 1, height: 18, background: accent }} /><span style={{ fontWeight: 700 }}>Signature</span><div style={{ width: 18, height: 18, background: accent }} /></Row>}
      </div>
    ),
  },
  {
    id: "inv2", name: "Invoice 2", desc: "A4: black and white throughout, solid INVOICE chip, black table head and payable band", w: 210, h: 297, font: 11, pad: 12, accent: "#111", per: 16,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div style={{ background: accent, color: "#fff", fontWeight: 800, fontSize: "1.6em", padding: "0.2em 1em" }}>INVOICE</div>
          <div style={{ textAlign: "right" }}><Logo d={d} c={c} h={30} /><div style={{ fontWeight: 700 }}>{d.store.name}</div><div>INVOICE # {d.no}</div><div>Date: {dmy(d.date)}</div>{c.barcode && <div style={{ width: 150, marginLeft: "auto" }}><BC v={d.no} h={24} label={false} /></div>}</div>
        </Row>
        <div style={{ marginTop: 8 }}><BillTo d={d} title="BILLING TO" /></div>
        <div style={{ marginTop: 10 }}><Items items={items} cols={["product", "price", "qty", "total"]} c={c} head="accent" accent={accent} skuUnder labels={{ product: "PRODUCT", price: "PRICE", qty: "QTY", total: "TOTAL" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: "auto" }} align="flex-end">
            <Contact d={d} grey={false} />
            <div style={{ width: "35%" }}><Totals d={d} bold={false} /><Row style={{ background: accent, color: "#fff", fontWeight: 800, padding: "0.2em 0.4em", marginTop: 4 }}><span>TOTAL</span><span>{n(d.due)}</span></Row></div>
          </Row>
        )}
        {last && <Row align="center" style={{ background: accent, color: "#fff", padding: "0.5em 1em", marginTop: 14 }}><span style={{ letterSpacing: 4, fontSize: "1.4em" }}>&#9679;&#9679;&#9679;&#9679;</span><span>{d.store.phone}</span></Row>}
      </div>
    ),
  },
  {
    id: "inv3", name: "Invoice 3", desc: "200 × 148 mm: a Sent From panel giving the merchant's details beside the barcode", w: 200, h: 148, font: 9.5, pad: 9, accent: "#111", per: 6,
    R: ({ d, c, items, last }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><div style={{ fontWeight: 800, fontSize: "2em" }}>INVOICE</div><Logo d={d} c={c} h={24} /><div style={{ marginTop: 6 }}><BillTo d={d} title="BILLING TO" big /></div></div>
          <div style={{ textAlign: "right" }}>{c.barcode && <div style={{ width: 170, marginLeft: "auto" }}><BC v={d.no} h={30} /></div>}<div style={{ marginTop: 4 }}><SentFrom d={d} /></div><div style={{ fontWeight: 800, fontSize: "1.3em" }}>INVOICE # {d.no}</div><div>Date: {dmy(d.date)}</div></div>
        </Row>
        <div style={{ marginTop: 8 }}><Items items={items} cols={["product", "price", "qty", "total"]} c={c} skuUnder labels={{ product: "PRODUCT", price: "PRICE", qty: "QTY", total: "TOTAL" }} /></div>
        <More last={last} />
        {last && <div style={{ marginTop: "auto" }}><Totals d={d} w="35%" dueLabel="TOTAL" line /></div>}
      </div>
    ),
  },
  {
    id: "inv4", name: "Invoice 4", desc: "A4: order and shipping notes over a grey contact card, against the totals", w: 210, h: 297, font: 10, pad: 12, accent: "#111", per: 18,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><div style={{ background: accent, color: "#fff", fontWeight: 700, display: "inline-block", padding: "0.2em 1em" }}>INVOICE</div><div style={{ marginTop: 6 }}><BillTo d={d} title="Billing To" /></div></div>
          <div style={{ textAlign: "right" }}><Logo d={d} c={c} h={28} /><div>INVOICE # {d.no}</div><div>Date: {dmy(d.date)}</div>{c.barcode && <div style={{ width: 150, marginLeft: "auto" }}><BC v={d.no} h={24} /></div>}</div>
        </Row>
        <div style={{ marginTop: 10 }}><Items items={items} cols={["product", "price", "qty", "total"]} c={c} head="dark" skuUnder labels={{ product: "PRODUCTS", price: "PRICE", qty: "QTY", total: "TOTAL" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: 14 }}>
            <div style={{ maxWidth: "55%" }}>
              {c.note && <Note title="Note" text={d.note} />}
              {c.note && <Note title="Shipping Note" text={d.shipNote} style={{ marginTop: 3 }} />}
              <div style={{ marginTop: 8 }}><Contact d={d} /></div>
            </div>
            <div style={{ width: "32%" }}><Totals d={d} line /></div>
          </Row>
        )}
        {last && <div style={{ textAlign: "center", marginTop: 20 }}>{c.footer || "Thank you for your Purchase"}</div>}
      </div>
    ),
  },
  {
    id: "inv5", name: "Invoice 5", desc: "200 × 148 mm: three columns (recipient, merchant, invoice facts) then the barcode", w: 200, h: 148, font: 9, pad: 9, accent: "#111", per: 6,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row align="center"><Logo d={d} c={c} h={26} /><div style={{ background: accent, color: "#fff", fontWeight: 800, fontSize: "1.4em", padding: "0.1em 0.8em" }}>INVOICE</div></Row>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 8 }}>
          <BillTo d={d} title="Billing To" />
          <Contact d={d} grey={false} />
          <div style={{ textAlign: "right" }}><div>Invoice No: {d.no}</div><div>Invoice Date: {dmy(d.date)}</div><div>Total Items: {totalQty(d.items)}</div>{c.barcode && <div style={{ width: 140, marginLeft: "auto" }}><BC v={d.no} h={24} label={false} /></div>}</div>
        </div>
        <div style={{ marginTop: 8 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} head="dark" skuUnder labels={{ product: "PRODUCTS", qty: "QTY", price: "PRICE", total: "AMOUNT" }} /></div>
        <More last={last} />
        {last && <Row style={{ marginTop: "auto" }}><div>{c.note && <Note title="Note" text={d.note} />}</div><Totals d={d} w="35%" dueLabel="Total:" /></Row>}
      </div>
    ),
  },
  {
    id: "inv6", name: "Invoice 6", desc: "200 × 148 mm: invoice 3 with the shipping note printed across the foot", w: 200, h: 148, font: 9.5, pad: 9, accent: "#111", per: 5,
    R: ({ d, c, items, last }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><div style={{ fontWeight: 800, fontSize: "2em" }}>INVOICE</div><Logo d={d} c={c} h={24} /><div style={{ marginTop: 6 }}><BillTo d={d} title="BILLING TO" big /></div></div>
          <div style={{ textAlign: "right" }}>{c.barcode && <div style={{ width: 170, marginLeft: "auto" }}><BC v={d.no} h={30} /></div>}<div style={{ marginTop: 4 }}><SentFrom d={d} /></div><div style={{ fontWeight: 800, fontSize: "1.3em" }}>INVOICE # {d.no}</div><div>Date: {dmy(d.date)}</div></div>
        </Row>
        <div style={{ marginTop: 8 }}><Items items={items} cols={["product", "price", "qty", "total"]} c={c} skuUnder labels={{ product: "PRODUCT", price: "PRICE", qty: "QTY", total: "TOTAL" }} /></div>
        <More last={last} />
        {last && <div style={{ marginTop: "auto" }}><Totals d={d} w="35%" dueLabel="TOTAL" line /></div>}
        {last && c.note && d.shipNote && <div style={{ textAlign: "center", marginTop: 6 }}>Shipping Note: {d.shipNote}</div>}
      </div>
    ),
  },
  {
    id: "inv7", name: "Invoice 7", desc: "A4: invoice 4 with a centred barcode plus item count, courier and tracking ID", w: 210, h: 297, font: 10, pad: 12, accent: "#111", per: 18,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><div style={{ background: accent, color: "#fff", fontWeight: 700, display: "inline-block", padding: "0.2em 1em" }}>INVOICE</div><div style={{ marginTop: 6 }}><BillTo d={d} title="Billing To" /></div></div>
          {c.barcode && <div style={{ width: 170 }}><BC v={d.no} h={30} /></div>}
          <div style={{ textAlign: "right" }}><Logo d={d} c={c} h={28} /><Facts d={d} courier /></div>
        </Row>
        <div style={{ marginTop: 10 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} head="dark" skuUnder labels={{ product: "PRODUCTS", qty: "QTY", price: "PRICE", total: "AMOUNT" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: 14 }}>
            <div style={{ maxWidth: "55%" }}>{c.note && <Note title="Note" text={d.note} />}{c.note && <Note title="Shipping Note" text={d.shipNote} />}<div style={{ marginTop: 8 }}><Contact d={d} /></div></div>
            <div style={{ width: "32%" }}><Totals d={d} line /></div>
          </Row>
        )}
        {last && <div style={{ textAlign: "center", marginTop: 20 }}>{c.footer || "Thank you for your Purchase"}</div>}
      </div>
    ),
  },
  {
    id: "inv8", name: "Invoice 8", desc: "200 × 148 mm: three columns of order facts, light table head, a second barcode by the totals", w: 200, h: 148, font: 9, pad: 9, accent: "#111", per: 5,
    R: ({ d, c, items, last }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row align="center">
          <div><Logo d={d} c={c} h={24} /><div style={{ fontWeight: 700, fontSize: "1.2em" }}>{d.store.name}</div><div>{d.store.phone}</div><div>{d.store.address}</div></div>
          {c.barcode && <div style={{ width: 150 }}><BC v={d.no} h={24} /></div>}
          <div style={{ background: "#f1f5f9", fontWeight: 700, padding: "0.2em 0.8em", fontSize: "1.2em" }}>INVOICE</div>
        </Row>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 8 }}>
          <BillTo d={d} title="Billing To" />
          <div><div>Invoice No: {d.no}</div><div>Invoice Date: {dmy(d.date)}</div><div>Total Items: {totalQty(d.items)}</div></div>
          <div><div>Delivery: {d.courier || "-"}</div><div>Tracking: {parcel(d)}</div></div>
        </div>
        <div style={{ marginTop: 8 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} head="light" skuUnder labels={{ product: "PRODUCTS", qty: "QTY", price: "PRICE", total: "AMOUNT" }} /></div>
        <More last={last} />
        {last && <Row style={{ marginTop: "auto" }} align="flex-end">{c.barcode ? <div style={{ width: 150 }}><BC v={d.no} h={22} /></div> : <span />}<Totals d={d} w="35%" dueLabel="Total:" /></Row>}
      </div>
    ),
  },
  {
    id: "inv9", name: "Invoice 9", desc: "200 × 180 mm: invoice 8 led by a large logo, with the order note and a custom footer line", w: 200, h: 180, font: 9.5, pad: 10, accent: "#111", per: 7,
    R: ({ d, c, items, last }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row align="center"><Logo d={d} c={c} h={44} /><div style={{ textAlign: "right" }}><div style={{ fontSize: "1.5em" }}>INVOICE</div>{c.barcode && <div style={{ width: 160 }}><BC v={d.no} h={26} label={false} /></div>}</div></Row>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 10 }}>
          <BillTo d={d} title="Billing To" />
          <div><div>Invoice No: {d.no}</div><div>Invoice Date: {dmy(d.date)}</div><div>Total Items: {totalQty(d.items)}</div></div>
          <div><div>Delivery: {d.courier || "-"}</div><div>Tracking: {parcel(d)}</div></div>
        </div>
        <div style={{ marginTop: 10 }}><Items items={items} cols={["product", "qty", "price", "total"]} c={c} skuUnder labels={{ product: "PRODUCTS", qty: "QTY", price: "PRICE", total: "AMOUNT" }} /></div>
        <More last={last} />
        {last && <Row style={{ marginTop: "auto" }}><div>{c.note && <Note title="Note" text={d.note} />}</div><Totals d={d} w="35%" dueLabel="Total:" /></Row>}
        {last && <div style={{ textAlign: "center", marginTop: 10 }}>{c.footer || "Exchange within 3 days with this invoice"}</div>}
      </div>
    ),
  },
  {
    id: "inv10", name: "Invoice 10", desc: "A4 in green: a bordered bill-to card and photo rows, continues at 8 rows a sheet", w: 210, h: 297, font: 10, pad: 14, accent: "#15803d", per: 8,
    R: ({ d, c, items, last, accent, page, pages }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><div style={{ color: accent, fontWeight: 800, fontSize: "1.5em" }}>{d.store.name}</div><div style={em(0.85)}>{d.store.phone} · {d.store.address}</div></div>
          <div style={{ textAlign: "right" }}><div>Invoice: <b>{d.no}</b></div><div>Page {page}/{pages}</div></div>
        </Row>
        <Row style={{ marginTop: 10 }}>
          <div style={{ border: `1.5px solid ${accent}`, borderRadius: 6, padding: "0.5em 0.8em", width: "48%" }}>
            <div style={{ color: accent, fontWeight: 700 }}>Bill To</div>
            <div>Name: {d.customer.name}</div><div>Phone: {d.customer.phone}</div><div>Address: {d.customer.address}</div>
            <div>Courier: {d.courier || "-"}</div><div>Tracking: {parcel(d)}</div>
          </div>
          <div style={{ textAlign: "right" }}><div style={{ color: accent, fontWeight: 700 }}>Invoice</div><div>{d.no}</div><div>Date: {dmy(d.date)}</div>{c.barcode && <div style={{ width: 150, marginLeft: "auto" }}><BC v={d.no} h={26} /></div>}</div>
        </Row>
        <div style={{ marginTop: 10 }}><Items items={items} cols={["image", "product", "price", "qty", "total"]} c={c} head="accent" accent={accent} skuUnder labels={{ price: "Unit Price" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: "auto" }}>
            <div style={{ maxWidth: "50%" }}>{c.note && d.shipNote && <div><b style={{ color: accent }}>Shipping Note</b><div>{d.shipNote}</div></div>}{c.note && d.note && <div style={{ marginTop: 10 }}><b style={{ color: accent }}>Order Note</b><div>{d.note}</div></div>}</div>
            <div style={{ width: "34%" }}><Totals d={d} dueLabel="Total Amount" /></div>
          </Row>
        )}
      </div>
    ),
  },
  {
    id: "inv11", name: "Invoice 11", desc: "A4 in green: a three-column head with a large invoice number, continues at 8 rows a sheet", w: 210, h: 297, font: 10, pad: 14, accent: "#15803d", per: 8,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 10, alignItems: "start" }}>
          <div><div style={{ color: accent, fontWeight: 700 }}>Bill To</div><div>{d.customer.name}</div><div>{d.customer.phone}</div><div>{d.customer.address}</div><div>Courier: {d.courier || "-"}</div></div>
          <div style={{ textAlign: "center" }}><Logo d={d} c={c} h={30} /><div style={em(0.85)}>{d.store.address}</div><div style={em(0.85)}>{d.store.phone}</div></div>
          <div style={{ textAlign: "right" }}><div style={{ color: accent, fontWeight: 700 }}>Invoice</div><div style={{ fontWeight: 800, fontSize: "2em" }}>{d.no}</div><div>Date: {dmy(d.date)}</div></div>
        </div>
        <div style={{ marginTop: 12 }}><Items items={items} cols={["no", "image", "product", "price", "qty", "total"]} c={c} head="line" skuUnder labels={{ price: "Unit Price" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: "auto" }}>
            <div style={{ maxWidth: "50%" }}>{c.note && d.shipNote && <div><b style={{ color: accent }}>Shipping Note</b><div>{d.shipNote}</div></div>}{c.note && d.note && <div style={{ marginTop: 10 }}><b style={{ color: accent }}>Order Note</b><div>{d.note}</div></div>}</div>
            <div style={{ width: "34%" }}><Totals d={d} dueLabel="Total Amount" /></div>
          </Row>
        )}
      </div>
    ),
  },
  {
    id: "inv12", name: "Invoice 12", desc: "A4 in navy: repeats the order below a cut line as a tear-off customer receipt", w: 210, h: 297, font: 9.5, pad: 12, accent: "#1e3a8a", per: 8,
    R: ({ d, c, items, last, accent }) => {
      const Head = () => (
        <Row>
          <div><div style={{ color: accent, fontWeight: 700 }}>Bill To</div><div style={{ fontWeight: 700 }}>{d.customer.name}</div><div>{d.customer.phone}</div><div>{d.customer.address}</div></div>
          <div style={{ textAlign: "center" }}><div style={{ color: accent, fontWeight: 800, fontSize: "1.5em" }}>{d.store.name}</div><div style={em(0.85)}>{d.store.address}</div></div>
          <div style={{ textAlign: "right" }}><div>Invoice No: <b>{d.no}</b></div><div>Date: {dmy(d.date)}</div></div>
        </Row>
      );
      return (
        <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <Head />
          <div style={{ marginTop: 10 }}><Items items={items} cols={["no", "image", "product", "price", "qty", "total"]} c={c} head="line" skuUnder labels={{ product: "Item Name", total: "Amount" }} /></div>
          <More last={last} />
          {last && <Row style={{ marginTop: 10 }}><div>{c.note && <Note title="Order Note" text={d.note} />}<div style={em(0.85, { marginTop: 6 })}>{d.store.name} · {d.store.phone}</div></div><div style={{ width: "34%" }}><Totals d={d} dueLabel="Due" line /></div></Row>}
          {last && (
            <div style={{ marginTop: "auto" }}>
              <div style={{ borderTop: "1.5px dashed #000", position: "relative", margin: "10px 0" }}><span style={{ position: "absolute", left: -2, top: -9 }}>&#9986;</span></div>
              <Head />
              <Row style={{ marginTop: 6 }} align="center"><span style={{ background: accent, color: "#fff", padding: "0.1em 0.8em", fontWeight: 700 }}>Customer Copy</span><span>Items: {totalQty(d.items)}</span><b>Due: {n(d.due)}</b></Row>
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: "inv13", name: "Invoice 13", desc: "A5 landscape: seven columns including weight, and a ruled totals grid", w: 210, h: 148, font: 9, pad: 9, accent: "#334155", per: 6,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><div style={{ fontSize: "1.6em" }}>{d.store.name}</div><div style={em(0.85)}>Bill To</div><div style={{ fontWeight: 700, fontSize: "1.2em" }}>{d.customer.name}</div><div>{d.customer.phone}</div><div>{d.customer.address}</div></div>
          <div style={{ fontWeight: 700, fontSize: "1.8em", color: accent }}>Invoice</div>
          <div style={{ textAlign: "right" }}><div>Invoice No: {d.no}</div><div>Delivery Partner: {d.courier || "-"}</div><div>Delivery ID: {parcel(d)}</div><div>Date: {longDate(d.date)}</div></div>
        </Row>
        <div style={{ marginTop: 8 }}><Items items={items} cols={["no", "image", "sku", "weight", "price", "qty", "total"]} c={{ ...c, sku: true }} head="line" labels={{ price: "Unit Price (BDT)", total: "Amount (BDT)", sku: "SKU" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: "auto" }} align="flex-end">
            <div style={em(0.85)}><div>{d.store.phone}</div><div>{d.store.website}</div><div>{d.store.address}</div></div>
            <div style={{ width: "36%", background: "#e2e8f0", padding: 4 }}><Totals d={d} dueLabel="Due Amount" line /></div>
          </Row>
        )}
        {last && c.note && d.shipNote && <div style={{ background: "#e2e8f0", textAlign: "center", marginTop: 6, padding: 2 }}>{d.shipNote}</div>}
      </div>
    ),
  },
  {
    id: "inv14", name: "Invoice 14", desc: "A5 landscape: invoice 13 showing the website price struck through", w: 210, h: 148, font: 9, pad: 9, accent: "#334155", per: 6,
    R: ({ d, c, items, last, accent }) => (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Row>
          <div><div style={{ fontSize: "1.6em" }}>{d.store.name}</div><div style={em(0.85)}>Bill To</div><div style={{ fontWeight: 700, fontSize: "1.2em" }}>{d.customer.name}</div><div>{d.customer.phone}</div><div>{d.customer.address}</div></div>
          <div style={{ fontWeight: 700, fontSize: "1.8em", color: accent }}>Invoice</div>
          <div style={{ textAlign: "right" }}><div>Invoice No: {d.no}</div><div>Delivery Partner: {d.courier || "-"}</div><div>Delivery ID: {parcel(d)}</div><div>Date: {longDate(d.date)}</div></div>
        </Row>
        <div style={{ marginTop: 8 }}><Items items={items} cols={["no", "image", "sku", "weight", "regular", "price", "qty", "total"]} c={{ ...c, sku: true }} head="line" labels={{ price: "Our Price", total: "Amount (BDT)", sku: "SKU" }} /></div>
        <More last={last} />
        {last && (
          <Row style={{ marginTop: "auto" }} align="flex-end">
            <div style={em(0.85)}><div>{d.store.phone}</div><div>{d.store.website}</div><div>{d.store.address}</div></div>
            <div style={{ width: "36%", background: "#e2e8f0", padding: 4 }}><Totals d={d} dueLabel="Due Amount" line /></div>
          </Row>
        )}
        {last && c.note && d.shipNote && <div style={{ background: "#e2e8f0", textAlign: "center", marginTop: 6, padding: 2 }}>{d.shipNote}</div>}
      </div>
    ),
  },
  {
    id: "inv15", name: "Invoice 15", desc: "7.8 × 2.6 in courier label: ruled bands, the products on one line, both barcodes", w: 198, h: 66, font: 7, pad: 3, accent: "#000",
    R: ({ d, c }) => (
      <div style={{ border: "1px solid #000", height: "100%", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid #000" }}>
          <div style={{ padding: 3, borderRight: "1px solid #000" }}><Logo d={d} c={c} h={18} /><div>Contact: {d.store.phone}</div><div>Address: {d.store.address}</div></div>
          <div style={{ padding: 3 }}><b>Shipped To</b><div>Name: {d.customer.name}</div><div>Phone: {d.customer.phone}</div><div>Address: {d.customer.address}</div></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "8em 1fr", borderBottom: "1px solid #000" }}><div style={{ padding: 3, borderRight: "1px solid #000" }}>Product Description</div><div style={{ padding: 3 }}>{d.items.map((i) => `${itemName(i)} (Qty: ${i.qty})`).join(", ")}</div></div>
        <div style={{ display: "grid", gridTemplateColumns: "8em 1fr", borderBottom: "1px solid #000" }}><div style={{ padding: 3, borderRight: "1px solid #000" }}>COD Amount</div><b style={{ padding: 3 }}>BDT {n(d.due)}</b></div>
        <div style={{ display: "grid", gridTemplateColumns: "8em 1fr", borderBottom: "1px solid #000" }}><div style={{ padding: 3, borderRight: "1px solid #000" }}>Special Instruction</div><div style={{ padding: 3 }}>{c.note ? d.shipNote || d.note || "-" : "-"}</div></div>
        <Row style={{ padding: 3 }}><span>Consignment ID: {parcel(d)}</span><span>Order Date: {dmy(d.date)}</span><span>Invoice: {d.no}</span></Row>
        {c.barcode && <Row style={{ padding: "0 3px", marginTop: "auto" }}><div style={{ width: "45%" }}><BC v={d.parcel || d.no} h={20} label={false} /></div><div style={{ width: "45%" }}><BC v={d.no} h={20} label={false} /></div></Row>}
      </div>
    ),
  },
];

