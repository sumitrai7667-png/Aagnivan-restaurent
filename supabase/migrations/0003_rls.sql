-- ============================================================================
-- Agnivaan Grill House — Row Level Security (0003)
-- ----------------------------------------------------------------------------
-- Principle: the public site reads only what it needs, a customer sees only
-- their own rows, and staff capabilities are decided by a database function that
-- reads the caller's roles — never by anything the client sends.
--
-- Writes for orders/reservations/payments run through the Next.js server routes
-- using the service-role key (which bypasses RLS). That is deliberate: pricing,
-- coupon redemption and seat capacity must be validated in one transaction on
-- the server, never by a client-side insert.
-- ============================================================================

-- ------------------------------------------------------------- role helpers
create or replace function public.current_roles()
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(r.role), array[]::text[])
  from public.user_roles r
  join public.profiles p on p.id = r.user_id
  where r.user_id = auth.uid() and p.is_active;
$$;

create or replace function public.has_staff_role()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_roles() && array['owner','manager','front_desk','kitchen','delivery']::text[];
$$;

create or replace function public.has_role(required text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select required = any(public.current_roles());
$$;

-- ------------------------------------------------------------- enable RLS
alter table public.profiles                    enable row level security;
alter table public.user_roles                  enable row level security;
alter table public.sessions                    enable row level security;
alter table public.restaurant_settings         enable row level security;
alter table public.business_hours              enable row level security;
alter table public.closed_dates                enable row level security;
alter table public.highlights                  enable row level security;
alter table public.policies                    enable row level security;
alter table public.menu_categories             enable row level security;
alter table public.menu_items                  enable row level security;
alter table public.menu_item_images            enable row level security;
alter table public.menu_modifiers              enable row level security;
alter table public.modifier_options            enable row level security;
alter table public.dining_tables               enable row level security;
alter table public.delivery_zones              enable row level security;
alter table public.customer_addresses          enable row level security;
alter table public.carts                       enable row level security;
alter table public.cart_items                  enable row level security;
alter table public.orders                      enable row level security;
alter table public.order_items                 enable row level security;
alter table public.order_status_history        enable row level security;
alter table public.payments                    enable row level security;
alter table public.payment_webhooks            enable row level security;
alter table public.reservations                enable row level security;
alter table public.reservation_tables          enable row level security;
alter table public.reservation_status_history  enable row level security;
alter table public.coupons                     enable row level security;
alter table public.coupon_redemptions          enable row level security;
alter table public.reviews                     enable row level security;
alter table public.gallery_images              enable row level security;
alter table public.notification_templates      enable row level security;
alter table public.notifications               enable row level security;
alter table public.staff_assignments           enable row level security;
alter table public.audit_logs                  enable row level security;
alter table public.setup_tasks                 enable row level security;
alter table public.contact_messages            enable row level security;

-- ------------------------------------------------------------ public reads
create policy settings_public_read on public.restaurant_settings for select using (true);
create policy hours_public_read on public.business_hours for select using (true);
create policy closed_dates_public_read on public.closed_dates for select using (true);
create policy highlights_public_read on public.highlights for select using (is_active);
create policy policies_public_read on public.policies for select using (true);
create policy categories_public_read on public.menu_categories for select using (is_active);
create policy menu_public_read on public.menu_items for select using (not is_archived and is_available);
create policy menu_images_public_read on public.menu_item_images for select using (true);
create policy modifiers_public_read on public.menu_modifiers for select using (true);
create policy modifier_options_public_read on public.modifier_options for select using (true);
create policy gallery_public_read on public.gallery_images for select using (is_active);
create policy reviews_public_read on public.reviews for select using (is_approved);
create policy zones_public_read on public.delivery_zones for select using (is_active);
create policy coupons_public_read on public.coupons for select using (is_active);

-- Dining tables: the label/seats are not secret, but only active ones are shown.
create policy tables_public_read on public.dining_tables for select using (is_active);

-- ---------------------------------------------------------------- customers
create policy profiles_self_read on public.profiles for select using (id = auth.uid());
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy roles_self_read on public.user_roles for select using (user_id = auth.uid());

create policy addresses_owner_all on public.customer_addresses
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy carts_owner_all on public.carts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy cart_items_owner_all on public.cart_items
  for all using (exists (select 1 from public.carts c where c.id = cart_items.cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_items.cart_id and c.user_id = auth.uid()));

create policy orders_owner_read on public.orders
  for select using (user_id = auth.uid() or (user_id is null and customer_phone = coalesce(auth.jwt() ->> 'phone', '')));

create policy order_items_owner_read on public.order_items
  for select using (exists (select 1 from public.orders o where o.id = order_items.order_id and o.user_id = auth.uid()));

create policy order_history_owner_read on public.order_status_history
  for select using (exists (select 1 from public.orders o where o.id = order_status_history.order_id and o.user_id = auth.uid()));

create policy reservations_owner_read on public.reservations
  for select using (user_id = auth.uid());
create policy reservation_tables_owner_read on public.reservation_tables
  for select using (exists (select 1 from public.reservations r where r.id = reservation_tables.reservation_id and r.user_id = auth.uid()));

create policy reviews_owner_insert on public.reviews
  for insert with check (user_id = auth.uid() and is_approved = false);

-- ------------------------------------------------------------------- staff
create policy profiles_staff_read on public.profiles for select using (public.has_staff_role());
create policy profiles_staff_update on public.profiles for update using (public.has_role('owner') or public.has_role('manager'));
create policy roles_staff_read on public.user_roles for select using (public.has_staff_role());
create policy roles_owner_manage on public.user_roles for all using (public.has_role('owner')) with check (public.has_role('owner'));

create policy menu_staff_write on public.menu_items for all using (public.has_role('owner') or public.has_role('manager') or public.has_role('kitchen'))
  with check (public.has_role('owner') or public.has_role('manager') or public.has_role('kitchen'));
create policy categories_staff_write on public.menu_categories for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));
create policy menu_images_staff_write on public.menu_item_images for all using (public.has_staff_role()) with check (public.has_staff_role());
create policy modifiers_staff_write on public.menu_modifiers for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));
create policy modifier_options_staff_write on public.modifier_options for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));

