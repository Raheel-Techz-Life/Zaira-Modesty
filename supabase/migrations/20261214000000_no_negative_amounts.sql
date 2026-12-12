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
