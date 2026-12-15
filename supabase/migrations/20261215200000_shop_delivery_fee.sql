-- Shop delivery fee: KSh 400 for delivery in Kenya, free from KSh 10,000 of items, pickup free.
-- The order amount now includes delivery, so Paystack charges the full total.
alter table public.shop_orders add column if not exists delivery_fee int not null default 0 check (delivery_fee >= 0);

create or replace function public.create_shop_order(p_items jsonb, p_customer jsonb, p_channel text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  it jsonb; prod record; q int; lines jsonb := '[]'::jsonb; total int := 0; fee int := 0; ref text;
  c_name text := btrim(coalesce(p_customer->>'name', ''));
  c_phone text := regexp_replace(coalesce(p_customer->>'phone', ''), '[^0-9]', '', 'g');
  c_email text := nullif(btrim(coalesce(p_customer->>'email', '')), '');
  c_method text := case when p_customer->>'delivery_method' = 'pickup' then 'pickup' else 'delivery' end;
  c_area text := nullif(btrim(coalesce(p_customer->>'area', '')), '');
begin
  if p_channel not in ('paystack', 'whatsapp') then raise exception 'Invalid checkout'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your cart is empty.'; end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'Too many items in one order.'; end if;
  if char_length(c_name) < 2 or char_length(c_name) > 80 then raise exception 'Enter your full name.'; end if;
  if c_phone ~ '^0[17][0-9]{8}$' then c_phone := '254' || substr(c_phone, 2);
  elsif c_phone ~ '^[17][0-9]{8}$' then c_phone := '254' || c_phone; end if;
  if c_phone !~ '^254[17][0-9]{8}$' then raise exception 'Enter a Kenyan phone number, for example 0712 345 678.'; end if;
  if c_email is not null and (c_email !~ '^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$' or char_length(c_email) > 120) then raise exception 'Check your email address.'; end if;
  if c_method = 'delivery' and (c_area is null or char_length(c_area) < 2) then raise exception 'Enter your town or area.'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    q := greatest(1, least(99, coalesce((it->>'qty')::int, 1)));
    select id, slug, name, coalesce(sale_price, price) as unit, stock into prod
      from public.shop_products where slug = it->>'slug' and published;
    if not found then raise exception 'An item in your cart is no longer available. Please refresh your cart.'; end if;
    if prod.unit <= 0 then continue; end if;
    if prod.stock is not null and q > prod.stock then
      raise exception '% has only % left in stock.', prod.name, prod.stock;
    end if;
    lines := lines || jsonb_build_object('slug', prod.slug, 'name', prod.name, 'unit', prod.unit, 'qty', q);
    total := total + prod.unit * q;
  end loop;
  if jsonb_array_length(lines) = 0 then raise exception 'Your cart has no items with a price.'; end if;
  -- Delivery anywhere in Kenya: KSh 400, free when the items come to KSh 10,000 or more. Pickup is free.
  if c_method = 'delivery' and total < 10000 then fee := 400; end if;

  ref := 'TCK-SHOP-' || to_char(now() at time zone 'Africa/Nairobi', 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  insert into public.shop_orders (reference, user_id, name, phone, email, delivery_method, area, address, notes, items, delivery_fee, amount, channel)
  values (ref, auth.uid(), c_name, c_phone, c_email, c_method, c_area,
          nullif(left(btrim(coalesce(p_customer->>'address', '')), 300), ''), nullif(left(btrim(coalesce(p_customer->>'notes', '')), 500), ''),
          lines, fee, total + fee, p_channel);
  return jsonb_build_object('reference', ref, 'amount', total + fee, 'items_total', total, 'delivery_fee', fee, 'lines', lines, 'name', c_name, 'phone', c_phone, 'email', c_email,
    'delivery_method', c_method, 'area', c_area, 'address', p_customer->>'address', 'notes', p_customer->>'notes');
end $$;
revoke all on function public.create_shop_order(jsonb, jsonb, text) from public;
grant execute on function public.create_shop_order(jsonb, jsonb, text) to anon, authenticated;

create or replace function public.shop_order_summary(p_reference text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('reference', reference, 'amount', amount, 'delivery_fee', delivery_fee, 'status', status, 'channel', channel, 'items', items, 'delivery_method', delivery_method)
  from public.shop_orders where reference = p_reference and p_reference ~ '^TCK-SHOP-[0-9]{6}-[A-F0-9]{6}$';
$$;
