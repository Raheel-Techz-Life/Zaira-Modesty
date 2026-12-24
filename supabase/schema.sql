create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique,
  active boolean not null default true, created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(), category_id uuid references public.categories(id),
  name text not null, slug text not null unique, description text not null default '',
  color text not null default '', pattern text not null default '', fabric text not null default '',
  wear_instructions text not null default '', care_instructions text not null default '',
  image_url text not null default '', tags text[] not null default '{}',
  price_paise integer not null check (price_paise >= 0), compare_at_paise integer check (compare_at_paise >= 0),
  active boolean not null default false, featured boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.storefront_content (
  id text primary key check (id = 'homepage'),
  content jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.product_images (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null, alt_text text not null default '', sort_order integer not null default 0
);
create table public.product_variants (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  sku text unique, option_name text not null, option_value text not null, stock integer not null default 0 check (stock >= 0),
  price_paise integer check (price_paise >= 0), active boolean not null default true
);
create table public.addresses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null, phone text not null, line1 text not null, line2 text, city text not null,
  state text not null, pincode char(6) not null, landmark text, created_at timestamptz not null default now()
);
create table public.shipping_rules (
  id uuid primary key default gen_random_uuid(), pincode char(6), state text, city text,
  prepaid_available boolean not null default true, cod_available boolean not null default false,
  shipping_fee_paise integer not null default 0 check (shipping_fee_paise >= 0),
  cod_fee_paise integer not null default 0 check (cod_fee_paise >= 0), active boolean not null default true
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), order_number text not null unique,
  user_id uuid references auth.users(id), status text not null default 'pending' check (status in ('pending','confirmed','packed','shipped','delivered','cancelled','refunded')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','failed','refunded','cod_due')),
  payment_method text, subtotal_paise integer not null, shipping_paise integer not null default 0,
  cod_fee_paise integer not null default 0, total_paise integer not null,
  address_snapshot jsonb not null, shiprocket_order_id text, tracking_url text,
  created_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id), variant_id uuid references public.product_variants(id),
  product_name text not null, variant_label text, unit_price_paise integer not null, quantity integer not null check (quantity > 0)
);
create table public.payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'razorpay', provider_order_id text unique, provider_payment_id text unique,
  signature_verified boolean not null default false, amount_paise integer not null, status text not null default 'created',
  created_at timestamptz not null default now()
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id), order_item_id uuid references public.order_items(id),
  rating smallint not null check (rating between 1 and 5), title text, body text not null default '',
  image_path text,
  verified_purchase boolean not null default false, published boolean not null default false,
  created_at timestamptz not null default now(), unique(order_item_id)
);
create unique index reviews_customer_product_image_unique
  on public.reviews(product_id, user_id)
  where user_id is not null and image_path is not null;
create index reviews_published_product_created_idx
  on public.reviews(product_id, created_at desc)
  where published = true and image_path is not null;

create view public.customer_photo_reviews with (security_barrier = true) as
  select id, product_id, rating, image_path, created_at
  from public.reviews
  where published = true and image_path is not null;
revoke all on public.reviews from anon;
grant select on public.reviews to authenticated;
revoke all on public.customer_photo_reviews from public;
grant select on public.customer_photo_reviews to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('customer-review-images', 'customer-review-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.storefront_content enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.addresses enable row level security;
alter table public.shipping_rules enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;

-- Public storefront can read only active catalogue and published reviews.
create policy "public reads active categories" on public.categories for select using (active = true);
create policy "public reads active products" on public.products for select using (active = true);
create policy "public reads homepage content" on public.storefront_content for select using (id = 'homepage');
create policy "public reads images for active products" on public.product_images for select using (exists(select 1 from public.products p where p.id=product_id and p.active=true));
create policy "public reads active variants" on public.product_variants for select using (active=true and exists(select 1 from public.products p where p.id=product_id and p.active=true));
-- Customer data and order/payment writes must go through trusted server routes using service role.
-- Never expose SUPABASE_SERVICE_ROLE_KEY to browser code.

-- Profile creation is automatic; users cannot self-assign admin privileges.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create policy "customers read own reviews" on public.reviews for select to authenticated using (user_id = auth.uid());
create policy "customers submit image reviews" on public.reviews for insert to authenticated
with check (
  user_id = auth.uid()
  and published = false
  and verified_purchase = false
  and order_item_id is null
  and title is null
  and body = ''
  and image_path like product_id::text || '/%'
  and exists (select 1 from public.products p where p.id = product_id and p.active = true)
  and exists (select 1 from storage.objects o where o.bucket_id = 'customer-review-images' and o.name = image_path and o.owner_id = auth.uid()::text)
);

create policy "customers upload own review photos" on storage.objects for insert to authenticated
with check (bucket_id = 'customer-review-images' and owner_id = auth.uid()::text);
create policy "customers read own review photos" on storage.objects for select to authenticated
using (bucket_id = 'customer-review-images' and owner_id = auth.uid()::text);
create policy "customers delete own unlinked review photos" on storage.objects for delete to authenticated
using (
  bucket_id = 'customer-review-images'
  and owner_id = auth.uid()::text
  and not exists (select 1 from public.reviews r where r.image_path = name)
);
create policy "public reads approved review photos" on storage.objects for select to anon, authenticated
using (
  bucket_id = 'customer-review-images'
  and exists (select 1 from public.customer_photo_reviews r where r.image_path = name)
);
create policy "admins read customer review photos" on storage.objects for select to authenticated
using (bucket_id = 'customer-review-images' and public.is_admin());
create policy "public reads product images" on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');
create policy "admins upload product images" on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and public.is_admin());
create policy "admins update product images" on storage.objects for update to authenticated
using (bucket_id = 'product-images' and public.is_admin())
with check (bucket_id = 'product-images' and public.is_admin());
create policy "admins delete product images" on storage.objects for delete to authenticated
using (bucket_id = 'product-images' and public.is_admin());

