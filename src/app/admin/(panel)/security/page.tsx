import { Lock } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel, Stat } from "@/components/admin/ui";
import { Submit } from "@/components/admin/submit";
import { SettingsForm } from "@/components/admin/settings-form";
import { SBool } from "@/components/admin/settings-fields";
import { loadSettings } from "@/lib/settings";
import { deviceAction } from "../../actions/auth";

export const metadata = { title: "Login Security" };

const mask = (p: string) => (p.length > 6 ? `${p.slice(0, 3)}•••••${p.slice(-3)}` : p);
const device = (ua: string | null) => {
  if (!ua) return "—";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Other";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} · ${os}`;
};

export default async function Page({ searchParams }: PageProps<"/admin/security">) {
  const me = await requireAdmin("employees");
  const who = Number((await searchParams).who) || 0;
  const [team, logs, failed, devices, settings] = await Promise.all([
    q<{ id: number; name: string; phone: string; role: string; active: boolean; last_login_at: string | null; last_logout: string | null; devices: number; idle_min: number | null }>(
      `SELECT a.id, a.name, a.phone, a.role, a.active, a.last_login_at, TIMESTAMPDIFF(MINUTE, a.last_seen_at, now()) idle_min,
         (SELECT max(created_at) FROM admin_logins l WHERE l.admin_id = a.id AND l.action = 'logout') last_logout,
         (SELECT count(DISTINCT user_agent) FROM admin_logins l WHERE l.admin_id = a.id AND l.action = 'login') devices
       FROM admins a ORDER BY a.role = 'owner' DESC, a.name`,
    ),
    q<{ id: number; name: string | null; phone: string | null; action: string; ip: string | null; user_agent: string | null; created_at: string }>(
      `SELECT l.id, a.name, l.phone, l.action, l.ip, l.user_agent, l.created_at FROM admin_logins l LEFT JOIN admins a ON a.id = l.admin_id
        WHERE ($1 = 0 OR l.admin_id = $1) ORDER BY l.id DESC LIMIT 100`,
      [who],
    ),
    one<{ n: number }>("SELECT count(*) n FROM admin_logins WHERE action = 'failed' AND created_at > now() - INTERVAL 1 DAY"),
    q<{ id: number; name: string; role: string; user_agent: string | null; ip: string | null; approved: boolean; created_at: string; last_seen_at: string }>(
      "SELECT d.id, a.name, a.role, d.user_agent, d.ip, d.approved, d.created_at, d.last_seen_at FROM admin_devices d JOIN admins a ON a.id = d.admin_id ORDER BY d.approved, d.last_seen_at DESC LIMIT 100",
    ),
    loadSettings(),
  ]);
  const active = team.filter((t) => t.active);
  const online = active.filter((t) => t.idle_min != null && t.idle_min < 5).length;
  const idle = active.filter((t) => t.idle_min != null && t.idle_min >= 5 && t.idle_min < 30).length;
  const owner = me.role === "owner";
  const state = (m: number | null) => (m == null ? "—" : m < 5 ? "🟢 Online" : m < 30 ? `🟡 Idle (${m} মি.)` : "⚪ Offline");
  return (
    <div className="space-y-4">
      <PageHead title="Login Security" icon={Lock} />
      <p className="text-sm text-slate-500 -mt-3">কে কখন কোথা থেকে প্যানেলে লগইন করেছে। ৫ বার ভুল পাসওয়ার্ড দিলে ১০ মিনিট লগইন বন্ধ থাকে।</p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Stat label="ONLINE NOW" value={online} sub="গত ৫ মিনিটে সক্রিয়" />
        <Stat label="IDLE" value={idle} sub="৫-৩০ মিনিট নিষ্ক্রিয়" />
        <Stat label="TEAM" value={team.filter((t) => t.active).length} sub="people with panel access" />
        <Stat label="LOGINS TODAY" value={logs.filter((l) => l.action === "login" && Date.now() - new Date(l.created_at).getTime() < 86400000).length} />
        <Stat label="FAILED (24h)" value={failed?.n ?? 0} sub="ভুল পাসওয়ার্ডে চেষ্টা" />
      </div>
      <Panel title="Team">
        <div className="overflow-x-auto">
          <table className="admin">
            <thead><tr><th>Person</th><th>Status</th><th>Last Login</th><th>Last Logout</th><th>Devices</th></tr></thead>
            <tbody>{team.map((t) => (
              <tr key={t.id}>
                <td><a href={`?who=${t.id}`} className="font-semibold text-brand">{t.name}</a><p className="text-xs text-slate-500 capitalize">{t.role} · {mask(t.phone)}{t.active ? "" : " · disabled"}</p></td>
                <td className="text-xs whitespace-nowrap">{state(t.idle_min)}</td>
                <td className="text-xs">{t.last_login_at ? fmtDate(t.last_login_at) : "—"}</td>
                <td className="text-xs">{t.last_logout ? fmtDate(t.last_logout) : "—"}</td>
                <td className="text-xs">{t.devices}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Panel>
      <SettingsForm sections={["backend"]} perm="employees">
        <Panel title="New Device Approval">
          <SBool name="backend.deviceApproval" label="নতুন ডিভাইস থেকে লগইনে Owner এর অনুমতি লাগবে (Staff ও Manager)" value={settings.backend.deviceApproval} />
          <p className="text-xs text-slate-500 mt-2">চালু থাকলে কেউ নতুন ব্রাউজার/মোবাইল থেকে লগইন করতে চাইলে নিচের তালিকায় আসবে, Owner অ্যাপ্রুভ করলে তবেই ঢুকতে পারবে। ব্লক করলে সাথে সাথে লগআউট হয়ে যাবে।</p>
        </Panel>
      </SettingsForm>
      <Panel title="Devices">
        {devices.length === 0 ? <p className="text-sm text-slate-500">এখনো কোনো ডিভাইস নেই।</p> : (
          <div className="overflow-x-auto">
            <table className="admin">
              <thead><tr><th>কে</th><th>ডিভাইস</th><th>IP</th><th>প্রথম / শেষ</th><th>অবস্থা</th>{owner && <th></th>}</tr></thead>
              <tbody>{devices.map((d) => (
                <tr key={d.id} className={d.approved ? "" : "bg-amber-50"}>
                  <td className="text-xs font-semibold">{d.name}<p className="font-normal capitalize text-slate-500">{d.role}</p></td>
                  <td className="text-xs">{device(d.user_agent)}</td>
                  <td className="text-xs">{d.ip ?? "—"}</td>
                  <td className="text-xs">{fmtDate(d.created_at)}<br />{fmtDate(d.last_seen_at)}</td>
                  <td className="text-xs font-semibold">{d.approved ? "✅ অ্যাপ্রুভড" : "⏳ অপেক্ষায় / ব্লকড"}</td>
                  {owner && (
                    <td className="text-xs">
                      <div className="flex gap-1">
                        {!d.approved && <form action={deviceAction.bind(null, d.id, "approve")}><Submit className="btn btn-brand py-1 px-2 text-xs">অ্যাপ্রুভ</Submit></form>}
                        {d.approved && d.role !== "owner" && <form action={deviceAction.bind(null, d.id, "block")}><Submit className="btn btn-ghost py-1 px-2 text-xs">ব্লক</Submit></form>}
                        <form action={deviceAction.bind(null, d.id, "remove")}><Submit className="btn btn-ghost py-1 px-2 text-xs text-rose-600" confirm="ডিভাইসটি মুছবেন?">মুছুন</Submit></form>
                      </div>
                    </td>
                  )}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title={`Activity${who ? ` · ${team.find((t) => t.id === who)?.name ?? ""}` : " · Everyone"}`}>
        {who > 0 && <a href="?" className="text-xs text-brand">সবাই দেখুন</a>}
        <div className="overflow-x-auto">
          <table className="admin">
            <thead><tr><th>সময়</th><th>কে</th><th>কাজ</th><th>IP</th><th>ডিভাইস</th></tr></thead>
            <tbody>{logs.map((l) => (
              <tr key={l.id} className={l.action === "failed" ? "bg-rose-50" : ""}>
                <td className="text-xs whitespace-nowrap">{fmtDate(l.created_at)}</td>
                <td className="text-xs">{l.name ?? (l.phone ? mask(l.phone) : "—")}</td>
                <td className="text-xs font-semibold">{l.action === "login" ? "Login" : l.action === "logout" ? "Logout" : "Failed login"}</td>
                <td className="text-xs">{l.ip ?? "—"}</td>
                <td className="text-xs">{device(l.user_agent)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
