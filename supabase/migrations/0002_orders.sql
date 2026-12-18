-- ============================================================================
-- Agnivaan Grill House — orders, payments, reservations and support tables
-- (Postgres translation of the same domain model as lib/db/schema.sql)
-- ============================================================================

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  tracking_token text not null unique,
  user_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null default '',
  fulfilment text not null check (fulfilment in ('delivery','pickup','dinein')),
  status text not null default 'pending' check (status in
    ('pending','confirmed','accepted','preparing','ready','out_for_delivery','completed','cancelled','refund_requested','refunded')),
  payment_status text not null default 'unpaid' check (payment_status in
    ('unpaid','pending','paid','failed','refund_pending','refunded')),
  payment_method text not null check (payment_method in ('razorpay','cod','pay_at_restaurant','pay_at_pickup')),
  delivery_zone_id uuid references public.delivery_zones (id),
  table_id uuid references public.dining_tables (id),
  pickup_slot text,
  address_json jsonb not null default '{}'::jsonb,
  customer_notes text not null default '',
  subtotal_paise integer not null check (subtotal_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  tax_paise integer not null default 0 check (tax_paise >= 0),
  service_charge_paise integer not null default 0 check (service_charge_paise >= 0),
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  packaging_paise integer not null default 0 check (packaging_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  coupon_id uuid,
  coupon_code text not null default '',
  cancellation_reason text not null default '',
  source text not null default 'web' check (source in ('web','qr','admin','phone')),
  placed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_dinein_table check (fulfilment <> 'dinein' or table_id is not null)
);
create index if not exists idx_orders_status on public.orders (status, placed_at desc);
create index if not exists idx_orders_user on public.orders (user_id, placed_at desc);
create index if not exists idx_orders_phone on public.orders (customer_phone);
create index if not exists idx_orders_placed on public.orders (placed_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  name_snapshot text not null,
  food_type text not null default 'veg',
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity > 0),
  line_total_paise integer not null check (line_total_paise >= 0),
  modifiers_json jsonb not null default '[]'::jsonb,
  notes text not null default ''
);
create index if not exists idx_order_items_order on public.order_items (order_id);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  note text not null default '',
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_order_history_order on public.order_status_history (order_id, created_at);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  amount_paise integer not null check (amount_paise >= 0),
  status text not null default 'created' check (status in
    ('created','authorized','captured','failed','refunded','partially_refunded')),
  method text not null default '',
  signature_verified boolean not null default false,
  refunded_paise integer not null default 0,
  raw_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_payments_order on public.payments (order_id);

create table if not exists public.payment_webhooks (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay',
  event_id text not null unique,
  event_type text not null,
  signature_valid boolean not null default false,
  payload_json jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text not null default '',
  reserved_date date not null,
  reserved_time time not null,
  guests integer not null check (guests > 0),
  special_requests text not null default '',
  status text not null default 'pending' check (status in
    ('pending','confirmed','rejected','cancelled','seated','completed','no_show')),
  table_id uuid references public.dining_tables (id),
  staff_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_reservations_slot on public.reservations (reserved_date, reserved_time, status);
create index if not exists idx_reservations_phone on public.reservations (phone);

create table if not exists public.reservation_tables (
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  table_id uuid not null references public.dining_tables (id) on delete cascade,
  primary key (reservation_id, table_id)
);

create table if not exists public.reservation_status_history (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  status text not null,
  note text not null default '',
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description_en text not null default '',
  description_hi text not null default '',
  discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_paise integer not null default 0,
  max_discount_paise integer,
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer,
  usage_limit_per_phone integer default 1,
  used_count integer not null default 0,
  applies_to text not null default 'all' check (applies_to in ('all','delivery','pickup','dinein')),
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  phone text not null,
  amount_paise integer not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_redemptions_coupon on public.coupon_redemptions (coupon_id, phone);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  is_approved boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  caption_en text not null default '',
  caption_hi text not null default '',
  category text not null default 'food' check (category in ('food','interior','grill','dining','other')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_demo boolean not null default true
);

create table if not exists public.notification_templates (
  key text not null,
  channel text not null check (channel in ('whatsapp','email')),
  subject text not null default '',
  body_en text not null,
  body_hi text not null default '',
  is_active boolean not null default true,
  primary key (key, channel)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('whatsapp','email')),
  template_key text not null,
  recipient text not null,
  order_id uuid references public.orders (id) on delete set null,
  reservation_id uuid references public.reservations (id) on delete set null,
  status text not null default 'queued' check (status in
    ('queued','sent','failed','skipped_unconfigured','suppressed_demo')),
  provider_message_id text not null default '',
  error text not null default '',
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists idx_notifications_order on public.notifications (order_id);

create table if not exists public.staff_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  assignment_type text not null check (assignment_type in ('shift_lead','delivery_rider','kitchen_line','front_desk')),
  is_active boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_label text not null default '',
  action text not null,
  entity text not null,
  entity_id text not null default '',
  meta_json jsonb not null default '{}'::jsonb,
  ip text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_created on public.audit_logs (created_at desc);

create table if not exists public.setup_tasks (
  key text primary key,
  label_en text not null,
  label_hi text not null default '',
  category text not null default 'general',
  is_done boolean not null default false,
  is_required boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text not null default '',
  subject text not null default '',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Keep updated_at honest without application code.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_menu_items_touch on public.menu_items;
create trigger trg_menu_items_touch before update on public.menu_items
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_orders_touch on public.orders;
create trigger trg_orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_reservations_touch on public.reservations;
create trigger trg_reservations_touch before update on public.reservations
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
