# Qawmi iT — অ্যাডমিন ফিচার লিস্ট

অ্যাডমিন সাইডবারের ক্রম ও নাম অনুযায়ী। প্রতিটা ফিচারের পাশে সাইডবারের আসল আইকনের নাম (lucide) দেওয়া আছে.

## Home

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Home** (`/admin`) | আজকের সেল, অর্ডার, প্রফিট, টার্গেট ও স্টক অ্যালার্ট | `LayoutDashboard` |

## Orders

| ফিচার | কী করে | আইকন |
|---|---|---|
| **All Orders** (`/admin/orders`) | স্ট্যাটাস, ফ্রড চেক, ডুপ্লিকেট, কুরিয়ার বুকিং, বাল্ক ইনভয়েস প্রিন্ট | `ShoppingBag` |
| **Create Order** (`/admin/orders/new`) | ফোন/ফেসবুকের অর্ডার নিজে এন্ট্রি | `PlusCircle` |
| **Incomplete Orders** (`/admin/incomplete`) | চেকআউটে থেমে যাওয়া কাস্টমার, কল করে কনভার্ট | `ShoppingCart` |
| **POS** (`/admin/pos`) | দোকানে সরাসরি বিক্রি, স্টক অটো আপডেট | `Store` |
| **Bulk Invoice** (`/admin/invoices`) | এক ক্লিকে একাধিক ইনভয়েস/লেবেল প্রিন্ট | `Printer` |

## Manage Products

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Products** (`/admin/products`) | ছবি, দাম, ভ্যারিয়েন্ট, SEO, ভিডিও | `Package` |
| **Bundles** (`/admin/bundles`) | কাস্টমার নির্দিষ্ট পণ্য থেকে বক্স ভরে এক দামে কিনবে | `Gift` |
| **Categories** (`/admin/categories`) | ক্যাটাগরি ও সাব-ক্যাটাগরি | `FolderTree` |
| **Brands** (`/admin/brands`) | ব্র্যান্ড ম্যানেজমেন্ট | `BadgeCheck` |
| **Suppliers** (`/admin/suppliers`) | সাপ্লায়ার লিস্ট, মোট ক্রয় ও বাকি | `Factory` |
| **Purchases** (`/admin/purchases`) | মাল কেনা, স্টক অটো বাড়ে, ক্রয় মূল্য আপডেট | `ClipboardList` |
| **Inventory** (`/admin/inventory`) | লো-স্টক অ্যালার্ট, দ্রুত স্টক আপডেট | `Boxes` |
| **Reviews** (`/admin/reviews`) | কাস্টমার রিভিউ অ্যাপ্রুভ/ডিলিট | `Star` |

## Marketing

| ফিচার | কী করে | আইকন |
|---|---|---|
| _Facebook_ | | |
| **Conversion API** (`/admin/marketing`) | FB Pixel + সার্ভার সাইড Conversion API, ক্যাটালগ ফিড | `Megaphone` |
| **Domain Verification** (`/admin/marketing/domain-verification`) | Facebook ডোমেইন ভেরিফিকেশন meta tag | `Globe` |
| **Tiktok** (`/admin/marketing/tiktok`) | TikTok Pixel | `Music2` |
| _Google_ | | |
| **Tag Manager** (`/admin/marketing/google`) | Google Tag Manager ও Search Console | `Tags` |
| **Analytics (GA4)** (`/admin/marketing/analytics`) | Google Analytics 4 | `LineChart` |
| _SEO_ | | |
| **Technical** (`/admin/marketing/seo`) | হোমপেজ টাইটেল, মেটা ডেসক্রিপশন, কিওয়ার্ড | `Search` |
| _Offers_ | | |
| **Flash Sale** (`/admin/offers`) | ফ্ল্যাশ সেল কাউন্টডাউন, কম্বো, পপআপ অফার | `Zap` |
| **Coupons** (`/admin/coupons`) | পার্সেন্ট/ফিক্সড, মিনিমাম অর্ডার, লিমিট, ফ্রি শিপিং | `TicketPercent` |
| **Discounts** (`/admin/discounts`) | কার্টের দাম অনুযায়ী অটো ছাড় (কন্ডিশনাল ডিসকাউন্ট) | `Percent` |
| _More_ | | |
| **Live Chat (tawk.to)** (`/admin/livechat`) | tawk.to / Crisp / যেকোনো লাইভ চ্যাট উইজেট | `MessagesSquare` |
| **3rd Party Integration** (`/admin/third-party`) | যেকোনো থার্ড পার্টি স্ক্রিপ্ট স্টোরফ্রন্টে যোগ | `Puzzle` |
| **SMS** (`/admin/sms`) | অর্ডার SMS অটো, বাল্ক SMS ক্যাম্পেইন | `MessageSquare` |

