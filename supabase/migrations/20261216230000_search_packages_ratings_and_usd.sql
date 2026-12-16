-- search_packages: return the partner (Viator) rating, and compare prices in shillings
-- (US dollar tours at about KSh 130 per dollar) for price sorting and the max-price filter.
drop function if exists public.search_packages(text,text,text,integer,integer,text,integer,integer,text,text,boolean);
create function public.search_packages(q text DEFAULT NULL::text, loc text DEFAULT NULL::text, style text DEFAULT NULL::text, max_days integer DEFAULT NULL::integer, max_price integer DEFAULT NULL::integer, sort text DEFAULT 'recommended'::text, lim integer DEFAULT 24, off integer DEFAULT 0, company text DEFAULT NULL::text, county text DEFAULT NULL::text, only_featured boolean DEFAULT false)
 RETURNS TABLE(id uuid, slug text, title text, summary text, destination text, travel_style text, duration_days integer, duration_nights integer, price_from integer, currency text, cover_url text, inclusions text[], is_sample boolean, company_name text, company_slug text, next_departure date, rank real, total bigint, featured boolean, external_rating numeric, external_reviews integer)
 LANGUAGE sql STABLE SET search_path TO 'public', 'extensions'
AS $function$
  with base as (
    select p.*, c.name as cname, c.slug as cslug,
      (select min(d.start_date) from departures d where d.package_id = p.id and d.start_date >= current_date and d.seats_left > 0) as nd,
      case when nullif(trim(q),'') is null then 0::real
        else ts_rank(p.search, websearch_to_tsquery('english', q)) + similarity(p.title, q) end as r,
      case when p.currency = 'USD' then p.price_from * 130 else p.price_from end as kes
    from packages p
    join companies c on c.id = p.company_id and c.status = 'approved'
    left join locations l on l.id = p.location_id
    left join counties co on co.id = l.county_id
    where p.status = 'published'
      and (search_packages.company is null or c.slug = search_packages.company)
      and (loc is null or l.slug = loc)
      and (search_packages.county is null or co.slug = search_packages.county)
      and (not only_featured or p.featured)
      and (style is null or lower(p.travel_style) = lower(style))
      and (max_days is null or p.duration_days <= max_days)
      and (max_price is null or (case when p.currency = 'USD' then p.price_from * 130 else p.price_from end) <= max_price)
      and (nullif(trim(q),'') is null or p.search @@ websearch_to_tsquery('english', q)
           or word_similarity(q, p.title || ' ' || coalesce(p.destination,'')) > 0.4)
  )
  select b.id, b.slug, b.title, b.summary, b.destination, b.travel_style, b.duration_days, b.duration_nights,
    b.price_from, b.currency, b.cover_url, b.inclusions, b.is_sample, b.cname, b.cslug, b.nd, b.r, count(*) over(), b.featured,
    b.external_rating, b.external_reviews
  from base b
  order by
    case when sort = 'price_asc' then b.kes end asc nulls last,
    case when sort = 'price_desc' then b.kes end desc nulls last,
    case when sort = 'duration' then b.duration_days end asc,
    b.featured desc, b.r desc, b.created_at desc
  limit greatest(1, least(lim, 100)) offset greatest(off,0);
$function$;
grant execute on function public.search_packages(text,text,text,integer,integer,text,integer,integer,text,text,boolean) to anon, authenticated, service_role;
