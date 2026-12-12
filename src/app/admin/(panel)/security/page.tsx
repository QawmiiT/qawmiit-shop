import { Lock } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel, Stat } from "@/components/admin/ui";

export const metadata = { title: "Login Security" };

const mask = (p: string) => (p.length > 6 ? `${p.slice(0, 3)}•••••${p.slice(-3)}` : p);
const device = (ua: string | null) => {
  if (!ua) return "—";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Other";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} · ${os}`;
};

export default async function Page({ searchParams }: PageProps<"/admin/security">) {
  await requireAdmin("employees");
  const who = Number((await searchParams).who) || 0;
  const [team, logs, failed] = await Promise.all([
    q<{ id: number; name: string; phone: string; role: string; active: boolean; last_login_at: string | null; last_logout: string | null; devices: number }>(
      `SELECT a.id, a.name, a.phone, a.role, a.active, a.last_login_at,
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
  ]);
  return (
    <div className="space-y-4">
      <PageHead title="Login Security" icon={Lock} />
      <p className="text-sm text-slate-500 -mt-3">কে কখন কোথা থেকে প্যানেলে লগইন করেছে। ৫ বার ভুল পাসওয়ার্ড দিলে ১০ মিনিট লগইন বন্ধ থাকে।</p>
      <div className="grid sm:grid-cols-3 gap-3">
        <Stat label="TEAM" value={team.filter((t) => t.active).length} sub="people with panel access" />
        <Stat label="LOGINS TODAY" value={logs.filter((l) => l.action === "login" && Date.now() - new Date(l.created_at).getTime() < 86400000).length} />
        <Stat label="FAILED (24h)" value={failed?.n ?? 0} sub="ভুল পাসওয়ার্ডে চেষ্টা" />
      </div>
      <Panel title="Team">
        <div className="overflow-x-auto">
          <table className="admin">
            <thead><tr><th>Person</th><th>Last Login</th><th>Last Logout</th><th>Devices</th></tr></thead>
            <tbody>{team.map((t) => (
              <tr key={t.id}>
                <td><a href={`?who=${t.id}`} className="font-semibold text-brand">{t.name}</a><p className="text-xs text-slate-500 capitalize">{t.role} · {mask(t.phone)}{t.active ? "" : " · disabled"}</p></td>
                <td className="text-xs">{t.last_login_at ? fmtDate(t.last_login_at) : "—"}</td>
                <td className="text-xs">{t.last_logout ? fmtDate(t.last_logout) : "—"}</td>
                <td className="text-xs">{t.devices}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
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
