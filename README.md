# Qawmi iT — Ecommerce Shop

Next.js (App Router) + PostgreSQL দিয়ে বানানো বাংলাদেশি ই-কমার্স সাইট ও অ্যাডমিন প্যানেল।
সব ফিচারের লিস্ট (আইকনসহ): [FEATURES.md](FEATURES.md)

- **Frontend/Backend:** Next.js 16 (Server Components, Cache Components, Route Handlers, Server Actions)
- **Database:** PostgreSQL 14+ (raw SQL, `pg`)
- **Styling/Icons:** Tailwind CSS v4, lucide-react
- **Payment:** ক্যাশ অন ডেলিভারি, বিকাশ (tokenized checkout), SSLCommerz (Nagad, Rocket, কার্ড), ম্যানুয়াল
- **Courier:** Steadfast, Pathao, RedX (API দিয়ে অর্ডার বুকিং)

## Local setup

```bash
npm ci
cp .env.example .env.local        # DATABASE_URL, AUTH_SECRET বসান
createdb shop
DATABASE_URL=postgres://... ADMIN_PHONE=01XXXXXXXXX ADMIN_PASSWORD='strong-pass' npm run seed
# ডেমো প্রোডাক্ট চাইলে: npm run seed:demo
npm run dev                       # http://localhost:3000 , অ্যাডমিন: /admin
```

`npm run seed` আবার চালালে ডাটা মুছে না; schema `IF NOT EXISTS` দিয়ে লেখা, আর owner এর পাসওয়ার্ড রিসেট হয়।

## Environment variables

| Name | কী জন্য |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `DATABASE_SSL` | managed DB তে SSL লাগলে `true` |
| `AUTH_SECRET` | অ্যাডমিন লগইন cookie সাইন করার লম্বা random string (`openssl rand -base64 48`) |
| `NEXT_PUBLIC_SITE_URL` | সাইটের URL, যেমন `https://ikroy.com` (sitemap, feed, payment callback এ লাগে) |
| `UPLOAD_DIR` | আপলোড করা ছবির ফোল্ডার (ডিফল্ট `./uploads`), এটা persistent disk এ রাখতে হবে |
| `ADMIN_PHONE`, `ADMIN_PASSWORD` | শুধু `npm run seed` এর সময় owner অ্যাডমিন বানাতে |

পেমেন্ট, কুরিয়ার, SMS, Facebook Pixel/CAPI, GTM ইত্যাদির key অ্যাডমিন প্যানেল থেকে (**সেটিংস → পেমেন্ট / কুরিয়ার / মার্কেটিং / SMS**) সেট করবেন, `.env` এ না।

## Deploy (VPS, Docker) — ikroy.com

1. Ubuntu VPS নিন (১–২ GB RAM যথেষ্ট), Docker ইন্সটল করুন।
2. কোড ক্লোন করে `.env` ফাইল বানান:
   ```bash
   POSTGRES_PASSWORD=...        # লম্বা random
   AUTH_SECRET=...              # openssl rand -base64 48
   NEXT_PUBLIC_SITE_URL=https://ikroy.com
   ADMIN_PHONE=01XXXXXXXXX
   ADMIN_PASSWORD=...
   ```
3. চালু করুন ও ডাটাবেস সেটআপ করুন:
   ```bash
   docker compose up -d --build
   docker compose exec app npm run seed
   ```
4. DNS: ডোমেইন প্যানেলে `ikroy.com` আর `www.ikroy.com` এর **A record** VPS এর IP তে দিন।
5. HTTPS এর জন্য সামনে Caddy বসান (`/etc/caddy/Caddyfile`):
   ```
   ikroy.com, www.ikroy.com {
     encode zstd gzip
     reverse_proxy 127.0.0.1:3000
   }
   ```
   Caddy নিজে থেকেই SSL সার্টিফিকেট নেবে।
6. পেমেন্ট callback URL: `https://ikroy.com/api/payments/bkash/callback`, `https://ikroy.com/api/payments/sslcommerz/callback`।

আপডেট দিতে: `git pull && docker compose up -d --build`।
ব্যাকআপ: `docker compose exec db pg_dump -U shop shop > backup.sql` আর `uploads` volume।

## Scripts

| Command | কাজ |
|---|---|
| `npm run dev` | ডেভেলপমেন্ট সার্ভার |
| `npm run build && npm start` | প্রোডাকশন |
| `npm run typecheck` | TypeScript চেক |
| `npm run seed` / `seed:demo` | schema + owner অ্যাডমিন (+ ডেমো ডাটা) |

## Folder structure

```
db/                schema.sql, seed.mjs
src/app/(shop)     স্টোরফ্রন্ট পেজ
src/app/(landing)  ল্যান্ডিং পেজ (/lp/[slug])
src/app/admin      অ্যাডমিন প্যানেল ও server actions
src/app/api        অর্ডার, কুপন, আপলোড, পেমেন্ট callback
src/lib            DB, settings, orders, fraud, integrations
src/components     shop ও admin UI
```

---
Theme: **Qawmi iT** · Developed by **Qawmi iT**
