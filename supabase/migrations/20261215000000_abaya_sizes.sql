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
