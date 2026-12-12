create table public.company_display_orders (
  kind text not null check (kind in ('featured','top100')),
  board text not null check (board = 'overall' or board ~ '^(category|county):[a-z0-9-]+$'),
  company_ids uuid[] not null check (cardinality(company_ids) <= 100 and array_position(company_ids,null::uuid) is null),
  primary key (kind, board)
);
alter table public.company_display_orders enable row level security;
grant select on public.company_display_orders to anon, authenticated;
grant insert, update, delete on public.company_display_orders to authenticated;
create policy "Public display order" on public.company_display_orders for select to anon, authenticated using (true);
create policy "Staff manage display order" on public.company_display_orders for all to authenticated
  using (exists (select 1 from public.my_permissions() where permission='listings.feature'))
  with check (exists (select 1 from public.my_permissions() where permission='listings.feature'));
CREATE OR REPLACE FUNCTION public.featured_members(min_level integer DEFAULT 3, county_slug text DEFAULT NULL::text, lim integer DEFAULT 8, cat_slug text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, slug text, name text, tagline text, logo_url text, cover_url text, category text, location text, plan_level integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  -- Paid or complimentary plan at min_level or above, or picked as Featured by staff
  select c.id, c.slug, c.name, c.tagline, c.logo_url, c.cover_url, cat.name, l.name, public.plan_level(c.id)
  from public.companies c
  left join public.categories cat on cat.id = case when cat_slug is null then c.category_id else (select id from public.categories where slug = cat_slug) end
  left join public.locations l on l.id = c.location_id
  left join public.counties co on co.id = l.county_id
  where c.status = 'approved' and (public.plan_level(c.id) >= min_level or c.featured)
    and (county_slug is null or co.slug = county_slug)
    and (cat_slug is null or cat.id = any(c.category_ids))
  order by array_position((select o.company_ids from public.company_display_orders o where o.kind='featured' and o.board=case when cat_slug is not null then 'category:'||cat_slug when county_slug is not null then 'county:'||county_slug else 'overall' end), c.id) asc nulls last,
    public.plan_level(c.id) desc, c.featured desc, c.name, c.id
  limit greatest(1, least(lim, 24));
$function$
;
-- Admin candidate list; existing approved-company RLS remains in effect.
create function public.company_order_candidates(p_kind text, p_board text)
returns table(id uuid, name text, slug text, logo_url text)
language sql stable security invoker set search_path = '' as $$
  select c.id,c.name,c.slug,c.logo_url
  from public.companies c
  left join public.locations l on l.id=c.location_id
  left join public.counties co on co.id=l.county_id
  where c.status='approved'
    and (p_board='overall' or (p_board like 'category:%' and exists(select 1 from public.categories ca where ca.slug=split_part(p_board,':',2) and ca.id=any(c.category_ids))) or (p_board like 'county:%' and co.slug=split_part(p_board,':',2)))
    and (p_kind='top100' or (p_kind='featured' and (c.featured or public.plan_level(c.id)>=case when p_board='overall' then 3 else 2 end)))
  order by c.name,c.id;
$$;
revoke all on function public.company_order_candidates(text,text) from public, anon;
grant execute on function public.company_order_candidates(text,text) to authenticated;

create function public.editorial_top100(p_board text)
returns table(id uuid, name text, slug text, logo_url text, place bigint)
language sql stable security invoker set search_path = '' as $$
  select c.id,c.name,c.slug,c.logo_url,row_number() over(order by x.ord)
  from public.company_display_orders o
  cross join lateral unnest(o.company_ids) with ordinality x(id,ord)
  join public.companies c on c.id=x.id and c.status='approved'
  left join public.locations l on l.id=c.location_id
  left join public.counties co on co.id=l.county_id
  where o.kind='top100' and o.board=p_board
    and (p_board='overall' or (p_board like 'category:%' and exists(select 1 from public.categories ca where ca.slug=split_part(p_board,':',2) and ca.id=any(c.category_ids))) or (p_board like 'county:%' and co.slug=split_part(p_board,':',2)))
  order by x.ord;
$$;
grant execute on function public.editorial_top100(text) to anon, authenticated;
