-- Shop schema (PostgreSQL 14+). Money is stored as integer Taka.
CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS admins (
  id serial PRIMARY KEY,
  name text NOT NULL,
  phone text UNIQUE NOT NULL,
  email text,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'staff',           -- owner | manager | staff
  permissions text[] NOT NULL DEFAULT '{}',     -- module keys for staff
  active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id serial PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  parent_id int REFERENCES categories(id) ON DELETE SET NULL,
  image text,
  sort int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS brands (
  id serial PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo text
);

CREATE TABLE IF NOT EXISTS products (
  id serial PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  sku text,
  category_id int REFERENCES categories(id) ON DELETE SET NULL,
  brand_id int REFERENCES brands(id) ON DELETE SET NULL,
  short_desc text,
  description text,
  price int NOT NULL DEFAULT 0,
  sale_price int,
  cost_price int,
  stock int NOT NULL DEFAULT 0,
  low_stock_alert int NOT NULL DEFAULT 5,
  images text[] NOT NULL DEFAULT '{}',
  video_url text,
  tags text[] NOT NULL DEFAULT '{}',
  is_digital boolean NOT NULL DEFAULT false,
  featured boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  free_shipping boolean NOT NULL DEFAULT false,
  seo_title text,
  seo_desc text,
  sold int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_cat_idx ON products(category_id);

CREATE TABLE IF NOT EXISTS product_variants (
  id serial PRIMARY KEY,
  product_id int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name text NOT NULL,            -- e.g. "Red / XL"
  sku text,
  price int,
  sale_price int,
  stock int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id serial PRIMARY KEY,
  product_id int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  id serial PRIMARY KEY,
  name text,
  phone text UNIQUE NOT NULL,
  email text,
  address text,
  district text,
  total_orders int NOT NULL DEFAULT 0,
  total_spent int NOT NULL DEFAULT 0,
  blocked boolean NOT NULL DEFAULT false,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id serial PRIMARY KEY,
  order_no text UNIQUE NOT NULL,
  customer_id int REFERENCES customers(id) ON DELETE SET NULL,
  name text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  district text,
  zone_id int,
  note text,
  admin_note text,
  subtotal int NOT NULL DEFAULT 0,
  shipping int NOT NULL DEFAULT 0,
  discount int NOT NULL DEFAULT 0,
  total int NOT NULL DEFAULT 0,
  paid int NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cod',   -- cod | bkash | nagad | sslcommerz | bkash_manual | nagad_manual
  payment_status text NOT NULL DEFAULT 'unpaid', -- unpaid | partial | paid | refunded
  payment_trx text,
  status text NOT NULL DEFAULT 'pending',       -- pending | confirmed | processing | shipped | delivered | cancelled | returned | hold
  coupon_code text,
  courier text,
  courier_tracking text,
  courier_consignment text,
  courier_status text,
  assigned_to int REFERENCES admins(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'web',           -- web | landing | pos | manual
  landing_id int,
  ip text,
  user_agent text,
  fraud jsonb,
  duplicate_of int,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders(phone);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id serial PRIMARY KEY,
  order_id int NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id int REFERENCES products(id) ON DELETE SET NULL,
  variant_id int REFERENCES product_variants(id) ON DELETE SET NULL,
  name text NOT NULL,
  variant_name text,
  price int NOT NULL,
  cost int,
  qty int NOT NULL,
  total int NOT NULL
);

CREATE TABLE IF NOT EXISTS order_logs (
  id serial PRIMARY KEY,
  order_id int NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  admin_id int REFERENCES admins(id) ON DELETE SET NULL,
  action text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS incomplete_orders (
  id serial PRIMARY KEY,
  session_key text UNIQUE NOT NULL,
  name text,
  phone text,
  address text,
  cart jsonb NOT NULL DEFAULT '[]'::jsonb,
  total int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'new',            -- new | called | converted | cancelled
  note text,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coupons (
  id serial PRIMARY KEY,
  code text UNIQUE NOT NULL,
  type text NOT NULL DEFAULT 'fixed',            -- fixed | percent
  value int NOT NULL,
  min_order int NOT NULL DEFAULT 0,
  max_discount int,
  usage_limit int,
  per_phone_limit int,
  used int NOT NULL DEFAULT 0,
  free_shipping boolean NOT NULL DEFAULT false,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- flash | combo | popup | bulk (buy X get discount)
CREATE TABLE IF NOT EXISTS offers (
  id serial PRIMARY KEY,
  type text NOT NULL,
  title text NOT NULL,
  slug text UNIQUE,
  product_ids int[] NOT NULL DEFAULT '{}',
  discount_type text NOT NULL DEFAULT 'percent',
  discount_value int NOT NULL DEFAULT 0,
  combo_price int,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS banners (
  id serial PRIMARY KEY,
  title text,
  subtitle text,
  image text NOT NULL,
  link text,
  position text NOT NULL DEFAULT 'hero',          -- hero | promo
  sort int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS pages (
  id serial PRIMARY KEY,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  content text NOT NULL DEFAULT '',
  show_in_footer boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS landing_pages (
  id serial PRIMARY KEY,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  product_id int REFERENCES products(id) ON DELETE SET NULL,
  blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  theme_color text,
  active boolean NOT NULL DEFAULT true,
  views int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shipping_zones (
  id serial PRIMARY KEY,
  name text NOT NULL,
  charge int NOT NULL,
  sort int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS blocklist (
  id serial PRIMARY KEY,
  type text NOT NULL,                              -- phone | ip
  value text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (type, value)
);

CREATE TABLE IF NOT EXISTS transactions (
  id serial PRIMARY KEY,
  type text NOT NULL,                              -- income | expense
  category text NOT NULL,
  amount int NOT NULL,
  note text,
  date date NOT NULL DEFAULT current_date,
  created_by int REFERENCES admins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS targets (
  month text PRIMARY KEY,                          -- YYYY-MM
  sales_target int NOT NULL DEFAULT 0,
  order_target int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS message_logs (
  id serial PRIMARY KEY,
  channel text NOT NULL,                           -- sms | email | whatsapp
  recipient text NOT NULL,
  message text NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscribers (
  id serial PRIMARY KEY,
  contact text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS suppliers (
  id serial PRIMARY KEY,
  name text NOT NULL,
  phone text,
  address text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchases (
  id serial PRIMARY KEY,
  supplier_id int REFERENCES suppliers(id) ON DELETE SET NULL,
  ref text,
  total int NOT NULL DEFAULT 0,
  paid int NOT NULL DEFAULT 0,
  note text,
  date date NOT NULL DEFAULT current_date,
  created_by int REFERENCES admins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_items (
  id serial PRIMARY KEY,
  purchase_id int NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id int REFERENCES products(id) ON DELETE SET NULL,
  variant_id int REFERENCES product_variants(id) ON DELETE SET NULL,
  qty int NOT NULL,
  cost int NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_categories (
  id serial PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id serial PRIMARY KEY,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  category_id int REFERENCES blog_categories(id) ON DELETE SET NULL,
  cover text,
  excerpt text,
  content text NOT NULL DEFAULT '',
  seo_title text,
  seo_desc text,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
