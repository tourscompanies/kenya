-- Directory search: full-text + trigram (typo-tolerant) + PostGIS distance. Runs as the caller, so RLS applies.
create or replace function public.search_companies(
  q text default null, cat text default null, loc text default null,
  near_lat double precision default null, near_lng double precision default null, radius_km int default null,
  lim int default 24, off int default 0)
returns table (
  id uuid, slug text, name text, tagline text, description text, category text, category_slug text, location text, location_slug text,
  lat double precision, lng double precision, logo_url text, cover_url text, services text[], destinations text[],
  licence_verified boolean, featured boolean, is_sample boolean, distance_km double precision, rank real, total bigint)
language sql stable security invoker set search_path = public, extensions as $$
  with params as (
    select nullif(trim(q),'') as q,
      case when near_lat is not null and near_lng is not null
        then st_setsrid(st_makepoint(near_lng, near_lat),4326)::geography end as pt
  ), base as (
    select c.*, cat_.name as cat_name, cat_.slug as cat_slug, l.name as loc_name, l.slug as loc_slug,
      coalesce(c.geom, l.geom) as g,
      case when p.q is null then 0::real
        else ts_rank(c.search, websearch_to_tsquery('english', p.q)) + similarity(c.name, p.q) end as r,
      case when p.pt is null then null else st_distance(coalesce(c.geom,l.geom), p.pt)/1000 end as dist
    from companies c
    cross join params p
    left join categories cat_ on cat_.id = c.category_id
    left join locations l on l.id = c.location_id
    where c.status = 'approved'
      and (cat is null or cat_.slug = cat)
      and (loc is null or l.slug = loc or loc = any(select lower(replace(d,' ','-')) from unnest(c.destinations) d))
      and (p.q is null or c.search @@ websearch_to_tsquery('english', p.q)
           or similarity(c.name, p.q) > 0.2 or word_similarity(p.q, c.name || ' ' || coalesce(c.tagline,'') || ' ' || array_to_string(c.destinations,' ')) > 0.4)
      and (p.pt is null or radius_km is null or st_dwithin(coalesce(c.geom,l.geom), p.pt, radius_km*1000))
  )
  select b.id, b.slug, b.name, b.tagline, b.description, b.cat_name, b.cat_slug, b.loc_name, b.loc_slug,
    st_y(b.g::geometry), st_x(b.g::geometry), b.logo_url, b.cover_url, b.services, b.destinations,
    b.licence_verified, b.featured, b.is_sample, b.dist, b.r, count(*) over()
  from base b
  order by b.featured desc, b.r desc, b.dist asc nulls last, b.name
  limit greatest(1, least(lim, 100)) offset greatest(off,0);
$$;

create or replace function public.search_packages(
  q text default null, loc text default null, style text default null,
  max_days int default null, max_price int default null, sort text default 'recommended',
  lim int default 24, off int default 0, company text default null)
returns table (
  id uuid, slug text, title text, summary text, destination text, travel_style text, duration_days int, duration_nights int,
  price_from int, currency text, cover_url text, inclusions text[], is_sample boolean,
  company_name text, company_slug text, next_departure date, rank real, total bigint)
language sql stable security invoker set search_path = public, extensions as $$
  with base as (
    select p.*, c.name as cname, c.slug as cslug,
      (select min(d.start_date) from departures d where d.package_id = p.id and d.start_date >= current_date and d.seats_left > 0) as nd,
      case when nullif(trim(q),'') is null then 0::real
        else ts_rank(p.search, websearch_to_tsquery('english', q)) + similarity(p.title, q) end as r
    from packages p
    join companies c on c.id = p.company_id and c.status = 'approved'
    left join locations l on l.id = p.location_id
    where p.status = 'published'
      and (company is null or c.slug = company)
      and (loc is null or l.slug = loc)
      and (style is null or lower(p.travel_style) = lower(style))
      and (max_days is null or p.duration_days <= max_days)
      and (max_price is null or p.price_from <= max_price)
      and (nullif(trim(q),'') is null or p.search @@ websearch_to_tsquery('english', q)
           or word_similarity(q, p.title || ' ' || coalesce(p.destination,'')) > 0.4)
  )
  select b.id, b.slug, b.title, b.summary, b.destination, b.travel_style, b.duration_days, b.duration_nights,
    b.price_from, b.currency, b.cover_url, b.inclusions, b.is_sample, b.cname, b.cslug, b.nd, b.r, count(*) over()
  from base b
  order by
    case when sort = 'price_asc' then b.price_from end asc nulls last,
    case when sort = 'price_desc' then b.price_from end desc nulls last,
    case when sort = 'duration' then b.duration_days end asc,
    b.r desc, b.created_at desc
  limit greatest(1, least(lim, 100)) offset greatest(off,0);
$$;

create or replace function public.company_coords(cid uuid)
returns table (lat double precision, lng double precision)
language sql stable security invoker set search_path = public, extensions as $$
  select st_y(coalesce(c.geom, l.geom)::geometry), st_x(coalesce(c.geom, l.geom)::geometry)
  from companies c left join locations l on l.id = c.location_id where c.id = cid;
$$;

create or replace function public.package_styles()
returns table (travel_style text, n bigint)
language sql stable security invoker set search_path = public as $$
  select p.travel_style, count(*) from packages p join companies c on c.id = p.company_id and c.status='approved'
  where p.status='published' and p.travel_style is not null group by 1 order by 2 desc, 1;
$$;

grant execute on function public.search_companies to anon, authenticated;
grant execute on function public.search_packages to anon, authenticated;
grant execute on function public.company_coords to anon, authenticated;
grant execute on function public.package_styles to anon, authenticated;

-- Storage: public media bucket; each user writes only inside a folder named after their user id
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media','media', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif','application/pdf'])
on conflict (id) do nothing;

create policy "media owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media owner update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
