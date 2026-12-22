import { q } from "./db";

/* Dashboard overview for a date range (Asia/Dhaka days), compared with the same-length period before it. */

export type Gran = "daily" | "weekly" | "monthly";
export type Range = { from: string; to: string; preset: string };

const DAY = 86400000;
export const todayBD = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const toDate = (s: string) => new Date(`${s}T00:00:00Z`);
const fmt = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => fmt(new Date(toDate(s).getTime() + n * DAY));
const utc = (s: string, end = false) => new Date(`${s}T${end ? "23:59:59.999" : "00:00:00"}+06:00`).toISOString().slice(0, 23).replace("T", " ");
const isDay = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export const PRESETS: [string, string][] = [["today", "আজ"], ["7d", "শেষ ৭ দিন"], ["30d", "শেষ ৩০ দিন"], ["month", "এই মাস"], ["lastmonth", "গত মাস"], ["year", "এই বছর"]];

export function resolveRange(sp: Record<string, unknown>): Range {
  const t = todayBD();
  const p = String(sp.range || "");
  if (p === "custom" && isDay(sp.from) && isDay(sp.to)) {
    const [a, b] = [String(sp.from), String(sp.to)].sort();
    return { from: a < addDays(t, -730) ? addDays(t, -730) : a, to: b > t ? t : b, preset: "custom" };
  }
  if (p === "today") return { from: t, to: t, preset: p };
  if (p === "7d") return { from: addDays(t, -6), to: t, preset: p };
  if (p === "30d") return { from: addDays(t, -29), to: t, preset: p };
  if (p === "year") return { from: `${t.slice(0, 4)}-01-01`, to: t, preset: p };
  if (p === "lastmonth") {
    const first = `${t.slice(0, 7)}-01`;
    const end = addDays(first, -1);
    return { from: `${end.slice(0, 7)}-01`, to: end, preset: p };
  }
  return { from: `${t.slice(0, 7)}-01`, to: t, preset: "month" };
}

export const rangeLabel = (r: Range) => {
  const f = (s: string) => toDate(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return r.from === r.to ? f(r.from) : `${f(r.from)} – ${f(r.to)}`;
};

const BAD = ["cancelled", "fake", "trash", "returned", "lost"];
export const STATUS_GROUPS: { key: string; label: string; color: string; statuses: string[] }[] = [
  { key: "delivered", label: "Delivered", color: "#3b82f6", statuses: ["delivered"] },
  { key: "processing", label: "Processing", color: "#8b5cf6", statuses: ["pending", "processing", "confirmed", "ready", "hold", "ship_later", "custom1", "custom2", "custom3", "custom4", "custom5"] },
  { key: "shipped", label: "Shipped", color: "#f59e0b", statuses: ["shipped"] },
  { key: "cancelled", label: "Cancelled", color: "#f43f5e", statuses: ["cancelled", "returned", "lost", "fake"] },
];

type ORow = { id: number; d: string; total: number; status: string; phone: string };
const change = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 1000) / 10 : a ? 100 : 0);

function bucketKey(d: string, g: Gran) {
  if (g === "monthly") return d.slice(0, 7);
  if (g === "weekly") {
    const x = toDate(d);
    const dow = (x.getUTCDay() + 6) % 7; // Monday start
    return fmt(new Date(x.getTime() - dow * DAY));
  }
  return d;
}
const bucketLabel = (k: string, g: Gran) =>
  g === "monthly" ? toDate(`${k}-01`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }) : toDate(k).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function buckets(from: string, to: string, g: Gran) {
  const keys: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const k = bucketKey(d, g);
    if (keys[keys.length - 1] !== k) keys.push(k);
  }
  return keys;
}

