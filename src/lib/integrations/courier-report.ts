import "server-only";
import { one, q } from "../db";
import type { Settings } from "../settings";

export type CourierStat = { courier: string; total: number; success: number; cancel: number; error?: string };
export type CourierReport = { phone: string; total: number; success: number; cancel: number; ratio: number | null; couriers: CourierStat[]; checkedAt: string };

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const T = () => AbortSignal.timeout(15000);

/** Collects Set-Cookie values into a Cookie header. */
function jar() {
  const c = new Map<string, string>();
  return {
    take(res: Response) {
      for (const line of res.headers.getSetCookie?.() ?? []) {
        const [kv] = line.split(";");
        const i = kv.indexOf("=");
        if (i > 0) c.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim());
      }
    },
    header: () => [...c].map(([k, v]) => `${k}=${v}`).join("; "),
  };
}

async function steadfast(email: string, password: string, phone: string): Promise<CourierStat> {
  const j = jar();
  const page = await fetch("https://steadfast.com.bd/login", { headers: { "user-agent": UA }, signal: T() });
  j.take(page);
  const token = (await page.text()).match(/name="_token"\s+value="([^"]+)"/)?.[1];
  if (!token) throw new Error("login page changed");
  const login = await fetch("https://steadfast.com.bd/login", {
    method: "POST",
    redirect: "manual",
    headers: { "user-agent": UA, "content-type": "application/x-www-form-urlencoded", cookie: j.header() },
    body: new URLSearchParams({ _token: token, email, password }),
    signal: T(),
  });
  j.take(login);
  const r = await fetch(`https://steadfast.com.bd/user/frauds/check/${phone}`, { headers: { "user-agent": UA, accept: "application/json", cookie: j.header() }, signal: T() });
  const d = (await r.json().catch(() => null)) as { total_delivered?: number; total_cancelled?: number } | null;
  if (!d || d.total_delivered === undefined) throw new Error("login failed");
  const success = Number(d.total_delivered) || 0;
  const cancel = Number(d.total_cancelled) || 0;
  return { courier: "Steadfast", success, cancel, total: success + cancel };
}

async function pathao(username: string, password: string, phone: string): Promise<CourierStat> {
  const login = await fetch("https://merchant.pathao.com/api/v1/login", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ username, password }),
    signal: T(),
  });
  const token = ((await login.json().catch(() => ({}))) as { access_token?: string }).access_token;
  if (!token) throw new Error("login failed");
  const r = await fetch("https://merchant.pathao.com/api/v1/user/success", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ phone }),
    signal: T(),
  });
  const d = (await r.json().catch(() => ({}))) as { data?: { customer?: { successful_delivery?: number; total_delivery?: number } } };
  const total = Number(d.data?.customer?.total_delivery) || 0;
  const success = Number(d.data?.customer?.successful_delivery) || 0;
  return { courier: "Pathao", total, success, cancel: Math.max(0, total - success) };
}

async function redx(loginPhone: string, password: string, phone: string): Promise<CourierStat> {
  const login = await fetch("https://api.redx.com.bd/v4/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": UA, accept: "application/json" },
    body: JSON.stringify({ phone: "88" + loginPhone.replace(/^\+?88/, ""), password }),
    signal: T(),
  });
  const token = ((await login.json().catch(() => ({}))) as { data?: { accessToken?: string } }).data?.accessToken;
  if (!token) throw new Error("login failed");
  const r = await fetch(`https://redx.com.bd/api/redx_se/admin/parcel/customer-success-return-rate?phoneNumber=88${phone}`, {
    headers: { authorization: `Bearer ${token}`, "user-agent": UA, accept: "application/json" },
    signal: T(),
  });
  const d = (await r.json().catch(() => ({}))) as { data?: { deliveredParcels?: number; totalParcels?: number } };
  const total = Number(d.data?.totalParcels) || 0;
  const success = Number(d.data?.deliveredParcels) || 0;
  return { courier: "RedX", total, success, cancel: Math.max(0, total - success) };
}

export const courierCheckConfigured = (s: Settings) => {
  const c = s.courierCheck;
  return c.enabled && !!((c.steadfastEmail && c.steadfastPassword) || (c.pathaoUser && c.pathaoPassword) || (c.redxPhone && c.redxPassword));
};

/** Cached report for a phone (no network). */
export async function cachedCourierReport(phone: string) {
  const r = await one<{ report: CourierReport }>("SELECT data AS report FROM courier_reports WHERE phone = $1", [phone]);
  return r?.report ?? null;
}

/** Asks every configured courier for this phone's delivery history; result is cached. */
export async function courierReport(s: Settings, phone: string, force = false): Promise<CourierReport | null> {
  if (!courierCheckConfigured(s)) return null;
  if (!force) {
    const c = await one<{ report: CourierReport; fresh: boolean }>(
      "SELECT data AS report, checked_at > now() - INTERVAL $2 HOUR AS fresh FROM courier_reports WHERE phone = $1",
      [phone, String(s.courierCheck.cacheHours || 24)],
    );
    if (c?.fresh) return c.report;
  }
  const c = s.courierCheck;
  const jobs: [string, () => Promise<CourierStat>][] = [];
  if (c.steadfastEmail && c.steadfastPassword) jobs.push(["Steadfast", () => steadfast(c.steadfastEmail, c.steadfastPassword, phone)]);
  if (c.pathaoUser && c.pathaoPassword) jobs.push(["Pathao", () => pathao(c.pathaoUser, c.pathaoPassword, phone)]);
  if (c.redxPhone && c.redxPassword) jobs.push(["RedX", () => redx(c.redxPhone, c.redxPassword, phone)]);
  const couriers = await Promise.all(
    jobs.map(([name, fn]) => fn().catch((e: Error): CourierStat => ({ courier: name, total: 0, success: 0, cancel: 0, error: e.message }))),
  );
  const ok = couriers.filter((x) => !x.error);
  const total = ok.reduce((a, b) => a + b.total, 0);
  const success = ok.reduce((a, b) => a + b.success, 0);
  const report: CourierReport = {
    phone, total, success, cancel: ok.reduce((a, b) => a + b.cancel, 0), ratio: total ? Math.round((success / total) * 100) : null, couriers, checkedAt: new Date().toISOString(),
  };
  if (ok.length) await q("INSERT INTO courier_reports(phone, data, checked_at) VALUES ($1,$2,now()) ON DUPLICATE KEY UPDATE data = VALUES(data), checked_at = now()", [phone, report]);
  return report;
}
