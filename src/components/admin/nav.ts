import {
  LayoutDashboard, ShoppingBag, ShoppingCart, Store, Package, FolderTree, BadgeCheck, Boxes, Star, Users, ShieldAlert,
  TicketPercent, Zap, LayoutTemplate, Image as ImageIcon, FileText, Palette, Truck, Wallet, Megaphone,
  MessageSquare, Landmark, BarChart3, Target, UserCog, Settings, PlusCircle, Printer, Factory, ClipboardList, Newspaper, UserCircle,
  Gift, Globe, Music2, Tags, LineChart, Search, Percent, MessagesSquare, Puzzle, PhoneCall, Ban, FolderOpen, PanelsTopLeft,
  ClipboardCheck, Link2, SlidersHorizontal, ShieldCheck, KeyRound, LifeBuoy, Lock, Calculator, ThumbsUp,
  BookOpen, NotebookPen, Receipt, FileBarChart, Headset, HelpCircle, Images, Table2, FileStack, Activity, Inbox, LayoutPanelTop, House, PartyPopper, ReceiptText,
} from "lucide-react";

export type Icon = typeof LayoutDashboard;
export type NavItem = { key: string; label: string; href: string; icon: Icon; desc: string; badge?: string };
/** A sidebar entry: a single link, or a collapsible group of links (optionally with sub-headings). */
export type NavGroup = { section?: string; title: string; icon: Icon; href?: string; key?: string; desc?: string; badge?: string; items: (NavItem | { heading: string; icon: Icon })[] };

/**
 * Admin sidebar, in the same order and wording as the original store panel the owner is used to.
 * `key` doubles as the staff permission name. Extra features of this build sit inside the matching group.
 */