export async function overview(r: Range, gran: Gran) {
  const days = Math.round((toDate(r.to).getTime() - toDate(r.from).getTime()) / DAY) + 1;
  const pFrom = addDays(r.from, -days);
  const pTo = addDays(r.from, -1);
  const rows = await q<ORow>(
    `SELECT id, DATE_FORMAT(CONVERT_TZ(created_at,'+00:00','+06:00'),'%Y-%m-%d') d, total, status, phone FROM orders
     WHERE status <> 'trash' AND created_at BETWEEN $1 AND $2`,
    [utc(pFrom), utc(r.to, true)],
  );
  const cur = rows.filter((o) => o.d >= r.from);
  const prev = rows.filter((o) => o.d < r.from);
  const good = (a: ORow[]) => a.filter((o) => !BAD.includes(o.status));

  // Customers: first-ever order date per phone decides "new" vs "returning".
  const phones = [...new Set(rows.map((o) => o.phone))];
  const firsts = phones.length
    ? await q<{ phone: string; d: string }>(
        `SELECT phone, DATE_FORMAT(CONVERT_TZ(MIN(created_at),'+00:00','+06:00'),'%Y-%m-%d') d FROM orders WHERE status <> 'trash' AND phone IN ($1) GROUP BY phone`,
        [phones],
      )
    : [];
  const first = new Map(firsts.map((f) => [f.phone, f.d]));

  const kpi = (list: ORow[], from: string) => {
    const g = good(list);
    const revenue = g.reduce((a, o) => a + Number(o.total), 0);
    const custs = new Set(g.map((o) => o.phone));
    const fresh = [...custs].filter((p) => (first.get(p) ?? from) >= from).length;
    return { revenue, orders: list.length, customers: custs.size, newCustomers: fresh, aov: g.length ? revenue / g.length : 0, returning: custs.size ? Math.round(((custs.size - fresh) / custs.size) * 1000) / 10 : 0 };
  };
  const now = kpi(cur, r.from);
  const before = kpi(prev, pFrom);

  // Sparklines (daily, or weekly for long ranges) and the main chart.
  const sparkG: Gran = days > 62 ? "weekly" : "daily";
  const series = (g: Gran) => {
    const keys = buckets(r.from, r.to, g);
    const map = new Map(keys.map((k) => [k, { rev: 0, n: 0, good: 0, phones: new Set<string>() }]));
    for (const o of cur) {
      const b = map.get(bucketKey(o.d, g));
      if (!b) continue;
      b.n++;
      if (!BAD.includes(o.status)) { b.rev += Number(o.total); b.good++; b.phones.add(o.phone); }
    }
    return keys.map((k) => { const b = map.get(k)!; return { key: k, label: bucketLabel(k, g), revenue: b.rev, orders: b.n, customers: b.phones.size, aov: b.good ? b.rev / b.good : 0 }; });
  };
  const spark = series(sparkG);
  const chart = series(gran);

  const status = STATUS_GROUPS.map((s) => ({ ...s, n: cur.filter((o) => s.statuses.includes(o.status)).length }));

  const [traffic, funnelNow, funnelPrev, best, recent] = await Promise.all([
    q<{ src: string; n: number }>(
      `SELECT CASE WHEN utm_campaign IS NOT NULL AND utm_campaign <> '' THEN 'paid' ELSE COALESCE(source,'direct') END src, COUNT(DISTINCT sid) n
       FROM page_views WHERE created_at BETWEEN $1 AND $2 GROUP BY src ORDER BY n DESC`,
      [utc(r.from), utc(r.to, true)],
    ),
    funnel(utc(r.from), utc(r.to, true)),
    funnel(utc(pFrom), utc(pTo, true)),
    q<{ id: number | null; name: string; image: string | null; qty: number; revenue: number }>(
      `SELECT MAX(i.product_id) id, i.name, MAX(JSON_UNQUOTE(JSON_EXTRACT(p.images,'$[0]'))) image, SUM(i.qty) qty, SUM(i.total) revenue
       FROM order_items i JOIN orders o ON o.id = i.order_id LEFT JOIN products p ON p.id = i.product_id
       WHERE o.status NOT IN ('cancelled','fake','trash','returned','lost') AND o.created_at BETWEEN $1 AND $2
       GROUP BY i.name ORDER BY qty DESC LIMIT 5`,
      [utc(r.from), utc(r.to, true)],
    ),
    q<{ id: number; order_no: string; name: string; total: number; status: string; created_at: string }>("SELECT id, order_no, name, total, status, created_at FROM orders WHERE status <> 'trash' ORDER BY id DESC LIMIT 7"),
  ]);
  const purchasesPrev = prev.length;
  const trafficTotal = traffic.reduce((a, t) => a + Number(t.n), 0);

  return {
    days,
    now,
    change: {
      revenue: change(now.revenue, before.revenue),
      orders: change(now.orders, before.orders),
      customers: change(now.customers, before.customers),
      aov: change(now.aov, before.aov),
    },
    spark,
    chart,
    status,
    traffic: traffic.map((t) => ({ src: t.src, n: Number(t.n), pct: trafficTotal ? Math.round((Number(t.n) / trafficTotal) * 100) : 0 })),
    funnel: [
      { key: "visitors", n: funnelNow.visitors, ch: change(funnelNow.visitors, funnelPrev.visitors) },
      { key: "views", n: funnelNow.views, ch: change(funnelNow.views, funnelPrev.views) },
      { key: "cart", n: funnelNow.cart, ch: change(funnelNow.cart, funnelPrev.cart) },
      { key: "purchases", n: now.orders, ch: change(now.orders, purchasesPrev) },
    ],
    best: best.map((b) => ({ ...b, qty: Number(b.qty), revenue: Number(b.revenue) })),
    recent,
  };
}

async function funnel(a: string, b: string) {
  const [r] = await q<{ visitors: number; views: number; cart: number }>(
    `SELECT COUNT(DISTINCT sid) visitors,
       COUNT(DISTINCT CASE WHEN product_id IS NOT NULL AND event = 'view' THEN sid END) views,
       COUNT(DISTINCT CASE WHEN event IN ('cart','checkout') THEN sid END) cart
     FROM page_views WHERE created_at BETWEEN $1 AND $2`,
    [a, b],
  );
  return { visitors: Number(r?.visitors ?? 0), views: Number(r?.views ?? 0), cart: Number(r?.cart ?? 0) };
}
