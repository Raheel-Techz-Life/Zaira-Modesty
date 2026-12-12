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
