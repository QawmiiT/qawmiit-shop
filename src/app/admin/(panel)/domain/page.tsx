import { Link2, CheckCircle2, XCircle } from "lucide-react";
import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { PageHead, Panel } from "@/components/admin/ui";

export const metadata = { title: "Domain Setup" };

export default async function Page() {
  await requireAdmin("settings");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const https = (h.get("x-forwarded-proto") || "").includes("https") || process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https");
  const site = process.env.NEXT_PUBLIC_SITE_URL || `https://${host}`;
  const Row = ({ ok, label }: { ok: boolean; label: string }) => (
    <p className="flex items-center gap-2 text-sm">{ok ? <CheckCircle2 size={18} className="text-emerald-600" /> : <XCircle size={18} className="text-rose-600" />} {label}</p>
  );
  return (
    <div className="space-y-4">
      <PageHead title="Domain Setup" icon={Link2} />
      <Panel title="বর্তমান ডোমেইন">
        <p className="text-lg font-bold">{host}</p>
        <div className="mt-2 space-y-1">
          <Row ok={!!host && !host.includes("localhost")} label="ডোমেইন কানেক্টেড" />
          <Row ok={!!https} label="SSL (https) চালু" />
          <Row ok={!!process.env.NEXT_PUBLIC_SITE_URL} label={`সাইট URL সেট: ${site}`} />
        </div>
      </Panel>
      <Panel title="নিজের ডোমেইন কানেক্ট করবেন যেভাবে (cPanel)">
        <ol className="list-decimal pl-5 text-sm space-y-1.5">
          <li>ডোমেইন যেখান থেকে কিনেছেন (Namecheap ইত্যাদি) সেখানে Nameserver আপনার হোস্টিংয়ের দেওয়া NS এ দিন, অথবা A রেকর্ড সার্ভারের IP তে দিন।</li>
          <li>cPanel › Domains এ ডোমেইন যোগ করুন, তারপর Setup Node.js App এ Application URL হিসেবে ডোমেইনটি বাছাই করুন।</li>
          <li>cPanel › SSL/TLS Status থেকে AutoSSL চালু করুন (ফ্রি https)।</li>
          <li>নতুন ডোমেইনে বিল্ড করার সময় <code>NEXT_PUBLIC_SITE_URL</code> নতুন ডোমেইন দিন (SEO, ফিড ও sitemap এর জন্য)।</li>
          <li>Facebook ডোমেইন ভেরিফিকেশন ও Google Search Console কোড Marketing মেনু থেকে দিন।</li>
        </ol>
        <p className="text-xs text-slate-500 mt-3">DNS আপডেট হতে সাধারণত ৫ মিনিট থেকে কয়েক ঘণ্টা লাগে।</p>
      </Panel>
    </div>
  );
}
