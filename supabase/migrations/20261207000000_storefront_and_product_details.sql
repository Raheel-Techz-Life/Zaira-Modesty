alter table public.products
  add column if not exists color text not null default '',
  add column if not exists pattern text not null default '',
  add column if not exists fabric text not null default '',
  add column if not exists wear_instructions text not null default '',
  add column if not exists care_instructions text not null default '',
  add column if not exists image_url text not null default '',
  add column if not exists tags text[] not null default '{}';

create table if not exists public.storefront_content (
  id text primary key check (id = 'homepage'),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.storefront_content enable row level security;

drop policy if exists "public reads homepage content" on public.storefront_content;
create policy "public reads homepage content"
  on public.storefront_content for select
  using (id = 'homepage');

drop policy if exists "admins manage storefront content" on public.storefront_content;
create policy "admins manage storefront content"
  on public.storefront_content for all
  using (public.is_admin())
  with check (public.is_admin());

alter table public.reviews
  add column if not exists image_path text,
  alter column body set default '';

create unique index if not exists reviews_customer_product_image_unique
  on public.reviews(product_id, user_id)
  where user_id is not null and image_path is not null;
create index if not exists reviews_published_product_created_idx
  on public.reviews(product_id, created_at desc)
  where published = true and image_path is not null;

create or replace view public.customer_photo_reviews with (security_barrier = true) as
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

drop policy if exists "public reads published reviews" on public.reviews;
drop policy if exists "customers read own reviews" on public.reviews;
create policy "customers read own reviews" on public.reviews for select to authenticated
using (user_id = auth.uid());
drop policy if exists "customers submit image reviews" on public.reviews;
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

drop policy if exists "customers upload own review photos" on storage.objects;
create policy "customers upload own review photos" on storage.objects for insert to authenticated
with check (bucket_id = 'customer-review-images' and owner_id = auth.uid()::text);
drop policy if exists "customers read own review photos" on storage.objects;
create policy "customers read own review photos" on storage.objects for select to authenticated
using (bucket_id = 'customer-review-images' and owner_id = auth.uid()::text);
drop policy if exists "customers delete own unlinked review photos" on storage.objects;
create policy "customers delete own unlinked review photos" on storage.objects for delete to authenticated
using (
  bucket_id = 'customer-review-images'
  and owner_id = auth.uid()::text
  and not exists (select 1 from public.reviews r where r.image_path = name)
);
drop policy if exists "public reads approved review photos" on storage.objects;
create policy "public reads approved review photos" on storage.objects for select to anon, authenticated
using (
  bucket_id = 'customer-review-images'
  and exists (select 1 from public.customer_photo_reviews r where r.image_path = name)
);
drop policy if exists "admins read customer review photos" on storage.objects;
create policy "admins read customer review photos" on storage.objects for select to authenticated
using (bucket_id = 'customer-review-images' and public.is_admin());
