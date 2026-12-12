import { UserCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { ProfileForm } from "./form";

export const metadata = { title: "প্রোফাইল" };

export default async function Page() {
  const admin = await requireAdmin();
  const me = await one<{ email: string | null }>("SELECT email FROM admins WHERE id=$1", [admin.id]);
  return (
    <div className="max-w-xl">
      <PageHead title="প্রোফাইল ও পাসওয়ার্ড" icon={UserCircle} />
      <Panel><ProfileForm name={admin.name} email={me?.email ?? ""} phone={admin.phone} /></Panel>
    </div>
  );
}