create policy settings_staff_update on public.restaurant_settings for update using (public.has_role('owner')) with check (public.has_role('owner'));
create policy hours_staff_manage on public.business_hours for all using (public.has_role('owner')) with check (public.has_role('owner'));
create policy closed_dates_staff_manage on public.closed_dates for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));
create policy highlights_staff_manage on public.highlights for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));
create policy policies_staff_manage on public.policies for all using (public.has_role('owner')) with check (public.has_role('owner'));
create policy gallery_staff_manage on public.gallery_images for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));

create policy tables_staff_read on public.dining_tables for select using (public.has_staff_role());
create policy tables_staff_manage on public.dining_tables for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));

create policy zones_staff_manage on public.delivery_zones for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));

create policy orders_staff_read on public.orders for select using (public.has_staff_role());
create policy orders_staff_update on public.orders for update using (public.has_role('owner') or public.has_role('manager') or public.has_role('front_desk') or public.has_role('kitchen') or public.has_role('delivery'))
  with check (true);
create policy order_items_staff_read on public.order_items for select using (public.has_staff_role());
create policy order_history_staff_read on public.order_status_history for select using (public.has_staff_role());

create policy reservations_staff_all on public.reservations for all
  using (public.has_role('owner') or public.has_role('manager') or public.has_role('front_desk'))
  with check (public.has_role('owner') or public.has_role('manager') or public.has_role('front_desk'));
create policy reservation_tables_staff_read on public.reservation_tables for select using (public.has_staff_role());
create policy reservation_history_staff_read on public.reservation_status_history for select using (public.has_staff_role());

create policy payments_staff_read on public.payments for select using (public.has_staff_role());
create policy redemptions_staff_read on public.coupon_redemptions for select using (public.has_staff_role());
create policy coupons_staff_manage on public.coupons for all using (public.has_role('owner') or public.has_role('manager'))
  with check (public.has_role('owner') or public.has_role('manager'));

create policy notifications_staff_read on public.notifications for select using (public.has_staff_role());
create policy templates_staff_read on public.notification_templates for select using (public.has_staff_role());
create policy audit_owner_read on public.audit_logs for select using (public.has_role('owner'));
create policy setup_staff_read on public.setup_tasks for select using (public.has_staff_role());
create policy setup_owner_write on public.setup_tasks for update using (public.has_role('owner')) with check (public.has_role('owner'));
create policy contact_staff_read on public.contact_messages for select using (public.has_staff_role());
create policy staff_assignments_owner on public.staff_assignments for all using (public.has_role('owner')) with check (public.has_role('owner'));

-- Contact messages are written by the server (service role); the public has no
-- direct insert policy on purpose so spam filtering can run in the route.
