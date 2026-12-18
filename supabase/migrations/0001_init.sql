-- ============================================================================
-- Agnivaan Grill House — Supabase / PostgreSQL schema (0001)
-- ----------------------------------------------------------------------------
-- This is the production translation of lib/db/schema.sql. Money is stored in
-- paise (integers). Row Level Security is enabled in 0002_rls.sql.
--
-- Apply with the Supabase CLI:
--   supabase link --project-ref <ref>
--   supabase db push
-- or paste into the SQL editor in the Supabase dashboard.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- identities
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  phone text unique,
  full_name text not null,
  -- Only used by the bundled local runtime. Supabase Auth owns credentials in
  -- production, where this column stays null.
  password_hash text,
  email_verified_at timestamptz,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_contact_required check (email is not null or phone is not null)
);
create index if not exists idx_profiles_phone on public.profiles (phone);
create index if not exists idx_profiles_email on public.profiles (lower(email));

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner','manager','front_desk','kitchen','delivery','customer')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index if not exists idx_user_roles_role on public.user_roles (role);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------- restaurant identity
create table if not exists public.restaurant_settings (
  id integer primary key check (id = 1),
  legal_name text not null default '',
  brand_name text not null default 'Agnivaan Grill House',
  cuisine_label text not null default '',
  tagline_en text not null default '',
  tagline_hi text not null default '',
  hero_headline_en text not null default '',
  hero_headline_hi text not null default '',
  hero_sub_en text not null default '',
  hero_sub_hi text not null default '',
  about_en text not null default '',
  about_hi text not null default '',
  phone_primary text not null default '',
  phone_secondary text not null default '',
  whatsapp_number text not null default '',
  email text not null default '',
  address_line1 text not null default '',
  address_line2 text not null default '',
  city text not null default 'Giridih',
  state text not null default 'Jharkhand',
  pincode text not null default '',
  maps_url text not null default '',
  maps_embed_url text not null default '',
  latitude double precision,
  longitude double precision,
  instagram_url text not null default '',
  facebook_url text not null default '',
  google_review_url text not null default '',
  logo_url text not null default '',
  hero_image_url text not null default '',
  about_image_url text not null default '',
  currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  tax_percent numeric(5,2) not null default 0 check (tax_percent >= 0 and tax_percent <= 40),
  tax_label text not null default 'GST',
  service_charge_percent numeric(5,2) not null default 0 check (service_charge_percent >= 0 and service_charge_percent <= 20),
  packaging_charge_paise integer not null default 0 check (packaging_charge_paise >= 0),
  default_delivery_fee_paise integer not null default 0 check (default_delivery_fee_paise >= 0),
  min_order_paise integer not null default 0 check (min_order_paise >= 0),
  delivery_enabled boolean not null default false,
  pickup_enabled boolean not null default true,
  dinein_enabled boolean not null default false,
  cod_enabled boolean not null default false,
  online_payment_enabled boolean not null default false,
  is_accepting_orders boolean not null default true,
  reservation_enabled boolean not null default false,
  reservation_slot_minutes integer not null default 60,
  reservation_duration_minutes integer not null default 90,
  reservation_max_guests integer not null default 12,
  reservation_advance_days integer not null default 30,
  reservation_min_lead_minutes integer not null default 60,
  notify_email text not null default '',
  notify_whatsapp text not null default '',
  alert_on_new_order boolean not null default true,
  demo_mode boolean not null default true,
  setup_complete boolean not null default false,
  seo_title_en text not null default '',
  seo_title_hi text not null default '',
  seo_description_en text not null default '',
  seo_description_hi text not null default '',
  ga_measurement_id text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.business_hours (
  id uuid primary key default gen_random_uuid(),
  day_of_week integer not null check (day_of_week between 0 and 6) unique,
  open_time time,
  close_time time,
  is_closed boolean not null default true,
  constraint business_hours_times check (is_closed or (open_time is not null and close_time is not null))
);

create table if not exists public.closed_dates (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  reason text not null default ''
);

create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_hi text not null default '',
  body_en text not null default '',
  body_hi text not null default '',
  icon text not null default 'flame',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_demo boolean not null default false
);

create table if not exists public.policies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('privacy','terms','refund')),
  title_en text not null,
  title_hi text not null default '',
  body_en text not null,
  body_hi text not null default '',
  updated_at timestamptz not null default now()
);

-- --------------------------------------------------------------------- menu
create table if not exists public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_hi text not null default '',
  description_en text not null default '',
  description_hi text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories (id) on delete restrict,
  slug text not null unique,
  name_en text not null,
  name_hi text not null default '',
  description_en text not null default '',
  description_hi text not null default '',
  price_paise integer not null check (price_paise >= 0),
  compare_at_price_paise integer check (compare_at_price_paise is null or compare_at_price_paise >= price_paise),
  image_url text not null default '',
  food_type text not null default 'veg' check (food_type in ('veg','non_veg','egg')),
  spice_level integer not null default 1 check (spice_level between 0 and 3),
  prep_time_minutes integer not null default 20 check (prep_time_minutes >= 0),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  is_archived boolean not null default false,
  is_combo boolean not null default false,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_menu_items_category on public.menu_items (category_id, sort_order);
create index if not exists idx_menu_items_available on public.menu_items (is_available, is_archived);

create table if not exists public.menu_item_images (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  url text not null,
  sort_order integer not null default 0
);

create table if not exists public.menu_modifiers (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid references public.menu_items (id) on delete cascade,
  category_id uuid references public.menu_categories (id) on delete cascade,
  name_en text not null,
  name_hi text not null default '',
  is_required boolean not null default false,
  min_select integer not null default 0,
  max_select integer not null default 1,
  sort_order integer not null default 0,
  constraint menu_modifiers_owner check (menu_item_id is not null or category_id is not null)
);

create table if not exists public.modifier_options (
  id uuid primary key default gen_random_uuid(),
  modifier_id uuid not null references public.menu_modifiers (id) on delete cascade,
  name_en text not null,
  name_hi text not null default '',
  price_paise integer not null default 0 check (price_paise >= 0),
  is_default boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0
);

-- --------------------------------------------------------- tables & delivery
create table if not exists public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  seats integer not null check (seats > 0),
  zone text not null default '',
  is_active boolean not null default true,
  qr_token text not null unique,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pincode_prefix text not null default '',
  charge_paise integer not null default 0 check (charge_paise >= 0),
  is_demo boolean not null default false,
  min_order_paise integer not null default 0,
  eta_minutes integer not null default 30,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  line1 text not null,
  line2 text not null default '',
  city text not null,
  pincode text not null,
  delivery_zone_id uuid references public.delivery_zones (id),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_addresses_user on public.customer_addresses (user_id);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  quantity integer not null check (quantity > 0),
  modifiers_json jsonb not null default '[]'::jsonb,
  notes text not null default '',
  unique (cart_id, menu_item_id, modifiers_json)
);
