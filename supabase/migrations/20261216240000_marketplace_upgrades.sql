-- Marketplace upgrades (ideas from big booking sites, built our way):
-- deal prices, replies and photos on reviews, paid sponsored tours, earned labels on cards,
-- a "top places" strip and a richer package search. Nothing existing is removed.

------------------------------------------------------------------ Deal prices (set by the company)
alter table public.packages
  add column if not exists deal_price int check (deal_price is null or deal_price > 0),
  add column if not exists deal_ends date;
alter table public.packages drop constraint if exists packages_deal_below_price;
alter table public.packages add constraint packages_deal_below_price check (deal_price is null or price_from is null or deal_price < price_from);

------------------------------------------------------------------ Reviews: company replies and traveller photos
alter table public.reviews
  add column if not exists reply text check (reply is null or char_length(reply) <= 1500),
  add column if not exists replied_at timestamptz,
  add column if not exists photos text[] not null default '{}' check (cardinality(photos) <= 3);

-- Only the business that owns the reviewed tour (or staff) can reply; nothing else on the review changes.
create or replace function public.reply_to_review(rid uuid, body text) returns text language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  select p.company_id into cid from public.reviews r join public.packages p on p.id = r.package_id where r.id = rid and r.status = 'approved';
  if cid is null then return 'Review not found.'; end if;
  if not (private.owns_company(cid) or private.is_admin()) then raise exception 'not allowed'; end if;
  update public.reviews set reply = nullif(left(btrim(body), 1500), ''), replied_at = case when nullif(btrim(body), '') is null then null else now() end where id = rid;
  return 'ok';
end $$;
revoke all on function public.reply_to_review(uuid, text) from public;
grant execute on function public.reply_to_review(uuid, text) to authenticated;

------------------------------------------------------------------ Sponsored tours (KSh 1,000 a week): a paid row on package pages
create table if not exists public.package_sponsorships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  package_id uuid not null references public.packages(id) on delete cascade,
  weeks int not null check (weeks between 1 and 8),
  amount int not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  payment_ref text check (char_length(payment_ref) <= 120),
  confirmed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists package_sponsorships_live on public.package_sponsorships(package_id) where status = 'active';
alter table public.package_sponsorships enable row level security;
drop policy if exists "sponsor read" on public.package_sponsorships;
create policy "sponsor read" on public.package_sponsorships for select
  using (status = 'active' or (select private.owns_company(company_id)) or (select private.has_perm('finance.view')));
drop policy if exists "sponsor owner insert" on public.package_sponsorships;
create policy "sponsor owner insert" on public.package_sponsorships for insert to authenticated
  with check ((select private.owns_company(company_id)) and status = 'pending' and amount = weeks * 1000
    and exists (select 1 from public.packages p where p.id = package_id and p.company_id = package_sponsorships.company_id and p.status = 'published' and p.external_source is null));
drop policy if exists "sponsor staff" on public.package_sponsorships;
create policy "sponsor staff" on public.package_sponsorships for update to authenticated
  using ((select private.has_perm('finance.manage'))) with check ((select private.has_perm('finance.manage')));

create or replace function public.activate_sponsorship(sid uuid, ref text default null) returns text language plpgsql security definer set search_path = '' as $$
declare s public.package_sponsorships;
begin
  if not private.has_perm('finance.manage') then raise exception 'not allowed'; end if;
  select * into s from public.package_sponsorships where id = sid for update;
  if s.id is null or s.status <> 'pending' then return 'This request has already been handled.'; end if;
  update public.package_sponsorships set status = 'active', starts_at = now(), ends_at = now() + make_interval(weeks => s.weeks),
    payment_ref = left(ref, 120), confirmed_by = auth.uid() where id = sid;
  perform private.notify((select owner_id from public.companies where id = s.company_id), 'sponsor.active', 'Your tour is sponsored',
    'It now shows in the Sponsored tours row on other tour pages for ' || s.weeks || ' week' || case when s.weeks = 1 then '' else 's' end || '.', '/dashboard/company/packages');
  insert into public.audit_logs (actor_id, action, entity, entity_id, details) values (auth.uid(), 'sponsorship.activate', 'package_sponsorships', sid::text, jsonb_build_object('amount', s.amount, 'weeks', s.weeks, 'ref', ref));
  return 'ok';
end $$;
revoke all on function public.activate_sponsorship(uuid, text) from public;
grant execute on function public.activate_sponsorship(uuid, text) to authenticated;

create or replace function private.notify_sponsorship() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_staff('finance.manage', 'sponsor.request', 'Sponsored tour request',
    (select name from public.companies where id = new.company_id) || ' wants to sponsor a tour for ' || new.weeks || ' week(s)', '/admin/sponsorships');
  return new;
end $$;
drop trigger if exists package_sponsorships_notify on public.package_sponsorships;
create trigger package_sponsorships_notify after insert on public.package_sponsorships for each row execute function private.notify_sponsorship();

