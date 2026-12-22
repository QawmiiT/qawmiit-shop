-- Shop schema (MariaDB 10.6+ / MySQL 8). Money is stored as integer Taka. Times are UTC.
CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(191) PRIMARY KEY,
  value JSON NOT NULL DEFAULT ('{}')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  phone VARCHAR(191) UNIQUE NOT NULL,
  email text,
  password_hash text NOT NULL,
  role VARCHAR(191) NOT NULL DEFAULT 'staff',           -- owner | manager | staff
  permissions JSON NOT NULL DEFAULT ('[]'),     -- module keys for staff
  active BOOLEAN NOT NULL DEFAULT true,
  last_login_at DATETIME(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL,
  parent_id int REFERENCES categories(id) ON DELETE SET NULL,
  image text,
  sort int NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS brands (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL,
  logo text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL,
  sku text,
  category_id int REFERENCES categories(id) ON DELETE SET NULL,
  brand_id int REFERENCES brands(id) ON DELETE SET NULL,
  short_desc text,
  description MEDIUMTEXT,
  price int NOT NULL DEFAULT 0,
  sale_price int,
  cost_price int,
  stock int NOT NULL DEFAULT 0,
  low_stock_alert int NOT NULL DEFAULT 5,
  images JSON NOT NULL DEFAULT ('[]'),
  video_url text,
  tags JSON NOT NULL DEFAULT ('[]'),
  is_digital BOOLEAN NOT NULL DEFAULT false,
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  free_shipping BOOLEAN NOT NULL DEFAULT false,
  seo_title text,
  seo_desc text,
  sold int NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS products_cat_idx ON products(category_id);

CREATE TABLE IF NOT EXISTS product_variants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name text NOT NULL,            -- e.g. "Red / XL"
  sku text,
  price int,
  sale_price int,
  stock int NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text,
  rating int NOT NULL ,
  comment text,
  approved BOOLEAN NOT NULL DEFAULT false,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text,
  phone VARCHAR(191) UNIQUE NOT NULL,
  email text,
  address text,
  district text,
  total_orders int NOT NULL DEFAULT 0,
  total_spent int NOT NULL DEFAULT 0,
  blocked BOOLEAN NOT NULL DEFAULT false,
  note text,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(191) UNIQUE NOT NULL,
  customer_id int REFERENCES customers(id) ON DELETE SET NULL,
  name text NOT NULL,
  phone VARCHAR(32) NOT NULL,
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
  payment_method VARCHAR(191) NOT NULL DEFAULT 'cod',   -- cod | bkash | nagad | sslcommerz | bkash_manual | nagad_manual
  payment_status VARCHAR(191) NOT NULL DEFAULT 'unpaid', -- unpaid | partial | paid | refunded
  payment_trx text,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',       -- pending | confirmed | processing | shipped | delivered | cancelled | returned | hold
  coupon_code text,
  courier text,
  courier_tracking text,
  courier_consignment text,
  courier_status text,
  assigned_to int REFERENCES admins(id) ON DELETE SET NULL,
  source VARCHAR(191) NOT NULL DEFAULT 'web',           -- web | landing | pos | manual
  landing_id int,
  ip text,
  user_agent text,
  fraud JSON,
  duplicate_of int,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders(phone);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id int NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id int REFERENCES products(id) ON DELETE SET NULL,
  variant_id int REFERENCES product_variants(id) ON DELETE SET NULL,
  name text NOT NULL,
  variant_name text,
  price int NOT NULL,
  cost int,
  qty int NOT NULL,
  total int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id int NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  admin_id int REFERENCES admins(id) ON DELETE SET NULL,
  action text NOT NULL,
  note text,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS incomplete_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_key VARCHAR(191) UNIQUE NOT NULL,
  name text,
  phone text,
  address text,
  cart JSON NOT NULL DEFAULT ('[]'),
  total int NOT NULL DEFAULT 0,
  status VARCHAR(191) NOT NULL DEFAULT 'new',            -- new | called | converted | cancelled
  note text,
  ip text,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coupons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(191) UNIQUE NOT NULL,
  type VARCHAR(191) NOT NULL DEFAULT 'fixed',            -- fixed | percent
  value int NOT NULL,
  min_order int NOT NULL DEFAULT 0,
  max_discount int,
  usage_limit int,
  per_phone_limit int,
  used int NOT NULL DEFAULT 0,
  free_shipping BOOLEAN NOT NULL DEFAULT false,
  starts_at DATETIME(3),
  ends_at DATETIME(3),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- flash | combo | popup | bulk (buy X get discount)
CREATE TABLE IF NOT EXISTS offers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type text NOT NULL,
  title text NOT NULL,
  slug VARCHAR(191) UNIQUE,
  product_ids JSON NOT NULL DEFAULT ('[]'),
  discount_type VARCHAR(191) NOT NULL DEFAULT 'percent',
  discount_value int NOT NULL DEFAULT 0,
  combo_price int,
  config JSON NOT NULL DEFAULT ('{}'),
  starts_at DATETIME(3),
  ends_at DATETIME(3),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS banners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title text,
  subtitle text,
  image text NOT NULL,
  link text,
  position VARCHAR(191) NOT NULL DEFAULT 'hero',          -- hero | promo
  sort int NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL,
  content MEDIUMTEXT NOT NULL,
  show_in_footer BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT true
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS landing_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL,
  product_id int REFERENCES products(id) ON DELETE SET NULL,
  blocks JSON NOT NULL DEFAULT ('[]'),
  theme_color text,
  active BOOLEAN NOT NULL DEFAULT true,
  views int NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS shipping_zones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  charge int NOT NULL,
  sort int NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blocklist (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(16) NOT NULL,                       -- phone | ip
  value VARCHAR(191) NOT NULL,
  reason text,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE (type, value)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type text NOT NULL,                              -- income | expense
  category text NOT NULL,
  amount int NOT NULL,
  note text,
  date DATE NOT NULL DEFAULT (CURRENT_DATE),
  created_by int REFERENCES admins(id) ON DELETE SET NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS targets (
  month VARCHAR(191) PRIMARY KEY,                          -- YYYY-MM
  sales_target int NOT NULL DEFAULT 0,
  order_target int NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS message_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  channel text NOT NULL,                           -- sms | email | whatsapp
  recipient text NOT NULL,
  message text NOT NULL,
  status text NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscribers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contact VARCHAR(191) UNIQUE NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  phone text,
  address text,
  note text,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id int REFERENCES suppliers(id) ON DELETE SET NULL,
  ref text,
  total int NOT NULL DEFAULT 0,
  paid int NOT NULL DEFAULT 0,
  note text,
  date DATE NOT NULL DEFAULT (CURRENT_DATE),
  created_by int REFERENCES admins(id) ON DELETE SET NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchase_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  purchase_id int NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id int REFERENCES products(id) ON DELETE SET NULL,
  variant_id int REFERENCES product_variants(id) ON DELETE SET NULL,
  qty int NOT NULL,
  cost int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL,
  category_id int REFERENCES blog_categories(id) ON DELETE SET NULL,
  cover text,
  excerpt text,
  content MEDIUMTEXT NOT NULL,
  seo_title text,
  seo_desc text,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Internal secrets generated by the app (e.g. session signing key when AUTH_SECRET is not set)
CREATE TABLE IF NOT EXISTS app_secrets (
  `key` VARCHAR(191) PRIMARY KEY,
  value text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Order ids come from a sequence so the order number is known before insert
CREATE SEQUENCE IF NOT EXISTS order_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS bundles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  slug VARCHAR(191) UNIQUE NOT NULL,
  description text,
  image text,
  price int NOT NULL DEFAULT 0,
  item_count int NOT NULL DEFAULT 3,
  product_ids JSON NOT NULL DEFAULT ('[]'),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_logins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  admin_id int REFERENCES admins(id) ON DELETE CASCADE,
  phone VARCHAR(32),
  action VARCHAR(16) NOT NULL,            -- login | logout | failed
  ip VARCHAR(64),
  user_agent text,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS admin_logins_created_idx ON admin_logins(created_at);

CREATE TABLE IF NOT EXISTS api_keys (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name text NOT NULL,
  key_hash VARCHAR(191) UNIQUE NOT NULL,
  prefix VARCHAR(16) NOT NULL,
  scopes VARCHAR(191) NOT NULL DEFAULT 'orders:read,products:read',
  active BOOLEAN NOT NULL DEFAULT true,
  last_used_at DATETIME(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Courier network delivery history per phone (Steadfast / Pathao / RedX merchant panels), cached
CREATE TABLE IF NOT EXISTS courier_reports (
  phone VARCHAR(32) PRIMARY KEY,
  data JSON NOT NULL,
  checked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Product extras (unit, weight, condition, availability, pre-order, extra categories, discount, delivery type, offers, deal tags, inventory tracking)
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit VARCHAR(32);
ALTER TABLE products ADD COLUMN IF NOT EXISTS weight DECIMAL(8,3);
ALTER TABLE products ADD COLUMN IF NOT EXISTS item_condition VARCHAR(16) NOT NULL DEFAULT 'new';
ALTER TABLE products ADD COLUMN IF NOT EXISTS availability VARCHAR(16) NOT NULL DEFAULT 'auto';
ALTER TABLE products ADD COLUMN IF NOT EXISTS preorder_note VARCHAR(191);
ALTER TABLE products ADD COLUMN IF NOT EXISTS extra_categories JSON NOT NULL DEFAULT ('[]');
ALTER TABLE products ADD COLUMN IF NOT EXISTS video_position VARCHAR(8) NOT NULL DEFAULT 'last';
ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_type VARCHAR(8);
ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_value INT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS delivery_type VARCHAR(16) NOT NULL DEFAULT 'zone';
ALTER TABLE products ADD COLUMN IF NOT EXISTS offers JSON NOT NULL DEFAULT ('[]');
ALTER TABLE products ADD COLUMN IF NOT EXISTS hot_deal BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS special_deal BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_latest BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS track_inventory BOOLEAN NOT NULL DEFAULT true;

-- Weight based delivery charge per zone (null = use the flat charge)
ALTER TABLE shipping_zones ADD COLUMN IF NOT EXISTS w_half INT;
ALTER TABLE shipping_zones ADD COLUMN IF NOT EXISTS w_one INT;
ALTER TABLE shipping_zones ADD COLUMN IF NOT EXISTS w_two INT;
ALTER TABLE shipping_zones ADD COLUMN IF NOT EXISTS w_extra INT;

-- Employee profile extras
ALTER TABLE admins ADD COLUMN IF NOT EXISTS designation VARCHAR(100);
ALTER TABLE admins ADD COLUMN IF NOT EXISTS photo text;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS commission INT NOT NULL DEFAULT 0;

-- Auto call history (one row per IVR call)
CREATE TABLE IF NOT EXISTS call_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(64),
  order_no VARCHAR(64),
  phone VARCHAR(32),
  status VARCHAR(16) NOT NULL DEFAULT 'placed',   -- placed | failed | confirmed | service | no_answer
  sms_sent BOOLEAN NOT NULL DEFAULT false,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS call_logs_created_idx ON call_logs(created_at);
CREATE INDEX IF NOT EXISTS call_logs_order_idx ON call_logs(order_no);

-- Product-wise advance payment and the advance asked on each order
ALTER TABLE products ADD COLUMN IF NOT EXISTS advance_type VARCHAR(8);
ALTER TABLE products ADD COLUMN IF NOT EXISTS advance_value INT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS advance INT NOT NULL DEFAULT 0;

-- Login security: devices per admin (new device approval) and last activity
CREATE TABLE IF NOT EXISTS admin_devices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  admin_id int NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  device_id VARCHAR(64) NOT NULL,
  user_agent text,
  ip VARCHAR(64),
  approved BOOLEAN NOT NULL DEFAULT false,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY admin_device_uq (admin_id, device_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS last_seen_at DATETIME(3);

-- Landing page: show other products under the order form
ALTER TABLE landing_pages ADD COLUMN IF NOT EXISTS footer_products BOOLEAN NOT NULL DEFAULT false;

-- Accounting (double entry): chart of accounts, journals and their lines
CREATE TABLE IF NOT EXISTS acc_accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(191) NOT NULL,
  type VARCHAR(16) NOT NULL,                     -- asset | liability | equity | income | expense
  is_bank BOOLEAN NOT NULL DEFAULT false,        -- shows under Bank/Cash
  opening INT NOT NULL DEFAULT 0,                -- opening balance (debit +, credit -)
  active BOOLEAN NOT NULL DEFAULT true,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS acc_journals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  ref VARCHAR(64),
  memo text,
  source VARCHAR(16) NOT NULL DEFAULT 'manual',  -- manual | expense | order
  source_id VARCHAR(64),
  vat INT NOT NULL DEFAULT 0,                    -- input VAT on expenses (for Mushak 9.1)
  created_by int REFERENCES admins(id) ON DELETE SET NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY acc_journal_source_uq (source, source_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS acc_journals_date_idx ON acc_journals(date);

CREATE TABLE IF NOT EXISTS acc_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id int NOT NULL REFERENCES acc_journals(id) ON DELETE CASCADE,
  account_id int NOT NULL REFERENCES acc_accounts(id),
  debit INT NOT NULL DEFAULT 0,
  credit INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS acc_lines_journal_idx ON acc_lines(journal_id);
CREATE INDEX IF NOT EXISTS acc_lines_account_idx ON acc_lines(account_id);

-- ===== V6 features (2026-12-22) =====
CREATE TABLE IF NOT EXISTS product_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  question text NOT NULL,
  answer text,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',   -- pending | approved | rejected | spam
  source VARCHAR(16) NOT NULL DEFAULT 'shopper',   -- shopper | admin
  answered_by int REFERENCES admins(id) ON DELETE SET NULL,
  answered_at DATETIME(3),
  ip VARCHAR(64),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS pq_product_idx ON product_questions(product_id, status);

CREATE TABLE IF NOT EXISTS crm_leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120),
  phone VARCHAR(20) NOT NULL,
  source VARCHAR(24) NOT NULL DEFAULT 'manual',    -- manual | incomplete | customer | form
  note text,
  status VARCHAR(16) NOT NULL DEFAULT 'new',       -- new | called | follow_up | won | lost
  last_outcome VARCHAR(24),
  calls INT NOT NULL DEFAULT 0,
  assigned_to int REFERENCES admins(id) ON DELETE SET NULL,
  next_at DATETIME(3),
  last_called_at DATETIME(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS crm_leads_assigned_idx ON crm_leads(assigned_to, status);
CREATE INDEX IF NOT EXISTS crm_leads_phone_idx ON crm_leads(phone);

CREATE TABLE IF NOT EXISTS crm_activity (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id int NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
  admin_id int REFERENCES admins(id) ON DELETE SET NULL,
  outcome VARCHAR(24) NOT NULL,
  note text,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS form_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(16) NOT NULL DEFAULT 'contact',     -- contact | newsletter | phone
  name VARCHAR(120),
  phone VARCHAR(20),
  email VARCHAR(191),
  message text,
  page VARCHAR(191),
  status VARCHAR(16) NOT NULL DEFAULT 'new',       -- new | read | archived
  ip VARCHAR(64),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS page_views (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sid VARCHAR(40) NOT NULL,                        -- anonymous visitor id (random, per browser)
  path VARCHAR(191) NOT NULL,
  product_id int,
  source VARCHAR(32),                              -- facebook | google | tiktok | direct | other
  utm_campaign VARCHAR(120),
  device VARCHAR(10),                              -- mobile | desktop
  event VARCHAR(16) NOT NULL DEFAULT 'view',       -- view | cart | checkout
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE INDEX IF NOT EXISTS pv_created_idx ON page_views(created_at);
CREATE INDEX IF NOT EXISTS pv_product_idx ON page_views(product_id, created_at);
