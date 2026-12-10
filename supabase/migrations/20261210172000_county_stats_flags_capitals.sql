drop function if exists public.county_stats(boolean);
create function public.county_stats(only_featured boolean default false)
returns table(id smallint, slug text, name text, description text, image_url text, featured boolean, flag_url text, capital text, code smallint,
  tours bigint, companies bigint, hotels bigint, vehicles bigint, experts bigint)
language sql stable set search_path to 'public' as $function$
  select c.id, c.slug, c.name, c.description, c.image_url, c.featured, c.flag_url, c.capital, c.id,
    (select count(*) from packages p join locations l on l.id = p.location_id join companies co on co.id = p.company_id
      where l.county_id = c.id and p.status = 'published' and co.status = 'approved'),
    (select count(*) from companies co join locations l on l.id = co.location_id where l.county_id = c.id and co.status = 'approved'),
    (select count(*) from hotels h join locations l on l.id = h.location_id join companies co on co.id = h.company_id
      where l.county_id = c.id and h.status = 'published' and co.status = 'approved'),
    (select count(*) from vehicles v join locations l on l.id = v.location_id join companies co on co.id = v.company_id
      where l.county_id = c.id and v.status = 'published' and co.status = 'approved'),
    (select count(*) from experts e where e.county_id = c.id and e.active)
  from counties c
  where not only_featured or c.featured
  order by c.featured desc, c.sort, c.name;
$function$;
grant execute on function public.county_stats(boolean) to anon, authenticated;
