-- Downloadable itineraries: a PDF template per package, a log of who downloaded what,
-- admin reports, and a search for the public Itineraries page.

-- 1. Template a company picks for its package's PDF itinerary.
alter table public.packages
  add column if not exists itinerary_template text not null default 'safari';
do $$ begin
  alter table public.packages add constraint packages_itinerary_template_check
    check (itinerary_template in ('safari', 'minimal', 'journal'));
exception when duplicate_object then null; end $$;

-- 2. One row per PDF download by a signed-in user.
create table if not exists public.itinerary_downloads (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  template text not null,
  created_at timestamptz not null default now()
);
create index if not exists itinerary_downloads_company_idx on public.itinerary_downloads (company_id, created_at desc);
create index if not exists itinerary_downloads_package_idx on public.itinerary_downloads (package_id);
create index if not exists itinerary_downloads_user_idx on public.itinerary_downloads (user_id);
create index if not exists itinerary_downloads_created_idx on public.itinerary_downloads (created_at desc);

alter table public.itinerary_downloads enable row level security;

-- A signed-in user logs only their own download, of a published package, against its real company.
drop policy if exists "itinerary downloads insert own" on public.itinerary_downloads;
create policy "itinerary downloads insert own" on public.itinerary_downloads
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.packages p where p.id = package_id and p.company_id = itinerary_downloads.company_id and p.status = 'published')
  );

-- Users see their own downloads; companies see counts of theirs; staff with company access see all.
drop policy if exists "itinerary downloads read" on public.itinerary_downloads;
create policy "itinerary downloads read" on public.itinerary_downloads
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.owns_company(itinerary_downloads.company_id))
    or (select private.has_perm('companies.view'))
  );

-- 3. Admin: companies ranked by downloads in a period.
create or replace function public.admin_itinerary_top(from_ts timestamptz, to_ts timestamptz, lim int default 10)
returns table (company_id uuid, name text, slug text, logo_url text, downloads bigint, people bigint, packages bigint)
language sql stable security definer set search_path = public
as $$
  select c.id, c.name, c.slug, c.logo_url, count(*), count(distinct d.user_id), count(distinct d.package_id)
  from itinerary_downloads d join companies c on c.id = d.company_id
  where private.has_perm('companies.view') and d.created_at >= from_ts and d.created_at < to_ts
  group by c.id
  order by count(*) desc, c.name
  limit greatest(1, least(lim, 100));
$$;

-- 4. Admin: the download log with the downloader's profile.
create or replace function public.admin_itinerary_log(from_ts timestamptz, to_ts timestamptz, company uuid default null, lim int default 50, off int default 0)
returns table (id uuid, created_at timestamptz, template text, package_title text, package_slug text, company_name text, company_slug text,
  user_id uuid, user_name text, user_email text, user_phone text, user_role text, user_joined timestamptz, user_downloads bigint, total bigint)
language sql stable security definer set search_path = public
as $$
  select d.id, d.created_at, d.template, p.title, p.slug, c.name, c.slug,
    d.user_id, pr.full_name, pr.email, pr.phone, pr.role, pr.created_at,
    (select count(*) from itinerary_downloads x where x.user_id = d.user_id),
    count(*) over()
  from itinerary_downloads d
  join packages p on p.id = d.package_id
  join companies c on c.id = d.company_id
  left join profiles pr on pr.id = d.user_id
  where private.has_perm('companies.view') and d.created_at >= from_ts and d.created_at < to_ts
    and (company is null or d.company_id = company)
  order by d.created_at desc
  limit greatest(1, least(lim, 200)) offset greatest(off, 0);
$$;

revoke all on function public.admin_itinerary_top(timestamptz, timestamptz, int) from public, anon;
revoke all on function public.admin_itinerary_log(timestamptz, timestamptz, uuid, int, int) from public, anon;
grant execute on function public.admin_itinerary_top(timestamptz, timestamptz, int) to authenticated;
grant execute on function public.admin_itinerary_log(timestamptz, timestamptz, uuid, int, int) to authenticated;

