create or replace function public.company_listing_stats(cid uuid, from_day date, to_day date)
returns table(kind text, id uuid, title text, views bigint, clicks bigint)
language sql stable security definer set search_path = '' as $$
  with e as (
    select * from public.analytics_events
    where company_id = cid and day between from_day and to_day
      and (private.owns_company(cid) or private.has_perm('analytics.view'))
  )
  select 'package', p.id, p.title, count(*) filter (where e.event = 'package_view'), count(*) filter (where e.event like '%\_click')
    from e join public.packages p on p.id = e.package_id group by p.id, p.title
  union all
  select 'hotel', h.id, h.name, count(*) filter (where e.event = 'hotel_view'), count(*) filter (where e.event like '%\_click')
    from e join public.hotels h on h.id = e.hotel_id group by h.id, h.name
  union all
  select 'vehicle', v.id, v.name, count(*) filter (where e.event = 'vehicle_view'), count(*) filter (where e.event like '%\_click')
    from e join public.vehicles v on v.id = e.vehicle_id group by v.id, v.name
  order by 4 desc
  limit 20;
$$;
revoke execute on function public.company_listing_stats(uuid, date, date) from anon;
grant execute on function public.company_listing_stats(uuid, date, date) to authenticated;
