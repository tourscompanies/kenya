-- rank_board gains p_since so the Top 100 page can show today's bids.
drop function if exists public.rank_board(text, text, integer, integer);
create function public.rank_board(p_scope text default 'overall', p_slug text default null, lim integer default 50, off integer default 0, p_since timestamptz default null)
returns table(place bigint, company_id uuid, name text, slug text, tagline text, logo_url text, category text, location text, is_sample boolean, amount bigint, claims bigint, last_claim timestamptz, total bigint)
language sql stable set search_path to 'public' as $function$
  with t as (
    select rc.company_id, sum(rc.amount)::bigint as amt, count(*) as n, max(rc.confirmed_at) as last
    from rank_claims rc
    where rc.status = 'active' and rc.scope = p_scope and (p_scope = 'overall' or rc.scope_slug = p_slug)
      and (p_since is null or rc.confirmed_at >= p_since)
    group by rc.company_id
  )
  select row_number() over (order by t.amt desc, t.last asc), c.id, c.name, c.slug, c.tagline, c.logo_url,
    cat.name, l.name, c.is_sample, t.amt, t.n, t.last, count(*) over ()
  from t
  join companies c on c.id = t.company_id and c.status = 'approved'
  left join categories cat on cat.id = c.category_id
  left join locations l on l.id = c.location_id
  order by t.amt desc, t.last asc
  limit greatest(1, least(lim, 100)) offset greatest(off, 0);
$function$;
grant execute on function public.rank_board(text, text, integer, integer, timestamptz) to anon, authenticated;
