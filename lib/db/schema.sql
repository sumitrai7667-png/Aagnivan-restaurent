-- ============================================================================
-- Agnivaan Grill House â€” canonical schema (SQLite dialect, local runtime)
-- ----------------------------------------------------------------------------
-- The production target is Supabase Postgres. supabase/migrations/0001_init.sql
-- is the Postgres/RLS translation of exactly these tables and constraints.
-- Money is always stored as INTEGER paise (1 INR = 100 paise). Never floats.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- identities
CREATE TABLE IF NOT EXISTS profiles (
  id                TEXT PRIMARY KEY,
  email             TEXT UNIQUE,
  phone             TEXT UNIQUE,
  full_name         TEXT NOT NULL,
  password_hash     TEXT,
  email_verified_at TEXT,
  is_active         INTEGER NOT NULL DEFAULT 1,
  last_login_at     TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON profiles(phone);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

CREATE TABLE IF NOT EXISTS user_roles (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('owner','manager','front_desk','kitchen','delivery','customer')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, role)
);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  ip         TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- ------------------------------------------------------- restaurant identity
CREATE TABLE IF NOT EXISTS restaurant_settings (
  id                        INTEGER PRIMARY KEY CHECK (id = 1),
  -- identity
  legal_name                TEXT NOT NULL DEFAULT '',
  brand_name                TEXT NOT NULL DEFAULT 'Agnivaan Grill House',
  cuisine_label             TEXT NOT NULL DEFAULT '',
  -- editable marketing copy (bilingual)
  tagline_en                TEXT NOT NULL DEFAULT '',
  tagline_hi                TEXT NOT NULL DEFAULT '',
  hero_headline_en          TEXT NOT NULL DEFAULT '',
  hero_headline_hi          TEXT NOT NULL DEFAULT '',
  hero_sub_en               TEXT NOT NULL DEFAULT '',
  hero_sub_hi               TEXT NOT NULL DEFAULT '',
  about_en                  TEXT NOT NULL DEFAULT '',
  about_hi                  TEXT NOT NULL DEFAULT '',
  -- contact (owner must confirm; never invented)
  phone_primary             TEXT NOT NULL DEFAULT '',
  phone_secondary           TEXT NOT NULL DEFAULT '',
  whatsapp_number           TEXT NOT NULL DEFAULT '',
  email                     TEXT NOT NULL DEFAULT '',
  address_line1             TEXT NOT NULL DEFAULT '',
  address_line2             TEXT NOT NULL DEFAULT '',
  city                      TEXT NOT NULL DEFAULT 'Giridih',
  state                     TEXT NOT NULL DEFAULT 'Jharkhand',
  pincode                   TEXT NOT NULL DEFAULT '',
  maps_url                  TEXT NOT NULL DEFAULT '',
  maps_embed_url            TEXT NOT NULL DEFAULT '',
  latitude                  REAL,
  longitude                 REAL,
  instagram_url             TEXT NOT NULL DEFAULT '',
  facebook_url              TEXT NOT NULL DEFAULT '',
  google_review_url         TEXT NOT NULL DEFAULT '',
  logo_url                  TEXT NOT NULL DEFAULT '',
  hero_image_url            TEXT NOT NULL DEFAULT '',
  about_image_url           TEXT NOT NULL DEFAULT '',
  -- commerce configuration
  currency                  TEXT NOT NULL DEFAULT 'INR',
  timezone                  TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  tax_percent               REAL NOT NULL DEFAULT 0 CHECK (tax_percent >= 0 AND tax_percent <= 40),
  tax_label                 TEXT NOT NULL DEFAULT 'GST',
  service_charge_percent    REAL NOT NULL DEFAULT 0 CHECK (service_charge_percent >= 0 AND service_charge_percent <= 20),
  packaging_charge_paise    INTEGER NOT NULL DEFAULT 0 CHECK (packaging_charge_paise >= 0),
  default_delivery_fee_paise INTEGER NOT NULL DEFAULT 0 CHECK (default_delivery_fee_paise >= 0),
  min_order_paise           INTEGER NOT NULL DEFAULT 0 CHECK (min_order_paise >= 0),
  delivery_enabled          INTEGER NOT NULL DEFAULT 0,
  pickup_enabled            INTEGER NOT NULL DEFAULT 1,
  dinein_enabled            INTEGER NOT NULL DEFAULT 0,
  cod_enabled               INTEGER NOT NULL DEFAULT 0,
  online_payment_enabled    INTEGER NOT NULL DEFAULT 0,
  is_accepting_orders       INTEGER NOT NULL DEFAULT 1,
  -- reservations
  reservation_enabled       INTEGER NOT NULL DEFAULT 0,
  reservation_slot_minutes  INTEGER NOT NULL DEFAULT 60,
  reservation_duration_minutes INTEGER NOT NULL DEFAULT 90,
  reservation_max_guests    INTEGER NOT NULL DEFAULT 12,
  reservation_advance_days  INTEGER NOT NULL DEFAULT 30,
  reservation_min_lead_minutes INTEGER NOT NULL DEFAULT 60,
  -- notifications
  notify_email              TEXT NOT NULL DEFAULT '',
  notify_whatsapp           TEXT NOT NULL DEFAULT '',
  alert_on_new_order        INTEGER NOT NULL DEFAULT 1,
  -- lifecycle
  demo_mode                 INTEGER NOT NULL DEFAULT 1,
  setup_complete            INTEGER NOT NULL DEFAULT 0,
  -- seo
  seo_title_en              TEXT NOT NULL DEFAULT '',
  seo_title_hi              TEXT NOT NULL DEFAULT '',
  seo_description_en        TEXT NOT NULL DEFAULT '',
  seo_description_hi        TEXT NOT NULL DEFAULT '',
  ga_measurement_id         TEXT NOT NULL DEFAULT '',
  updated_at                TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS business_hours (
  id           TEXT PRIMARY KEY,
  day_of_week  INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  open_time    TEXT,
  close_time   TEXT,
  is_closed    INTEGER NOT NULL DEFAULT 1,
  UNIQUE (day_of_week),
  CHECK (is_closed = 1 OR (open_time IS NOT NULL AND close_time IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS closed_dates (
  id       TEXT PRIMARY KEY,
  date     TEXT NOT NULL UNIQUE,
  reason   TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS highlights (
  id          TEXT PRIMARY KEY,
  title_en    TEXT NOT NULL,
  title_hi    TEXT NOT NULL DEFAULT '',
  body_en     TEXT NOT NULL DEFAULT '',
  body_hi     TEXT NOT NULL DEFAULT '',
  icon        TEXT NOT NULL DEFAULT 'flame',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  is_demo     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS policies (
  id        TEXT PRIMARY KEY,
  slug      TEXT NOT NULL UNIQUE CHECK (slug IN ('privacy','terms','refund')),
  title_en  TEXT NOT NULL,
  title_hi  TEXT NOT NULL DEFAULT '',
  body_en   TEXT NOT NULL,
  body_hi   TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- --------------------------------------------------------------------- menu
CREATE TABLE IF NOT EXISTS menu_categories (
  id             TEXT PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  name_en        TEXT NOT NULL,
  name_hi        TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_hi TEXT NOT NULL DEFAULT '',
  sort_order     INTEGER NOT NULL DEFAULT 0,
  is_active      INTEGER NOT NULL DEFAULT 1,
  is_demo        INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS menu_items (
  id                    TEXT PRIMARY KEY,
  category_id           TEXT NOT NULL REFERENCES menu_categories(id) ON DELETE RESTRICT,
  slug                  TEXT NOT NULL UNIQUE,
  name_en               TEXT NOT NULL,
  name_hi               TEXT NOT NULL DEFAULT '',
  description_en        TEXT NOT NULL DEFAULT '',
  description_hi        TEXT NOT NULL DEFAULT '',
  price_paise           INTEGER NOT NULL CHECK (price_paise >= 0),
  compare_at_price_paise INTEGER CHECK (compare_at_price_paise IS NULL OR compare_at_price_paise >= price_paise),
  image_url             TEXT NOT NULL DEFAULT '',
  food_type             TEXT NOT NULL DEFAULT 'veg' CHECK (food_type IN ('veg','non_veg','egg')),
  spice_level           INTEGER NOT NULL DEFAULT 1 CHECK (spice_level BETWEEN 0 AND 3),
  prep_time_minutes     INTEGER NOT NULL DEFAULT 20 CHECK (prep_time_minutes >= 0),
  is_available          INTEGER NOT NULL DEFAULT 1,
  is_featured           INTEGER NOT NULL DEFAULT 0,
  is_archived           INTEGER NOT NULL DEFAULT 0,
  is_combo              INTEGER NOT NULL DEFAULT 0,
  sort_order            INTEGER NOT NULL DEFAULT 0,
  is_demo               INTEGER NOT NULL DEFAULT 0,
  created_at            TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_menu_items_available ON menu_items(is_available, is_archived);

CREATE TABLE IF NOT EXISTS menu_item_images (
  id           TEXT PRIMARY KEY,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  url          TEXT NOT NULL,
  sort_order   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS menu_modifiers (
  id           TEXT PRIMARY KEY,
  menu_item_id TEXT REFERENCES menu_items(id) ON DELETE CASCADE,
  category_id  TEXT REFERENCES menu_categories(id) ON DELETE CASCADE,
  name_en      TEXT NOT NULL,
  name_hi      TEXT NOT NULL DEFAULT '',
  is_required  INTEGER NOT NULL DEFAULT 0,
  min_select   INTEGER NOT NULL DEFAULT 0,
  max_select   INTEGER NOT NULL DEFAULT 1,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  CHECK (menu_item_id IS NOT NULL OR category_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS modifier_options (
  id            TEXT PRIMARY KEY,
  modifier_id   TEXT NOT NULL REFERENCES menu_modifiers(id) ON DELETE CASCADE,
  name_en       TEXT NOT NULL,
  name_hi       TEXT NOT NULL DEFAULT '',
  price_paise   INTEGER NOT NULL DEFAULT 0 CHECK (price_paise >= 0),
  is_default    INTEGER NOT NULL DEFAULT 0,
  is_available  INTEGER NOT NULL DEFAULT 1,
  sort_order    INTEGER NOT NULL DEFAULT 0
);

-- --------------------------------------------------------- tables & delivery
CREATE TABLE IF NOT EXISTS dining_tables (
  id         TEXT PRIMARY KEY,
  label      TEXT NOT NULL UNIQUE,
  seats      INTEGER NOT NULL CHECK (seats > 0),
  zone       TEXT NOT NULL DEFAULT '',
  is_active  INTEGER NOT NULL DEFAULT 1,
  qr_token   TEXT NOT NULL UNIQUE,
  is_demo    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS delivery_zones (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  pincode_prefix TEXT NOT NULL DEFAULT '',
  charge_paise   INTEGER NOT NULL DEFAULT 0 CHECK (charge_paise >= 0),
  is_demo        INTEGER NOT NULL DEFAULT 0,
  min_order_paise INTEGER NOT NULL DEFAULT 0,
  eta_minutes    INTEGER NOT NULL DEFAULT 30,
  is_active      INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  label           TEXT NOT NULL DEFAULT 'Home',
  recipient_name  TEXT NOT NULL,
  phone           TEXT NOT NULL,
  line1           TEXT NOT NULL,
  line2           TEXT NOT NULL DEFAULT '',
  city            TEXT NOT NULL,
  pincode         TEXT NOT NULL,
  delivery_zone_id TEXT REFERENCES delivery_zones(id),
  is_default      INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON customer_addresses(user_id);

CREATE TABLE IF NOT EXISTS carts (
  id         TEXT PRIMARY KEY,
  user_id    TEXT UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cart_items (
  id           TEXT PRIMARY KEY,
  cart_id      TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  modifiers_json TEXT NOT NULL DEFAULT '[]',
  notes        TEXT NOT NULL DEFAULT '',
  UNIQUE (cart_id, menu_item_id, modifiers_json)
);

-- ------------------------------------------------------------------- orders
CREATE TABLE IF NOT EXISTS orders (
  id                  TEXT PRIMARY KEY,
  order_number        TEXT NOT NULL UNIQUE,
  tracking_token      TEXT NOT NULL UNIQUE,
  user_id             TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  customer_name       TEXT NOT NULL,
  customer_phone      TEXT NOT NULL,
  customer_email      TEXT NOT NULL DEFAULT '',
  fulfilment          TEXT NOT NULL CHECK (fulfilment IN ('delivery','pickup','dinein')),
  status              TEXT NOT NULL DEFAULT 'pending' CHECK (status IN
                        ('pending','confirmed','accepted','preparing','ready','out_for_delivery','completed','cancelled','refund_requested','refunded')),
  payment_status      TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN
                        ('unpaid','pending','paid','failed','refund_pending','refunded')),
  payment_method      TEXT NOT NULL CHECK (payment_method IN ('razorpay','cod','pay_at_restaurant','pay_at_pickup')),
  delivery_zone_id    TEXT REFERENCES delivery_zones(id),
  table_id            TEXT REFERENCES dining_tables(id),
  pickup_slot         TEXT,
  address_json        TEXT NOT NULL DEFAULT '{}',
  customer_notes      TEXT NOT NULL DEFAULT '',
  subtotal_paise      INTEGER NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise      INTEGER NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  tax_paise           INTEGER NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  service_charge_paise INTEGER NOT NULL DEFAULT 0 CHECK (service_charge_paise >= 0),
  delivery_fee_paise  INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_paise >= 0),
  packaging_paise     INTEGER NOT NULL DEFAULT 0 CHECK (packaging_paise >= 0),
  total_paise         INTEGER NOT NULL CHECK (total_paise >= 0),
  coupon_id           TEXT REFERENCES coupons(id) ON DELETE SET NULL,
  coupon_code         TEXT NOT NULL DEFAULT '',
  cancellation_reason TEXT NOT NULL DEFAULT '',
  source              TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web','qr','admin','phone')),
  placed_at           TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (fulfilment <> 'dinein' OR table_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_placed ON orders(placed_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id               TEXT PRIMARY KEY,
  order_id         TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id     TEXT REFERENCES menu_items(id) ON DELETE SET NULL,
  name_snapshot    TEXT NOT NULL,
  food_type        TEXT NOT NULL DEFAULT 'veg',
  unit_price_paise INTEGER NOT NULL CHECK (unit_price_paise >= 0),
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  line_total_paise INTEGER NOT NULL CHECK (line_total_paise >= 0),
  modifiers_json   TEXT NOT NULL DEFAULT '[]',
  notes            TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_status_history (
  id                TEXT PRIMARY KEY,
  order_id          TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status            TEXT NOT NULL,
  note              TEXT NOT NULL DEFAULT '',
  changed_by        TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history(order_id, created_at);

-- ----------------------------------------------------------------- payments
CREATE TABLE IF NOT EXISTS payments (
  id                  TEXT PRIMARY KEY,
  order_id            TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider            TEXT NOT NULL DEFAULT 'razorpay',
  provider_order_id   TEXT UNIQUE,
  provider_payment_id TEXT UNIQUE,
  amount_paise        INTEGER NOT NULL CHECK (amount_paise >= 0),
  status              TEXT NOT NULL DEFAULT 'created' CHECK (status IN
                        ('created','authorized','captured','failed','refunded','partially_refunded')),
  method              TEXT NOT NULL DEFAULT '',
  signature_verified  INTEGER NOT NULL DEFAULT 0,
  refunded_paise      INTEGER NOT NULL DEFAULT 0,
  raw_json            TEXT NOT NULL DEFAULT '{}',
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

CREATE TABLE IF NOT EXISTS payment_webhooks (
  id              TEXT PRIMARY KEY,
  provider        TEXT NOT NULL DEFAULT 'razorpay',
  event_id        TEXT NOT NULL UNIQUE,
  event_type      TEXT NOT NULL,
  signature_valid INTEGER NOT NULL DEFAULT 0,
  payload_json    TEXT NOT NULL,
  processed_at    TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------- reservations
CREATE TABLE IF NOT EXISTS reservations (
  id              TEXT PRIMARY KEY,
  reference       TEXT NOT NULL UNIQUE,
  user_id         TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  customer_name   TEXT NOT NULL,
  phone           TEXT NOT NULL,
  email           TEXT NOT NULL DEFAULT '',
  reserved_date   TEXT NOT NULL,
  reserved_time   TEXT NOT NULL,
  guests          INTEGER NOT NULL CHECK (guests > 0),
  special_requests TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN
                    ('pending','confirmed','rejected','cancelled','seated','completed','no_show')),
  table_id        TEXT REFERENCES dining_tables(id),
  staff_note      TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_reservations_slot ON reservations(reserved_date, reserved_time, status);
CREATE INDEX IF NOT EXISTS idx_reservations_phone ON reservations(phone);

CREATE TABLE IF NOT EXISTS reservation_tables (
  reservation_id TEXT NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  table_id       TEXT NOT NULL REFERENCES dining_tables(id) ON DELETE CASCADE,
  PRIMARY KEY (reservation_id, table_id)
);

CREATE TABLE IF NOT EXISTS reservation_status_history (
  id             TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  status         TEXT NOT NULL,
  note           TEXT NOT NULL DEFAULT '',
  changed_by     TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------------ coupons
CREATE TABLE IF NOT EXISTS coupons (
  id                    TEXT PRIMARY KEY,
  code                  TEXT NOT NULL UNIQUE,
  description_en        TEXT NOT NULL DEFAULT '',
  description_hi        TEXT NOT NULL DEFAULT '',
  discount_type         TEXT NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value        INTEGER NOT NULL CHECK (discount_value > 0),
  min_order_paise       INTEGER NOT NULL DEFAULT 0,
  max_discount_paise    INTEGER,
  starts_at             TEXT,
  expires_at            TEXT,
  usage_limit           INTEGER,
  usage_limit_per_phone INTEGER DEFAULT 1,
  used_count            INTEGER NOT NULL DEFAULT 0,
  applies_to            TEXT NOT NULL DEFAULT 'all' CHECK (applies_to IN ('all','delivery','pickup','dinein')),
  is_active             INTEGER NOT NULL DEFAULT 1,
  is_demo               INTEGER NOT NULL DEFAULT 0,
  created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id          TEXT PRIMARY KEY,
  coupon_id   TEXT NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  order_id    TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  phone       TEXT NOT NULL,
  amount_paise INTEGER NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_redemptions_coupon ON coupon_redemptions(coupon_id, phone);

-- ------------------------------------------------------- reviews and visuals
CREATE TABLE IF NOT EXISTS reviews (
  id            TEXT PRIMARY KEY,
  user_id       TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  order_id      TEXT REFERENCES orders(id) ON DELETE SET NULL,
  menu_item_id  TEXT REFERENCES menu_items(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       TEXT NOT NULL DEFAULT '',
  is_approved   INTEGER NOT NULL DEFAULT 0,
  is_demo       INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gallery_images (
  id         TEXT PRIMARY KEY,
  url        TEXT NOT NULL,
  caption_en TEXT NOT NULL DEFAULT '',
  caption_hi TEXT NOT NULL DEFAULT '',
  category   TEXT NOT NULL DEFAULT 'food' CHECK (category IN ('food','interior','grill','dining','other')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active  INTEGER NOT NULL DEFAULT 1,
  is_demo    INTEGER NOT NULL DEFAULT 1
);

-- ------------------------------------------------------------ notifications
CREATE TABLE IF NOT EXISTS notification_templates (
  key       TEXT NOT NULL,
  channel   TEXT NOT NULL CHECK (channel IN ('whatsapp','email')),
  subject   TEXT NOT NULL DEFAULT '',
  body_en   TEXT NOT NULL,
  body_hi   TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (key, channel)
);

CREATE TABLE IF NOT EXISTS notifications (
  id                     TEXT PRIMARY KEY,
  channel                TEXT NOT NULL CHECK (channel IN ('whatsapp','email')),
  template_key           TEXT NOT NULL,
  recipient              TEXT NOT NULL,
  order_id               TEXT REFERENCES orders(id) ON DELETE SET NULL,
  reservation_id         TEXT REFERENCES reservations(id) ON DELETE SET NULL,
  status                 TEXT NOT NULL DEFAULT 'queued' CHECK (status IN
                           ('queued','sent','failed','skipped_unconfigured','suppressed_demo')),
  provider_message_id    TEXT NOT NULL DEFAULT '',
  error                  TEXT NOT NULL DEFAULT '',
  attempts               INTEGER NOT NULL DEFAULT 0,
  created_at             TEXT NOT NULL DEFAULT (datetime('now')),
  sent_at                TEXT
);
CREATE INDEX IF NOT EXISTS idx_notifications_order ON notifications(order_id);

-- -------------------------------------------------------- staff and auditing
CREATE TABLE IF NOT EXISTS staff_assignments (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assignment_type TEXT NOT NULL CHECK (assignment_type IN ('shift_lead','delivery_rider','kitchen_line','front_desk')),
  is_active       INTEGER NOT NULL DEFAULT 1,
  note            TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id          TEXT PRIMARY KEY,
  actor_id    TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  actor_label TEXT NOT NULL DEFAULT '',
  action      TEXT NOT NULL,
  entity      TEXT NOT NULL,
  entity_id   TEXT NOT NULL DEFAULT '',
  meta_json   TEXT NOT NULL DEFAULT '{}',
  ip          TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

-- --------------------------------------------------- restaurant setup flags
CREATE TABLE IF NOT EXISTS setup_tasks (
  key         TEXT PRIMARY KEY,
  label_en    TEXT NOT NULL,
  label_hi    TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL DEFAULT 'general',
  is_done     INTEGER NOT NULL DEFAULT 0,
  is_required INTEGER NOT NULL DEFAULT 1,
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rate_limit_hits (
  id         TEXT PRIMARY KEY,
  bucket     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_rate_limit ON rate_limit_hits(bucket, created_at DESC);

CREATE TABLE IF NOT EXISTS contact_messages (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT NOT NULL DEFAULT '',
  subject    TEXT NOT NULL DEFAULT '',
  message    TEXT NOT NULL,
  is_read    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at DESC);
