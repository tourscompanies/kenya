-- Preserve primary category and add supplementary choices atomically on the company row.
alter table public.companies add column additional_category_ids smallint[] not null default '{}'::smallint[];
alter table public.companies add column category_ids smallint[] generated always as (array_remove(array_prepend(category_id, additional_category_ids), null::smallint)) stored;
create index companies_category_ids_gin on public.companies using gin (category_ids);
create function public.validate_company_categories() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.additional_category_ids := array(select distinct x from unnest(new.additional_category_ids) x where x is distinct from new.category_id and x is not null order by x);
  if cardinality(new.additional_category_ids) > 99 then raise exception 'Too many categories' using errcode = '23514'; end if;
  -- Lock referenced category rows against concurrent deletion.
  perform id from public.categories where id = any(new.additional_category_ids) for key share;
  if exists (select 1 from unnest(new.additional_category_ids) x where not exists (select 1 from public.categories where id=x)) then
    raise exception 'Unknown company category' using errcode = '23503';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_company_categories() from public, anon, authenticated;
create trigger validate_company_categories before insert or update of category_id, additional_category_ids on public.companies for each row execute function public.validate_company_categories();
create function public.guard_company_category_delete() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.companies where category_ids @> array[old.id]) then
    raise exception 'Category is still used by a company' using errcode = '23503';
  end if;
  return old;
end;
$$;
revoke all on function public.guard_company_category_delete() from public, anon, authenticated;
create trigger guard_company_category_delete before delete on public.categories for each row execute function public.guard_company_category_delete();
CREATE OR REPLACE FUNCTION public.search_companies(q text DEFAULT NULL::text, cat text DEFAULT NULL::text, loc text DEFAULT NULL::text, near_lat double precision DEFAULT NULL::double precision, near_lng double precision DEFAULT NULL::double precision, radius_km integer DEFAULT NULL::integer, lim integer DEFAULT 24, off integer DEFAULT 0, county text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, slug text, name text, tagline text, description text, category text, category_slug text, location text, location_slug text, lat double precision, lng double precision, logo_url text, cover_url text, services text[], destinations text[], licence_verified boolean, featured boolean, is_sample boolean, distance_km double precision, rank real, total bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'extensions'
AS $function$
  with params as (
    select nullif(trim(q),'') as q,
      case when near_lat is not null and near_lng is not null
        then st_setsrid(st_makepoint(near_lng, near_lat),4326)::geography end as pt
  ), base as (
    select c.*, cat_.name as cat_name, cat_.slug as cat_slug, l.name as loc_name, l.slug as loc_slug,
      coalesce(c.geom, l.geom) as g, public.plan_level(c.id) as pl,
      case when p.q is null then 0::real
        else ts_rank(c.search, websearch_to_tsquery('english', p.q)) + similarity(c.name, p.q) end as r,
      case when p.pt is null then null else st_distance(coalesce(c.geom,l.geom), p.pt)/1000 end as dist
    from companies c
    cross join params p
    left join categories cat_ on cat_.id = case when cat is null then c.category_id else (select id from categories where slug = cat) end
    left join locations l on l.id = c.location_id
    left join counties co on co.id = l.county_id
    where c.status = 'approved'
      and (case when cat is null then (coalesce(cat_.slug, '') <> 'hotels-lodges' or exists (select 1 from categories other where other.id = any(c.category_ids) and other.slug <> 'hotels-lodges')) else cat_.id = any(c.category_ids) end)
      and (search_companies.county is null or co.slug = search_companies.county)
      and (loc is null or l.slug = loc or loc = any(select lower(replace(d,' ','-')) from unnest(c.destinations) d))
      and (p.q is null or c.search @@ websearch_to_tsquery('english', p.q)
           or similarity(c.name, p.q) > 0.2 or word_similarity(p.q, c.name || ' ' || coalesce(c.tagline,'') || ' ' || array_to_string(c.destinations,' ')) > 0.4)
      and (p.pt is null or radius_km is null or st_dwithin(coalesce(c.geom,l.geom), p.pt, radius_km*1000))
  )
  select b.id, b.slug, b.name, b.tagline, b.description, b.cat_name, b.cat_slug, b.loc_name, b.loc_slug,
    st_y(b.g::geometry), st_x(b.g::geometry), b.logo_url, b.cover_url, b.services, b.destinations,
    b.licence_verified, b.featured, b.is_sample, b.dist, b.r, count(*) over()
  from base b
  order by b.featured desc, b.pl desc, b.r desc, b.dist asc nulls last, b.name
  limit greatest(1, least(lim, 100)) offset greatest(off,0);
$function$
;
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
  order by public.plan_level(c.id) desc, c.featured desc, random()
  limit greatest(1, least(lim, 24));
$function$
;