-- Live sponsored tours for a package page (never the page's own tour), in random order so every sponsor gets seen.
create or replace function public.sponsored_packages(exclude uuid default null, lim int default 4)
returns table(id uuid, slug text, title text, destination text, duration_days int, duration_nights int, price_from int, currency text, cover_url text, company_name text, company_slug text)
language sql stable security definer set search_path = '' as $$
  select distinct on (p.id) p.id, p.slug, p.title, p.destination, p.duration_days, p.duration_nights, coalesce(case when p.deal_ends is null or p.deal_ends >= current_date then p.deal_price end, p.price_from), p.currency, p.cover_url, c.name, c.slug
  from public.package_sponsorships s
  join public.packages p on p.id = s.package_id and p.status = 'published'
  join public.companies c on c.id = p.company_id and c.status = 'approved'
  where s.status = 'active' and s.ends_at > now() and (exclude is null or p.id <> exclude)
  order by p.id, random()
  limit greatest(1, least(lim, 8));
$$;
grant execute on function public.sponsored_packages(uuid, int) to anon, authenticated;

------------------------------------------------------------------ Top places: where the tours are, with a from-price in shillings
create or replace function public.top_places(lim int default 8)
returns table(slug text, name text, tours bigint, from_kes int, cover_url text)
language sql stable security definer set search_path = '' as $$
  select l.slug, l.name, count(*) as tours,
    min(case when p.currency = 'USD' then p.price_from * 130 else p.price_from end)::int as from_kes,
    (array_agg(p.cover_url order by p.featured desc, coalesce(p.external_reviews, 0) desc) filter (where p.cover_url like 'https://%'))[1] as cover_url
  from public.packages p
  join public.companies c on c.id = p.company_id and c.status = 'approved'
  join public.locations l on l.id = p.location_id
  where p.status = 'published' and not p.is_sample and p.price_from is not null
  group by l.slug, l.name
  order by count(*) desc
  limit greatest(1, least(lim, 20));
$$;
grant execute on function public.top_places(int) to anon, authenticated;

------------------------------------------------------------------ Package search with deals and earned labels
create or replace function public.search_packages_v2(q text DEFAULT NULL::text, loc text DEFAULT NULL::text, style text DEFAULT NULL::text, max_days integer DEFAULT NULL::integer, max_price integer DEFAULT NULL::integer, sort text DEFAULT 'recommended'::text, lim integer DEFAULT 24, off integer DEFAULT 0, company text DEFAULT NULL::text, county text DEFAULT NULL::text, only_featured boolean DEFAULT false)
 RETURNS TABLE(id uuid, slug text, title text, summary text, destination text, travel_style text, duration_days integer, duration_nights integer, price_from integer, currency text, cover_url text, inclusions text[], is_sample boolean, company_name text, company_slug text, next_departure date, rank real, total bigint, featured boolean,
   external_rating numeric, external_reviews integer, deal_price integer, deal_ends date, trip_type text, pickup boolean, free_cancel boolean, own_rating numeric, own_reviews bigint, top100 boolean, popular boolean)
 LANGUAGE sql STABLE SET search_path TO 'public', 'extensions'
AS $function$
  with base as (
    select p.*, c.name as cname, c.slug as cslug, c.id as cid,
      (select min(d.start_date) from departures d where d.package_id = p.id and d.start_date >= current_date and d.seats_left > 0) as nd,
      case when nullif(trim(q),'') is null then 0::real
        else ts_rank(p.search, websearch_to_tsquery('english', q)) + similarity(p.title, q) end as r,
      case when p.deal_price is not null and (p.deal_ends is null or p.deal_ends >= current_date) then p.deal_price end as live_deal
    from packages p
    join companies c on c.id = p.company_id and c.status = 'approved'
    left join locations l on l.id = p.location_id
    left join counties co on co.id = l.county_id
    where p.status = 'published'
      and (search_packages_v2.company is null or c.slug = search_packages_v2.company)
      and (loc is null or l.slug = loc)
      and (search_packages_v2.county is null or co.slug = search_packages_v2.county)
      and (not only_featured or p.featured)
      and (style is null or lower(p.travel_style) = lower(style))
      and (max_days is null or p.duration_days <= max_days)
      and (max_price is null or (case when p.currency = 'USD' then p.price_from * 130 else p.price_from end) <= max_price)
      and (nullif(trim(q),'') is null or p.search @@ websearch_to_tsquery('english', q)
           or word_similarity(q, p.title || ' ' || coalesce(p.destination,'')) > 0.4)
  ), priced as (
    select b.*, case when b.currency = 'USD' then coalesce(b.live_deal, b.price_from) * 130 else coalesce(b.live_deal, b.price_from) end as kes,
      (select avg(rv.rating)::numeric(2,1) from reviews rv where rv.package_id = b.id and rv.status = 'approved') as orating,
      (select count(*) from reviews rv where rv.package_id = b.id and rv.status = 'approved') as ocount,
      (select count(*) from enquiries e where e.package_id = b.id and e.created_at > now() - interval '90 days') as recent_enq,
      exists (select 1 from rank_claims rc where rc.company_id = b.cid and rc.status = 'active') as t100
    from base b
  )
  select b.id, b.slug, b.title, b.summary, b.destination, b.travel_style, b.duration_days, b.duration_nights,
    b.price_from, b.currency, b.cover_url, b.inclusions, b.is_sample, b.cname, b.cslug, b.nd, b.r, count(*) over(), b.featured,
    b.external_rating, b.external_reviews, b.live_deal, b.deal_ends, b.trip_type,
    exists (select 1 from unnest(b.inclusions) i where i ~* 'pick ?-?up'),
    exists (select 1 from unnest(b.good_to_know) g where g ~* 'free cancellation'),
    b.orating, b.ocount, b.t100, b.recent_enq >= 3
  from priced b
  order by
    case when sort = 'price_asc' then b.kes end asc nulls last,
    case when sort = 'price_desc' then b.kes end desc nulls last,
    case when sort = 'duration' then b.duration_days end asc,
    b.featured desc, b.r desc, b.created_at desc
  limit greatest(1, least(lim, 100)) offset greatest(off,0);
$function$;
grant execute on function public.search_packages_v2(text,text,text,integer,integer,text,integer,integer,text,text,boolean) to anon, authenticated, service_role;
