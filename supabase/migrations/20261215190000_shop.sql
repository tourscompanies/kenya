-- Shop: travel gear sold by Tour Companies in Kenya. Products and categories are managed by staff with
-- "content.manage"; orders are created only through create_shop_order (prices always come from the database)
-- and handled by staff with "finance.view". Payment: Paystack online, or the order is finished on WhatsApp.

create table if not exists public.shop_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(name) between 2 and 80),
  description text check (description is null or char_length(description) <= 600),
  image_url text,
  sort int not null default 100,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  name text not null check (char_length(name) between 2 and 140),
  category_id uuid references public.shop_categories(id) on delete set null,
  brand text check (brand is null or char_length(brand) <= 60),
  short_description text check (short_description is null or char_length(short_description) <= 300),
  description text check (description is null or char_length(description) <= 20000),
  price int not null check (price >= 0),
  sale_price int check (sale_price is null or (sale_price > 0 and sale_price < price)),
  stock int check (stock is null or stock >= 0),
  image_url text,
  gallery text[] not null default '{}',
  specs jsonb not null default '{}'::jsonb check (jsonb_typeof(specs) = 'object'),
  features text[] not null default '{}',
  featured boolean not null default false,
  published boolean not null default false,
  sort int not null default 100,
  meta_title text check (meta_title is null or char_length(meta_title) <= 120),
  meta_description text check (meta_description is null or char_length(meta_description) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shop_products_cat on public.shop_products (category_id) where published;

create table if not exists public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  name text not null, phone text not null, email text,
  delivery_method text not null default 'delivery' check (delivery_method in ('delivery', 'pickup')),
  area text, address text, notes text,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  amount int not null check (amount >= 0),
  channel text not null check (channel in ('paystack', 'whatsapp')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'confirmed', 'dispatched', 'completed', 'cancelled')),
  staff_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shop_orders_created on public.shop_orders (created_at desc);

alter table public.shop_categories enable row level security;
alter table public.shop_products enable row level security;
alter table public.shop_orders enable row level security;

create policy "shop categories read" on public.shop_categories for select using (published or (select private.has_perm('content.manage')));
create policy "shop categories write" on public.shop_categories for all to authenticated using ((select private.has_perm('content.manage'))) with check ((select private.has_perm('content.manage')));
create policy "shop products read" on public.shop_products for select using (published or (select private.has_perm('content.manage')));
create policy "shop products write" on public.shop_products for all to authenticated using ((select private.has_perm('content.manage'))) with check ((select private.has_perm('content.manage')));
create policy "shop orders staff read" on public.shop_orders for select to authenticated using ((select private.has_perm('finance.view')) or user_id = (select auth.uid()));
create policy "shop orders staff update" on public.shop_orders for update to authenticated using ((select private.has_perm('finance.view'))) with check ((select private.has_perm('finance.view')));

-- private.touch_updated_at() already exists (it sets updated_at).
drop trigger if exists shop_products_touch on public.shop_products;
create trigger shop_products_touch before update on public.shop_products for each row execute function private.touch_updated_at();
drop trigger if exists shop_orders_touch on public.shop_orders;
create trigger shop_orders_touch before update on public.shop_orders for each row execute function private.touch_updated_at();

-- Creates an order from slugs and quantities. Prices, names and stock come from the database, never from the browser.
create or replace function public.create_shop_order(p_items jsonb, p_customer jsonb, p_channel text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  it jsonb; prod record; q int; lines jsonb := '[]'::jsonb; total int := 0; ref text;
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

  ref := 'TCK-SHOP-' || to_char(now() at time zone 'Africa/Nairobi', 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  insert into public.shop_orders (reference, user_id, name, phone, email, delivery_method, area, address, notes, items, amount, channel)
  values (ref, auth.uid(), c_name, c_phone, c_email, c_method, c_area,
          nullif(left(btrim(coalesce(p_customer->>'address', '')), 300), ''), nullif(left(btrim(coalesce(p_customer->>'notes', '')), 500), ''),
          lines, total, p_channel);
  return jsonb_build_object('reference', ref, 'amount', total, 'lines', lines, 'name', c_name, 'phone', c_phone, 'email', c_email,
    'delivery_method', c_method, 'area', c_area, 'address', p_customer->>'address', 'notes', p_customer->>'notes');
end $$;
revoke all on function public.create_shop_order(jsonb, jsonb, text) from public;
grant execute on function public.create_shop_order(jsonb, jsonb, text) to anon, authenticated;

-- What a shopper may see about an order after paying: status, amount and items only (no contact details).
create or replace function public.shop_order_summary(p_reference text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('reference', reference, 'amount', amount, 'status', status, 'channel', channel, 'items', items, 'delivery_method', delivery_method)
  from public.shop_orders where reference = p_reference and p_reference ~ '^TCK-SHOP-[0-9]{6}-[A-F0-9]{6}$';
$$;
revoke all on function public.shop_order_summary(text) from public;
grant execute on function public.shop_order_summary(text) to anon, authenticated;