create policy "admins manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());
create policy "users read own profile" on public.profiles for select using (id = auth.uid());
create policy "admins manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage storefront content" on public.storefront_content for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage product images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage shipping rules" on public.shipping_rules for all using (public.is_admin()) with check (public.is_admin());
create policy "users read own addresses" on public.addresses for select using (user_id = auth.uid());
create policy "users manage own addresses" on public.addresses for insert with check (user_id = auth.uid());
create policy "users update own addresses" on public.addresses for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admins manage addresses" on public.addresses for all using (public.is_admin()) with check (public.is_admin());
create policy "users read own orders" on public.orders for select using (user_id = auth.uid());
create policy "admins manage orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());
create policy "users read own order items" on public.order_items for select using (exists(select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid()));
create policy "admins manage order items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());
create policy "users read own payments" on public.payments for select using (exists(select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid()));
create policy "admins manage payments" on public.payments for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage reviews" on public.reviews for all using (public.is_admin()) with check (public.is_admin());

-- ===== Accounts, hampers, galleries (also shipped as migration 20261212000000) =====
-- Customer accounts, gift hampers / accessories, product galleries and owner-managed delivery.
-- Safe to run more than once on an existing project.

-- 1. Richer customer profiles -------------------------------------------------
alter table public.profiles
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists avatar_url text,
  add column if not exists updated_at timestamptz not null default now();

-- Backfill from auth.users for accounts created before this migration.
insert into public.profiles (id, full_name, role)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'), 'customer'
from auth.users u
on conflict (id) do nothing;

update public.profiles p set
  email = coalesce(p.email, u.email),
  avatar_url = coalesce(p.avatar_url, u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture'),
  full_name = coalesce(p.full_name, u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
from auth.users u
where u.id = p.id;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Customers may edit only their own name, phone and photo. Never the role.
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url, updated_at) on public.profiles to authenticated;

-- 2. Saved addresses ----------------------------------------------------------
alter table public.addresses
  add column if not exists label text not null default 'Home',
  add column if not exists is_default boolean not null default false;

drop policy if exists "users delete own addresses" on public.addresses;
create policy "users delete own addresses" on public.addresses for delete to authenticated
  using (user_id = auth.uid());

-- 3. Product types: hijabs, accessories and gift hampers ----------------------
alter table public.products
  add column if not exists kind text not null default 'hijab',
  add column if not exists bundle_product_ids uuid[] not null default '{}',
  add column if not exists gallery text[] not null default '{}',
  add column if not exists in_stock boolean not null default true;

do $$ begin
  alter table public.products add constraint products_kind_check check (kind in ('hijab', 'accessory', 'hamper'));
exception when duplicate_object then null; end $$;

-- 4. Order tracking ----------------------------------------------------------
alter table public.orders
  add column if not exists updated_at timestamptz not null default now();
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);

-- Birthday and gender on customer profiles. Safe to run more than once.
alter table public.profiles add column if not exists date_of_birth date;
alter table public.profiles add column if not exists gender text;
alter table public.profiles drop constraint if exists profiles_gender_check;
alter table public.profiles add constraint profiles_gender_check check (gender is null or gender in ('female', 'male', 'other'));

-- Customers may edit only their own personal fields — never role.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url, date_of_birth, gender, updated_at) on public.profiles to authenticated;

-- Last line of defence: the database itself refuses negative or zero money amounts and quantities.
-- NOT VALID = enforced for every new or changed row, without failing on any old rows. Safe to run more than once.
do $$
declare
  rule record;
begin
  for rule in select * from (values
    ('products',    'products_price_positive',        'price_paise > 0'),
    ('products',    'products_compare_at_positive',   'compare_at_paise is null or compare_at_paise > price_paise'),
    ('orders',      'orders_subtotal_positive',       'subtotal_paise > 0'),
    ('orders',      'orders_shipping_non_negative',   'shipping_paise >= 0'),
    ('orders',      'orders_cod_fee_non_negative',    'cod_fee_paise >= 0'),
    ('orders',      'orders_total_positive',          'total_paise > 0 and total_paise = subtotal_paise + shipping_paise + cod_fee_paise'),
    ('order_items', 'order_items_unit_price_positive','unit_price_paise > 0'),
    ('order_items', 'order_items_quantity_range',     'quantity between 1 and 10'),
    ('payments',    'payments_amount_positive',       'amount_paise > 0')
  ) as t(tbl, name, expr)
  loop
    if not exists (select 1 from pg_constraint where conname = rule.name) then
      execute format('alter table public.%I add constraint %I check (%s) not valid', rule.tbl, rule.name, rule.expr);
    end if;
  end loop;
end $$;
-- Zaira Modesty is an abaya store: add the 'abaya' product type and per-product sizes.
-- Safe to run more than once.

alter table public.products add column if not exists kind text not null default 'abaya';
alter table public.products drop constraint if exists products_kind_check;
alter table public.products add constraint products_kind_check
  check (kind in ('abaya', 'hijab', 'accessory', 'hamper'));
alter table public.products alter column kind set default 'abaya';

-- Sizes the customer must pick from (e.g. 52,54,56 or S,M,L). Empty = free size.
alter table public.products add column if not exists sizes text[] not null default '{}';
alter table public.products drop constraint if exists products_sizes_check;
alter table public.products add constraint products_sizes_check
  check (cardinality(sizes) <= 12);

-- The chosen size is stored on each order line in the existing variant_label column.
comment on column public.order_items.variant_label is 'Size chosen by the customer, if the product has sizes.';