## Auto Call

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Auto Call** (`/admin/auto-call`) | অর্ডারের পর অটো IVR কল, ১ চাপলে কনফার্ম | `PhoneCall` |

## Accounting (হিসাব)

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Accounting** (`/admin/accounts`) | আয়-ব্যয়, লাভ-ক্ষতি | `Landmark` |
| **Sales Report** (`/admin/reports`) | সেল, প্রোডাক্ট, সোর্স রিপোর্ট | `BarChart3` |
| **Targets** (`/admin/targets`) | মাসিক সেল ও অর্ডার টার্গেট | `Target` |

## Customers

| ফিচার | কী করে | আইকন |
|---|---|---|
| **All Customers** (`/admin/customers`) | অর্ডার হিস্টোরি, মোট খরচ, ব্লক | `Users` |
| **Block List** (`/admin/blocklist`) | ফোন/IP ব্লক লিস্ট | `Ban` |
| **Fraud Checker** (`/admin/fraud`) | ফোন চেক, কুরিয়ার সাকসেস রেট | `ShieldAlert` |

## Blogs

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Blog List** (`/admin/blog`) | SEO ব্লগ পোস্ট | `Newspaper` |
| **Categories** (`/admin/blog-categories`) | ব্লগ ক্যাটাগরি | `FolderOpen` |

# Management

## Builder

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Storefront Builder** (`/admin/theme`) | লোগো, কালার, নোটিশ বার, হোমপেজ | `Palette` |
| **Banners / Slider** (`/admin/banners`) | হোমপেজ স্লাইডার ও প্রোমো ব্যানার | `ImageIcon` |
| **Landing Page Builder** (`/admin/landing`) | ব্লক বিল্ডার দিয়ে আনলিমিটেড ল্যান্ডিং পেজ | `LayoutTemplate` |
| **General Pages** (`/admin/pages`) | About, Privacy, Return Policy ইত্যাদি | `FileText` |

## Staffs

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Employee List** (`/admin/employees`) | স্টাফ, রোল ও পারমিশন | `UserCog` |
| **Reports** (`/admin/staff-reports`) | কোন স্টাফ কত অর্ডার কোন স্ট্যাটাসে নিয়েছে | `ClipboardCheck` |

## Domain Setup

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Domain Setup** (`/admin/domain`) | নিজের ডোমেইন, DNS ও SSL | `Link2` |

## Settings

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Backend Customize** (`/admin/backend`) | অর্ডার ফর্ম, স্ট্যাটাস, এমপ্লয়ী ও নোটিফিকেশন সেটিংস | `SlidersHorizontal` |
| **Courier & Delivery** (`/admin/couriers`) | Steadfast, Pathao, RedX API ও ডেলিভারি চার্জ | `Truck` |
| **Payment Methods** (`/admin/payments`) | bKash, SSLCommerz, সেন্ড মানি, COD | `Wallet` |
| **Fraud Guard** (`/admin/settings`) | চেকআউট, ফ্রড গার্ড, কোয়ান্টিটি লিমিট | `ShieldCheck` |
| **Integrations API** (`/admin/integrations`) | API Key ও Webhook দিয়ে অন্য সিস্টেম কানেক্ট | `KeyRound` |
| **Login Security** (`/admin/security`) | কে কখন কোথা থেকে লগইন করেছে | `Lock` |

## Support

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Support** (`/admin/support`) | সাহায্য ও গাইড | `LifeBuoy` |

## Profile Settings

| ফিচার | কী করে | আইকন |
|---|---|---|
| **Profile Settings** (`/admin/profile`) | নিজের নাম ও পাসওয়ার্ড পরিবর্তন | `UserCircle` |

