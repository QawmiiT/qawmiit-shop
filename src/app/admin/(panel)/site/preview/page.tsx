import { MonitorSmartphone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { PageHead } from "@/components/admin/ui";
import { DevicePreview } from "@/components/admin/device-preview";

export const metadata = { title: "Preview" };

export default async function Page() {
  await requireAdmin("website");
  const [p, c] = await Promise.all([
    one<{ slug: string }>("SELECT slug FROM products WHERE active ORDER BY sold DESC, id DESC LIMIT 1"),
    one<{ slug: string }>("SELECT slug FROM categories WHERE active AND parent_id IS NULL ORDER BY sort LIMIT 1"),
  ]);
  const pages: [string, string][] = [["হোম", "/"], ["সব পণ্য", "/products"], ...(c ? [["ক্যাটাগরি", `/category/${c.slug}`] as [string, string]] : []), ...(p ? [["প্রোডাক্ট পেজ", `/product/${p.slug}`] as [string, string]] : []), ["চেকআউট", "/checkout"], ["অর্ডার ট্র্যাক", "/track"], ["যোগাযোগ", "/contact"]];
  return (
    <div>
      <PageHead title="Preview: মোবাইল, ট্যাবলেট, ডেস্কটপ" icon={MonitorSmartphone} />
      <DevicePreview pages={pages} />
    </div>
  );
}
