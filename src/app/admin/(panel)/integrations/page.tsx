import { KeyRound } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { loadSettings } from "@/lib/settings";
import { fmtDate } from "@/lib/format";
import { PageHead, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { SText } from "@/components/admin/settings-fields";
import { Submit } from "@/components/admin/submit";
import { ApiKeyForm } from "@/components/admin/api-key-form";
import { revokeApiKey } from "../../actions/more";

export const metadata = { title: "Integrations API" };

export default async function Page() {
  await requireAdmin("settings");
  const [keys, s] = await Promise.all([
    q<{ id: number; name: string; prefix: string; scopes: string; last_used_at: string | null; created_at: string }>("SELECT id, name, prefix, scopes, last_used_at, created_at FROM api_keys ORDER BY id DESC"),
    loadSettings(),
  ]);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  return (
    <div className="space-y-4">
      <PageHead title="Integrations API" icon={KeyRound} />
      <p className="text-sm text-slate-500 -mt-3">API key ও webhook দিয়ে WordPress, WooCommerce, নিজের অ্যাপ বা অন্য সিস্টেম কানেক্ট করুন।</p>
      <Panel title="API Keys">
        <ApiKeyForm />
        <table className="admin mt-4">
          <thead><tr><th>নাম</th><th>কী</th><th>অনুমতি</th><th>শেষ ব্যবহার</th><th /></tr></thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k.id}>
                <td>{k.name}</td><td><code>{k.prefix}…</code></td><td className="text-xs">{k.scopes}</td><td className="text-xs">{k.last_used_at ? fmtDate(k.last_used_at) : "—"}</td>
                <td><form action={revokeApiKey}><input type="hidden" name="id" value={k.id} /><Submit className="text-xs text-rose-600" confirm="কী বাতিল করবেন?">Revoke</Submit></form></td>
              </tr>
            ))}
            {!keys.length && <tr><td colSpan={5} className="text-center text-slate-500 text-sm">No API Keys Yet</td></tr>}
          </tbody>
        </table>
      </Panel>
      <SettingsForm sections={["integrations"]}>
        <Panel title="Webhooks">
          <div className="grid sm:grid-cols-2 gap-3">
            <SText name="integrations.webhookUrl" label="Webhook URL" value={s.integrations.webhookUrl} placeholder="https://example.com/webhook" />
            <SText name="integrations.webhookSecret" label="Signing secret" value={s.integrations.webhookSecret} type="password" hint="প্রতিটি রিকোয়েস্টে x-signature = HMAC-SHA256(body, secret)" />
            <SText name="integrations.webhookEvents" label="Events" value={s.integrations.webhookEvents} hint="order.created, order.status" />
          </div>
        </Panel>
      </SettingsForm>
      <Panel title="API Playground / ডকুমেন্টেশন">
        <div className="text-sm space-y-2">
          <p>হেডার: <code className="bg-slate-100 px-1 rounded">Authorization: Bearer qit_…</code></p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li><code>GET {site}/api/v1/orders?status=pending&amp;since=2026-01-01&amp;limit=50</code> (orders:read)</li>
            <li><code>GET {site}/api/v1/orders/ORDER_NO</code> (orders:read)</li>
            <li><code>POST {site}/api/v1/orders</code> body: {`{"name","phone","address","items":[{"productId":1,"qty":1}]}`} (orders:write)</li>
            <li><code>PATCH {site}/api/v1/orders/ORDER_NO</code> body: {`{"status":"confirmed"}`} (orders:write)</li>
            <li><code>GET {site}/api/v1/products?page=1&amp;limit=100</code> (products:read)</li>
          </ul>
          <pre className="bg-slate-900 text-slate-100 rounded p-3 text-xs overflow-x-auto">{`curl -H "Authorization: Bearer qit_xxx" ${site}/api/v1/orders?limit=5`}</pre>
        </div>
      </Panel>
    </div>
  );
}
