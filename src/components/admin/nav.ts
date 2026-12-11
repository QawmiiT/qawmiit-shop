import {
  LayoutDashboard, ShoppingBag, ShoppingCart, Store, Package, FolderTree, BadgeCheck, Boxes, Star, Users, ShieldAlert,
  TicketPercent, Zap, LayoutTemplate, Image as ImageIcon, FileText, Palette, Truck, PackageCheck, Wallet, Megaphone,
  MessageSquare, Landmark, BarChart3, Target, UserCog, Settings, PlusCircle, Printer, Factory, ClipboardList, Newspaper, UserCircle,
} from "lucide-react";

export type NavItem = { key: string; label: string; href: string; icon: typeof LayoutDashboard; desc: string };
export type NavGroup = { title: string; items: NavItem[] };

/** Admin sidebar. `key` doubles as the staff permission name. */
export const NAV: NavGroup[] = [
  {
    title: "ওভারভিউ",
    items: [{ key: "dashboard", label: "ড্যাশবোর্ড", href: "/admin", icon: LayoutDashboard, desc: "আজকের সেল, অর্ডার, প্রফিট, টার্গেট ও স্টক অ্যালার্ট" }],
  },
  {
    title: "অর্ডার",
    items: [
      { key: "orders", label: "সব অর্ডার", href: "/admin/orders", icon: ShoppingBag, desc: "স্ট্যাটাস, ফ্রড চেক, ডুপ্লিকেট, কুরিয়ার বুকিং, বাল্ক ইনভয়েস প্রিন্ট" },
      { key: "orders", label: "নতুন অর্ডার (ম্যানুয়াল)", href: "/admin/orders/new", icon: PlusCircle, desc: "ফোন/ফেসবুকের অর্ডার নিজে এন্ট্রি" },
      { key: "incomplete", label: "ইনকমপ্লিট অর্ডার", href: "/admin/incomplete", icon: ShoppingCart, desc: "চেকআউটে থেমে যাওয়া কাস্টমার, কল করে কনভার্ট" },
      { key: "pos", label: "POS", href: "/admin/pos", icon: Store, desc: "দোকানে সরাসরি বিক্রি, স্টক অটো আপডেট" },
      { key: "orders", label: "ইনভয়েস প্রিন্ট", href: "/admin/invoices", icon: Printer, desc: "এক ক্লিকে একাধিক ইনভয়েস/লেবেল প্রিন্ট" },
    ],
  },
  {
    title: "ক্যাটালগ",
    items: [
      { key: "products", label: "প্রোডাক্ট", href: "/admin/products", icon: Package, desc: "ছবি, দাম, ভ্যারিয়েন্ট, SEO, ভিডিও" },
      { key: "products", label: "ক্যাটাগরি", href: "/admin/categories", icon: FolderTree, desc: "ক্যাটাগরি ও সাব-ক্যাটাগরি" },
      { key: "products", label: "ব্র্যান্ড", href: "/admin/brands", icon: BadgeCheck, desc: "ব্র্যান্ড ম্যানেজমেন্ট" },
      { key: "products", label: "স্টক / ইনভেন্টরি", href: "/admin/inventory", icon: Boxes, desc: "লো-স্টক অ্যালার্ট, দ্রুত স্টক আপডেট" },
      { key: "products", label: "রিভিউ", href: "/admin/reviews", icon: Star, desc: "কাস্টমার রিভিউ অ্যাপ্রুভ/ডিলিট" },
      { key: "products", label: "সাপ্লায়ার", href: "/admin/suppliers", icon: Factory, desc: "সাপ্লায়ার লিস্ট, মোট ক্রয় ও বাকি" },
      { key: "products", label: "পারচেজ (স্টক ইন)", href: "/admin/purchases", icon: ClipboardList, desc: "মাল কেনা, স্টক অটো বাড়ে, ক্রয় মূল্য আপডেট" },
    ],
  },
  {
    title: "কাস্টমার",
    items: [
      { key: "customers", label: "কাস্টমার", href: "/admin/customers", icon: Users, desc: "অর্ডার হিস্টোরি, মোট খরচ, ব্লক" },
      { key: "fraud", label: "ফ্রড চেকার ও ব্লকার", href: "/admin/fraud", icon: ShieldAlert, desc: "ফোন চেক, সাকসেস রেট, ফোন/IP ব্লক" },
    ],
  },
  {
    title: "মার্কেটিং",
    items: [
      { key: "marketing", label: "কুপন", href: "/admin/coupons", icon: TicketPercent, desc: "পার্সেন্ট/ফিক্সড, মিনিমাম অর্ডার, লিমিট, ফ্রি শিপিং" },
      { key: "marketing", label: "অফার (ফ্ল্যাশ/কম্বো/পপআপ)", href: "/admin/offers", icon: Zap, desc: "ফ্ল্যাশ সেল কাউন্টডাউন, কম্বো, পপআপ অফার" },
      { key: "marketing", label: "ল্যান্ডিং পেজ", href: "/admin/landing", icon: LayoutTemplate, desc: "ব্লক বিল্ডার দিয়ে আনলিমিটেড ল্যান্ডিং পেজ" },
      { key: "marketing", label: "পিক্সেল ও ট্র্যাকিং", href: "/admin/marketing", icon: Megaphone, desc: "FB Pixel + Conversion API, GTM, GA4, TikTok, ক্যাটালগ ফিড" },
      { key: "marketing", label: "SMS", href: "/admin/sms", icon: MessageSquare, desc: "অর্ডার SMS অটো, বাল্ক SMS ক্যাম্পেইন" },
    ],
  },
  {
    title: "ওয়েবসাইট",
    items: [
      { key: "website", label: "ব্যানার / স্লাইডার", href: "/admin/banners", icon: ImageIcon, desc: "হোমপেজ স্লাইডার ও প্রোমো ব্যানার" },
      { key: "website", label: "পেজ", href: "/admin/pages", icon: FileText, desc: "About, Privacy, Return Policy ইত্যাদি" },
      { key: "website", label: "ব্লগ", href: "/admin/blog", icon: Newspaper, desc: "SEO ব্লগ পোস্ট ও ক্যাটাগরি" },
      { key: "website", label: "থিম ও স্টোর", href: "/admin/theme", icon: Palette, desc: "লোগো, কালার, নোটিশ বার, SEO" },
    ],
  },
  {
    title: "ডেলিভারি ও পেমেন্ট",
    items: [
      { key: "settings", label: "ডেলিভারি চার্জ", href: "/admin/shipping", icon: Truck, desc: "ঢাকার ভিতরে/বাইরে জোন ও চার্জ" },
      { key: "settings", label: "কুরিয়ার", href: "/admin/couriers", icon: PackageCheck, desc: "Steadfast, Pathao, RedX API" },
      { key: "settings", label: "পেমেন্ট গেটওয়ে", href: "/admin/payments", icon: Wallet, desc: "bKash, SSLCommerz, সেন্ড মানি, COD" },
    ],
  },
  {
    title: "হিসাব ও রিপোর্ট",
    items: [
      { key: "accounts", label: "একাউন্টস", href: "/admin/accounts", icon: Landmark, desc: "আয়-ব্যয়, লাভ-ক্ষতি" },
      { key: "reports", label: "রিপোর্ট", href: "/admin/reports", icon: BarChart3, desc: "সেল, প্রোডাক্ট, সোর্স, এমপ্লয়ী পারফরম্যান্স" },
      { key: "reports", label: "টার্গেট", href: "/admin/targets", icon: Target, desc: "মাসিক সেল ও অর্ডার টার্গেট" },
    ],
  },
  {
    title: "সিস্টেম",
    items: [
      { key: "employees", label: "এমপ্লয়ী", href: "/admin/employees", icon: UserCog, desc: "স্টাফ, রোল ও পারমিশন" },
      { key: "settings", label: "সেটিংস", href: "/admin/settings", icon: Settings, desc: "চেকআউট, ফ্রড গার্ড, কন্ডিশনাল ডিসকাউন্ট" },
      { key: "dashboard", label: "প্রোফাইল", href: "/admin/profile", icon: UserCircle, desc: "নিজের নাম ও পাসওয়ার্ড পরিবর্তন" },
    ],
  },
];

export const PERMISSIONS = [
  ["dashboard", "ড্যাশবোর্ড"], ["orders", "অর্ডার"], ["incomplete", "ইনকমপ্লিট অর্ডার"], ["pos", "POS"], ["products", "প্রোডাক্ট"],
  ["customers", "কাস্টমার"], ["fraud", "ফ্রড"], ["marketing", "মার্কেটিং"], ["website", "ওয়েবসাইট"], ["accounts", "একাউন্টস"],
  ["reports", "রিপোর্ট"], ["employees", "এমপ্লয়ী"], ["settings", "সেটিংস"],
] as const;