-- 5. Public: packages that have a day-by-day plan, with budget and length filters.
-- Prices in USD are compared in KES at a fixed approximate rate so one budget filter works for all.
create or replace function public.search_itineraries(
  q text default null, loc text default null, county text default null, style text default null,
  min_days int default null, max_days int default null, min_kes int default null, max_kes int default null,
  sort text default 'recommended', lim int default 24, off int default 0)
returns table (id uuid, slug text, title text, summary text, destination text, travel_style text, duration_days int, duration_nights int,
  price_from int, currency text, price_kes int, cover_url text, itinerary_days int, day_titles text[], company_name text, company_slug text,
  company_logo text, licence_verified boolean, downloads bigint, featured boolean, total bigint)
-- Security definer so the public download count is visible; it only ever returns published, approved listings.
language sql stable security definer set search_path = public, extensions
as $$
  with base as (
    select p.*, c.name cname, c.slug cslug, c.logo_url clogo, c.licence_verified clic,
      case when p.price_from is null then null when upper(p.currency) = 'USD' then (p.price_from * 129) else p.price_from end as pk,
      jsonb_array_length(p.itinerary) as nd,
      case when nullif(trim(q), '') is null then 0::real else ts_rank(p.search, websearch_to_tsquery('english', q)) + similarity(p.title, q) end as r
    from packages p
    join companies c on c.id = p.company_id and c.status = 'approved'
    left join locations l on l.id = p.location_id
    left join counties co on co.id = l.county_id
    where p.status = 'published'
      and jsonb_typeof(p.itinerary) = 'array' and jsonb_array_length(p.itinerary) > 0
      and (loc is null or l.slug = loc)
      and (search_itineraries.county is null or co.slug = search_itineraries.county)
      and (style is null or lower(p.travel_style) = lower(style))
      and (min_days is null or p.duration_days >= min_days)
      and (max_days is null or p.duration_days <= max_days)
      and (nullif(trim(q), '') is null or p.search @@ websearch_to_tsquery('english', q)
           or word_similarity(q, p.title || ' ' || coalesce(p.destination, '')) > 0.4)
  )
  select b.id, b.slug, b.title, b.summary, b.destination, b.travel_style, b.duration_days, b.duration_nights,
    b.price_from, b.currency, b.pk::int, b.cover_url, b.nd,
    array(select coalesce(e->>'title', '') from jsonb_array_elements(b.itinerary) e limit 4),
    b.cname, b.cslug, b.clogo, b.clic,
    (select count(*) from itinerary_downloads d where d.package_id = b.id),
    b.featured, count(*) over()
  from base b
  where (min_kes is null or b.pk >= min_kes) and (max_kes is null or b.pk <= max_kes)
  order by
    case when sort = 'price_asc' then b.pk end asc nulls last,
    case when sort = 'price_desc' then b.pk end desc nulls last,
    case when sort = 'duration' then b.duration_days end asc,
    case when sort = 'popular' then (select count(*) from itinerary_downloads d where d.package_id = b.id) end desc nulls last,
    b.featured desc, b.r desc, b.created_at desc
  limit greatest(1, least(lim, 100)) offset greatest(off, 0);
$$;
grant execute on function public.search_itineraries(text, text, text, text, int, int, int, int, text, int, int) to anon, authenticated;

-- 6. Category icons that match what each category is (new travel icons in the sprite).
update public.categories set icon = v.icon from (values
  ('safari-operators', 'binoculars'), ('travel-agencies', 'luggage'), ('holiday-specialists', 'beach'), ('adventure-tours', 'hiking'),
  ('corporate-travel', 'briefcase'), ('tour-guides', 'flag'), ('conference-events', 'presentation')
) as v(slug, icon) where categories.slug = v.slug;
