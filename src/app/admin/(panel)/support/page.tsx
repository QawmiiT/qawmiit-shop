import Link from "next/link";
import { LifeBuoy, BookOpen } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { PageHead, Panel } from "@/components/admin/ui";
import { NAV_LINKS } from "@/components/admin/nav";

export const metadata = { title: "Support" };

const GUIDES: [string, string][] = [
  ["প্রথম প্রোডাক্ট যোগ করা", "Manage Products › Products › নতুন প্রোডাক্ট। ছবি, দাম, স্টক ও ভ্যারিয়েন্ট দিন।"],
  ["অর্ডার কনফার্ম ও কুরিয়ারে পাঠানো", "Orders এ অর্ডার সিলেক্ট করে স্ট্যাটাস দিন, তারপর বাল্ক অ্যাকশন থেকে Steadfast/Pathao/RedX এ পাঠান।"],
  ["ফেক অর্ডার আটকানো", "Courier & Delivery তে কুরিয়ার লগইন দিন (কুরিয়ার রিপোর্ট), Fraud Guard এ দিনে সর্বোচ্চ অর্ডার সেট করুন, সন্দেহজনক নম্বর Block List এ দিন।"],
  ["ফেসবুক অ্যাড ট্র্যাকিং", "Marketing › Conversion API তে Pixel ID ও Access Token দিন। Purchase ইভেন্ট সার্ভার থেকে যায়।"],
  ["পেমেন্ট চালু", "Settings › Payment Methods এ bKash/SSLCommerz এর তথ্য দিন বা সেন্ড মানি নম্বর দিন।"],
  ["স্টাফ যোগ করা", "Staffs › Employee List এ নাম, ফোন, পাসওয়ার্ড ও পারমিশন দিন।"],
];

export default async function Page() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <PageHead title="Support" icon={LifeBuoy} />
      <Panel title="দ্রুত গাইড">
        <div className="grid sm:grid-cols-2 gap-3">
          {GUIDES.map(([t, d]) => (
            <div key={t} className="rounded-lg border p-3"><p className="font-semibold text-sm flex items-center gap-2"><BookOpen size={16} className="text-brand" /> {t}</p><p className="text-xs text-slate-600 mt-1">{d}</p></div>
          ))}
        </div>
      </Panel>
      <Panel title="সব ফিচার">
        <ul className="grid sm:grid-cols-2 gap-2 text-sm">
          {NAV_LINKS.map((l) => (
            <li key={l.href + l.label}><Link href={l.href} className="flex gap-2 rounded p-2 hover:bg-slate-50"><l.icon size={18} className="text-brand shrink-0" /><span><b>{l.label}</b> <span className="text-xs text-slate-500">({l.group})</span><br /><span className="text-xs text-slate-600">{l.desc}</span></span></Link></li>
          ))}
        </ul>
      </Panel>
      <p className="text-xs text-slate-500">Theme by Qawmi iT</p>
    </div>
  );
}