export const NAV: NavGroup[] = [
  { title: "Home", icon: LayoutDashboard, href: "/admin", key: "dashboard", desc: "আজকের সেল, অর্ডার, প্রফিট, টার্গেট ও স্টক অ্যালার্ট", items: [] },
  {
    title: "Orders",
    icon: ShoppingBag,
    items: [
      { key: "orders", label: "All Orders", href: "/admin/orders", icon: ShoppingBag, desc: "স্ট্যাটাস, ফ্রড চেক, ডুপ্লিকেট, কুরিয়ার বুকিং, বাল্ক ইনভয়েস প্রিন্ট" },
      { key: "orders", label: "Create Order", href: "/admin/orders/new", icon: PlusCircle, desc: "ফোন/ফেসবুকের অর্ডার নিজে এন্ট্রি" },
      { key: "incomplete", label: "Incomplete Orders", href: "/admin/incomplete", icon: ShoppingCart, desc: "চেকআউটে থেমে যাওয়া কাস্টমার, কল করে কনভার্ট" },
      { key: "pos", label: "POS", href: "/admin/pos", icon: Store, desc: "দোকানে সরাসরি বিক্রি, স্টক অটো আপডেট" },
      { key: "orders", label: "Bulk Invoice", href: "/admin/invoices", icon: Printer, desc: "এক ক্লিকে একাধিক ইনভয়েস/লেবেল প্রিন্ট" },
      { key: "settings", label: "Print Templates", href: "/admin/print-templates", icon: ReceiptText, badge: "NEW", desc: "ইনভয়েস, স্টিকার ও পারচেজ ভাউচারের ডিজাইন বাছাই ও কাস্টমাইজ" },
      { key: "orders", label: "CRM", href: "/admin/crm", icon: Headset, badge: "NEW", desc: "কল কিউ: লিড ভাগ, ফলো-আপ রিমাইন্ডার, কল রেজাল্ট" },
    ],
  },
  {
    title: "Manage Products",
    icon: Package,
    items: [
      { key: "products", label: "Products", href: "/admin/products", icon: Package, desc: "ছবি, দাম, ভ্যারিয়েন্ট, SEO, ভিডিও" },
      { key: "products", label: "Bulk Edit (দাম/স্টক)", href: "/admin/bulk-edit", icon: Table2, badge: "NEW", desc: "এক পেজে সব প্রোডাক্টের দাম, অফার দাম ও স্টক এডিট" },
      { key: "products", label: "Bundles", href: "/admin/bundles", icon: Gift, desc: "কাস্টমার নির্দিষ্ট পণ্য থেকে বক্স ভরে এক দামে কিনবে" },
      { key: "products", label: "Categories", href: "/admin/categories", icon: FolderTree, desc: "ক্যাটাগরি ও সাব-ক্যাটাগরি" },
      { key: "products", label: "Brands", href: "/admin/brands", icon: BadgeCheck, desc: "ব্র্যান্ড ম্যানেজমেন্ট" },
      { key: "products", label: "Suppliers", href: "/admin/suppliers", icon: Factory, desc: "সাপ্লায়ার লিস্ট, মোট ক্রয় ও বাকি" },
      { key: "products", label: "Purchases", href: "/admin/purchases", icon: ClipboardList, desc: "মাল কেনা, স্টক অটো বাড়ে, ক্রয় মূল্য আপডেট" },
      { key: "products", label: "Inventory", href: "/admin/inventory", icon: Boxes, desc: "লো-স্টক অ্যালার্ট, দ্রুত স্টক আপডেট" },
      { key: "products", label: "Reviews", href: "/admin/reviews", icon: Star, desc: "কাস্টমার রিভিউ অ্যাপ্রুভ/ডিলিট" },
      { key: "products", label: "Questions", href: "/admin/questions", icon: HelpCircle, badge: "NEW", desc: "প্রোডাক্ট পেজে কাস্টমারের প্রশ্নের উত্তর দিন" },
      { key: "products", label: "Bulk Descriptions", href: "/admin/bulk-descriptions", icon: FileStack, badge: "NEW", desc: "একটা বিবরণ অনেক প্রোডাক্টে একসাথে বসান" },
    ],
  },
  {
    title: "Marketing",
    icon: Megaphone,
    items: [
      { heading: "Facebook", icon: ThumbsUp },
      { key: "marketing", label: "Conversion API", href: "/admin/marketing", icon: Megaphone, desc: "FB Pixel + সার্ভার সাইড Conversion API, ক্যাটালগ ফিড" },
      { key: "marketing", label: "Domain Verification", href: "/admin/marketing/domain-verification", icon: Globe, desc: "Facebook ডোমেইন ভেরিফিকেশন meta tag" },
      { key: "marketing", label: "Tiktok", href: "/admin/marketing/tiktok", icon: Music2, desc: "TikTok Pixel" },
      { heading: "Google", icon: Search },
      { key: "marketing", label: "Tag Manager", href: "/admin/marketing/google", icon: Tags, desc: "Google Tag Manager ও Search Console" },
      { key: "marketing", label: "Analytics (GA4)", href: "/admin/marketing/analytics", icon: LineChart, desc: "Google Analytics 4" },
      { heading: "SEO", icon: Search },
      { key: "marketing", label: "Technical", href: "/admin/marketing/seo", icon: Search, desc: "হোমপেজ টাইটেল, মেটা ডেসক্রিপশন, কিওয়ার্ড" },
      { heading: "Offers", icon: Zap },
      { key: "marketing", label: "Smart Offers", href: "/admin/smart-offers", icon: Gift, badge: "NEW", desc: "Quantity, Buy X Get Y, ফ্রি গিফট, প্রথম অর্ডার, ফ্রি ডেলিভারি, অনলাইন পেমেন্টে ছাড়" },
      { key: "marketing", label: "Flash Sale", href: "/admin/offers", icon: Zap, desc: "ফ্ল্যাশ সেল কাউন্টডাউন, কম্বো, পপআপ অফার" },
      { key: "marketing", label: "Coupons", href: "/admin/coupons", icon: TicketPercent, desc: "পার্সেন্ট/ফিক্সড, মিনিমাম অর্ডার, লিমিট, ফ্রি শিপিং" },
      { key: "marketing", label: "Discounts", href: "/admin/discounts", icon: Percent, desc: "কার্টের দাম অনুযায়ী অটো ছাড় (কন্ডিশনাল ডিসকাউন্ট)" },
      { heading: "More", icon: Puzzle },
      { key: "marketing", label: "Live Chat (tawk.to)", href: "/admin/livechat", icon: MessagesSquare, desc: "tawk.to / Crisp / যেকোনো লাইভ চ্যাট উইজেট" },
      { key: "marketing", label: "3rd Party Integration", href: "/admin/third-party", icon: Puzzle, desc: "যেকোনো থার্ড পার্টি স্ক্রিপ্ট স্টোরফ্রন্টে যোগ" },
      { key: "marketing", label: "SMS", href: "/admin/sms", icon: MessageSquare, desc: "অর্ডার SMS অটো, বাল্ক SMS ক্যাম্পেইন" },
    ],
  },
  { title: "Auto Call", icon: PhoneCall, href: "/admin/auto-call", key: "orders", badge: "NEW", desc: "অর্ডারের পর অটো IVR কল, ১ চাপলে কনফার্ম", items: [] },
  { title: "Insights", icon: Activity, href: "/admin/insights", key: "reports", badge: "NEW", desc: "লাইভ ভিজিটর, কোন সোর্স থেকে সেল, প্রোডাক্ট ভিউ বনাম অর্ডার", items: [] },
  {
    title: "Accounting (হিসাব)",
    icon: Calculator,
    badge: "NEW",
    items: [
      { key: "accounts", label: "Dashboard (সারাংশ)", href: "/admin/accounts", icon: Landmark, desc: "আয়-ব্যয়, লাভ-ক্ষতি, সেটআপ" },
      { key: "accounts", label: "Account List", href: "/admin/accounts/chart", icon: BookOpen, desc: "Chart of Accounts" },
      { key: "accounts", label: "Journal", href: "/admin/accounts/journal", icon: NotebookPen, desc: "ডেবিট-ক্রেডিট হিসাব এন্ট্রি" },
      { key: "accounts", label: "Expenses", href: "/admin/accounts/expenses", icon: Receipt, desc: "খরচ ও ইনপুট VAT" },
      { key: "accounts", label: "Bank / Cash", href: "/admin/accounts/bank", icon: Wallet, desc: "ক্যাশ, বিকাশ, নগদ, ব্যাংক ব্যালেন্স ও লেজার" },
      { key: "accounts", label: "VAT & Mushak", href: "/admin/accounts/vat", icon: Percent, desc: "VAT সেটিংস, মূসক-৬.৩ চালান, মূসক-৯.১ রিটার্ন" },
      { key: "accounts", label: "Reports (P&L)", href: "/admin/accounts/reports", icon: FileBarChart, desc: "লাভ-ক্ষতি, ট্রায়াল ব্যালেন্স" },
      { key: "reports", label: "Sales Report", href: "/admin/reports", icon: BarChart3, desc: "সেল, প্রোডাক্ট, সোর্স রিপোর্ট" },
      { key: "reports", label: "Targets", href: "/admin/targets", icon: Target, desc: "মাসিক সেল ও অর্ডার টার্গেট" },
    ],
  },
  {
    title: "Customers",
    icon: Users,
    items: [
      { key: "customers", label: "All Customers", href: "/admin/customers", icon: Users, desc: "অর্ডার হিস্টোরি, মোট খরচ, ব্লক" },
      { key: "fraud", label: "Block List", href: "/admin/blocklist", icon: Ban, desc: "ফোন/IP ব্লক লিস্ট" },
      { key: "fraud", label: "Fraud Checker", href: "/admin/fraud", icon: ShieldAlert, desc: "ফোন চেক, কুরিয়ার সাকসেস রেট" },
      { key: "customers", label: "Form messages", href: "/admin/form-messages", icon: Inbox, badge: "NEW", desc: "কন্টাক্ট, নিউজলেটার ও কল-ব্যাক ফর্মের মেসেজ" },
    ],
  },
  {
    title: "Blogs",
    icon: Newspaper,
    items: [
      { key: "website", label: "Blog List", href: "/admin/blog", icon: Newspaper, desc: "SEO ব্লগ পোস্ট" },
      { key: "website", label: "Categories", href: "/admin/blog-categories", icon: FolderOpen, desc: "ব্লগ ক্যাটাগরি" },
    ],
  },
  {
    section: "Management",
    title: "Builder",
    icon: PanelsTopLeft,
    items: [
      { key: "website", label: "Site & Themes", href: "/admin/site", icon: LayoutPanelTop, badge: "NEW", desc: "রেডি থিম, Theme Style, হোম পেজ বিল্ডার, পপআপ, প্রিভিউ" },
      { key: "website", label: "Home page builder", href: "/admin/site/home", icon: House, badge: "NEW", desc: "হোম পেজের সেকশন যোগ, বাদ, ক্রম বদল" },
      { key: "website", label: "Popup builder", href: "/admin/site/popups", icon: PartyPopper, badge: "NEW", desc: "একাধিক অফার পপআপ, কখন ও কোন পেজে দেখাবে" },
      { key: "website", label: "Storefront Settings", href: "/admin/theme", icon: Palette, desc: "লোগো, কালার, নোটিশ বার, হোমপেজ" },
      { key: "website", label: "Banners / Slider", href: "/admin/banners", icon: ImageIcon, desc: "হোমপেজ স্লাইডার ও প্রোমো ব্যানার" },
      { key: "marketing", label: "Landing Page Builder", href: "/admin/landing", icon: LayoutTemplate, desc: "ব্লক বিল্ডার দিয়ে আনলিমিটেড ল্যান্ডিং পেজ" },
      { key: "website", label: "Media Library", href: "/admin/media", icon: Images, badge: "NEW", desc: "আপলোড করা সব ছবি এক জায়গায়, আপলোড, লিংক কপি, ডিলিট" },
      { key: "website", label: "General Pages", href: "/admin/pages", icon: FileText, desc: "About, Privacy, Return Policy ইত্যাদি" },
    ],
  },
  {
    title: "Staffs",
    icon: UserCog,
    items: [
      { key: "employees", label: "Employee List", href: "/admin/employees", icon: UserCog, desc: "স্টাফ, রোল ও পারমিশন" },
      { key: "employees", label: "Reports", href: "/admin/staff-reports", icon: ClipboardCheck, desc: "কোন স্টাফ কত অর্ডার কোন স্ট্যাটাসে নিয়েছে" },
    ],
  },
  { title: "Domain Setup", icon: Link2, href: "/admin/domain", key: "settings", desc: "নিজের ডোমেইন, DNS ও SSL", items: [] },
  {
    title: "Settings",
    icon: Settings,
    items: [
      { key: "settings", label: "Backend Customize", href: "/admin/backend", icon: SlidersHorizontal, desc: "অর্ডার ফর্ম, স্ট্যাটাস, এমপ্লয়ী ও নোটিফিকেশন সেটিংস" },
      { key: "settings", label: "Courier & Delivery", href: "/admin/couriers", icon: Truck, desc: "Steadfast, Pathao, RedX API ও ডেলিভারি চার্জ" },
      { key: "settings", label: "Payment Methods", href: "/admin/payments", icon: Wallet, desc: "bKash, SSLCommerz, সেন্ড মানি, COD" },
      { key: "settings", label: "Fraud Guard", href: "/admin/settings", icon: ShieldCheck, desc: "চেকআউট, ফ্রড গার্ড, কোয়ান্টিটি লিমিট" },
      { key: "settings", label: "Integrations API", href: "/admin/integrations", icon: KeyRound, desc: "API Key ও Webhook দিয়ে অন্য সিস্টেম কানেক্ট" },
      { key: "employees", label: "Login Security", href: "/admin/security", icon: Lock, desc: "কে কখন কোথা থেকে লগইন করেছে" },
    ],
  },
  { title: "Support", icon: LifeBuoy, href: "/admin/support", key: "self", desc: "সাহায্য ও গাইড", items: [] },
  { title: "Profile Settings", icon: UserCircle, href: "/admin/profile", key: "self", desc: "নিজের নাম ও পাসওয়ার্ড পরিবর্তন", items: [] },
];

/** Flat list of every link, for feature docs and quick search. */
export const NAV_LINKS: (NavItem & { group: string })[] = NAV.flatMap((g) =>
  g.href
    ? [{ key: g.key ?? "dashboard", label: g.title, href: g.href, icon: g.icon, desc: g.desc ?? "", badge: g.badge, group: g.title }]
    : g.items.filter((i): i is NavItem => "href" in i).map((i) => ({ ...i, group: g.title })),
);

export const PERMISSIONS = [
  ["dashboard", "ড্যাশবোর্ড"], ["orders", "অর্ডার"], ["incomplete", "ইনকমপ্লিট অর্ডার"], ["pos", "POS"], ["products", "প্রোডাক্ট"],
  ["customers", "কাস্টমার"], ["fraud", "ফ্রড"], ["marketing", "মার্কেটিং"], ["website", "ওয়েবসাইট"], ["accounts", "একাউন্টস"],
  ["reports", "রিপোর্ট"], ["employees", "এমপ্লয়ী"], ["settings", "সেটিংস"],
] as const;
