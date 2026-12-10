-- Counties ------------------------------------------------------------------
create table public.counties (
  id smallserial primary key,
  code smallint unique not null,
  slug text unique not null,
  name text not null,
  description text,
  image_url text,
  featured boolean not null default false,
  sort int not null default 100
);
alter table public.locations add column county_id smallint references public.counties(id);
create index locations_county_idx on public.locations(county_id);

-- Hotels ---------------------------------------------------------------------
create table public.hotels (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  slug text unique not null,
  name text not null,
  hotel_type text not null default 'Hotel',
  star_rating smallint check (star_rating between 1 and 5),
  summary text,
  description text,
  location_id smallint references public.locations(id),
  address text,
  price_from int check (price_from >= 0),
  currency text not null default 'KES',
  amenities text[] not null default '{}',
  rooms jsonb not null default '[]',
  check_in text,
  check_out text,
  cover_url text,
  gallery text[] not null default '{}',
  phone text,
  whatsapp text,
  email text,
  status text not null default 'draft' check (status in ('draft','published')),
  featured boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index hotels_company_idx on public.hotels(company_id);
create index hotels_location_idx on public.hotels(location_id);
create index hotels_name_trgm_idx on public.hotels using gin(name extensions.gin_trgm_ops);

-- Car hire vehicles ----------------------------------------------------------
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  slug text unique not null,
  name text not null,
  vehicle_type text not null default 'SUV',
  seats smallint check (seats between 1 and 80),
  transmission text check (transmission in ('Automatic','Manual')),
  fuel text,
  daily_rate int check (daily_rate >= 0),
  currency text not null default 'KES',
  with_driver boolean not null default true,
  self_drive boolean not null default false,
  pop_up_roof boolean not null default false,
  features text[] not null default '{}',
  description text,
  location_id smallint references public.locations(id),
  cover_url text,
  gallery text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','published')),
  featured boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vehicles_company_idx on public.vehicles(company_id);
create index vehicles_location_idx on public.vehicles(location_id);

-- Experts and partners (admin managed) ---------------------------------------
create table public.experts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text,
  bio text,
  photo_url text,
  county_id smallint references public.counties(id),
  whatsapp text,
  phone text,
  email text,
  languages text[] not null default '{}',
  specialties text[] not null default '{}',
  popular boolean not null default false,
  active boolean not null default true,
  is_sample boolean not null default false,
  sort int not null default 100,
  created_at timestamptz not null default now()
);
create index experts_county_idx on public.experts(county_id);

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  website text,
  description text,
  kind text not null default 'Partner',
  active boolean not null default true,
  sort int not null default 100,
  created_at timestamptz not null default now()
);

-- Packages: tour page fields -------------------------------------------------
alter table public.packages
  add column min_age smallint check (min_age between 0 and 99),
  add column languages text[] not null default '{}',
  add column video_url text,
  add column faqs jsonb not null default '[]',
  add column youth_price int check (youth_price >= 0),
  add column child_price int check (child_price >= 0),
  add column extras jsonb not null default '[]',
  add column featured boolean not null default false;

-- Reviews (moderated) --------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 5 and 200),
  rating smallint not null check (rating between 1 and 5),
  title text check (char_length(title) <= 120),
  body text not null check (char_length(body) between 10 and 3000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index reviews_package_idx on public.reviews(package_id, status);

-- Enquiries become booking requests too ---------------------------------------
alter table public.enquiries
  add column kind text not null default 'enquiry' check (kind in ('enquiry','booking')),
  add column hotel_id uuid references public.hotels(id) on delete set null,
  add column vehicle_id uuid references public.vehicles(id) on delete set null,
  add column adults smallint check (adults between 0 and 100),
  add column youths smallint check (youths between 0 and 100),
  add column children smallint check (children between 0 and 100),
  add column extras jsonb not null default '[]',
  add column total int check (total >= 0);
create index enquiries_hotel_idx on public.enquiries(hotel_id);
create index enquiries_vehicle_idx on public.enquiries(vehicle_id);

-- Top Companies bidding board (pay-to-rank) ----------------------------------
create table public.rank_claims (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  scope text not null check (scope in ('overall','category','county')),
  scope_slug text,
  amount int not null check (amount between 100 and 10000000),
  status text not null default 'pending' check (status in ('pending','active','rejected')),
  payment_provider text,
  payment_ref text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  check ((scope = 'overall') = (scope_slug is null))
);
create index rank_claims_board_idx on public.rank_claims(scope, scope_slug, status);
create index rank_claims_company_idx on public.rank_claims(company_id);
create index rank_claims_created_by_idx on public.rank_claims(created_by);

-- Guards: owners cannot feature, publish samples or self-confirm bids --------
create or replace function public.listing_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if current_user not in ('anon','authenticated') or private.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.featured := false; new.is_sample := false;
  else
    new.featured := old.featured; new.is_sample := old.is_sample; new.company_id := old.company_id;
  end if;
  return new;
end $$;
create trigger hotels_guard_trg before insert or update on public.hotels for each row execute function public.listing_guard();
create trigger vehicles_guard_trg before insert or update on public.vehicles for each row execute function public.listing_guard();

create or replace function public.packages_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon','authenticated') or private.is_admin() then return new; end if;
  if tg_op = 'INSERT' then new.featured := false; new.is_sample := false;
  else new.featured := old.featured; new.is_sample := old.is_sample; new.company_id := old.company_id; end if;
  return new;
end $$;
create trigger packages_guard_trg before insert or update on public.packages for each row execute function public.packages_guard();

create or replace function public.rank_claims_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status = 'active' and old.status <> 'active' then new.confirmed_at := now(); end if;
  if current_user not in ('anon','authenticated') or private.is_admin() then return new; end if;
  new.status := 'pending'; new.confirmed_at := null; new.payment_provider := null; new.payment_ref := null;
  new.created_by := (select auth.uid());
  return new;
end $$;
create trigger rank_claims_guard_trg before insert or update on public.rank_claims for each row execute function public.rank_claims_guard();

revoke execute on function public.listing_guard() from public, anon, authenticated;
revoke execute on function public.packages_guard() from public, anon, authenticated;
revoke execute on function public.rank_claims_guard() from public, anon, authenticated;

-- RLS --------------------------------------------------------------------------
alter table public.counties enable row level security;
alter table public.hotels enable row level security;
alter table public.vehicles enable row level security;
alter table public.experts enable row level security;
alter table public.partners enable row level security;
alter table public.reviews enable row level security;
alter table public.rank_claims enable row level security;

create policy "counties read" on public.counties for select using (true);
create policy "counties admin insert" on public.counties for insert to authenticated with check ((select private.is_admin()));
create policy "counties admin update" on public.counties for update to authenticated using ((select private.is_admin()));

create policy "hotels read" on public.hotels for select using (
  (status = 'published' and exists (select 1 from public.companies c where c.id = company_id and c.status = 'approved'))
  or (select private.owns_company(company_id)) or (select private.is_admin()));
create policy "hotels insert" on public.hotels for insert to authenticated with check ((select private.owns_company(company_id)) or (select private.is_admin()));
create policy "hotels update" on public.hotels for update to authenticated using ((select private.owns_company(company_id)) or (select private.is_admin()));
create policy "hotels delete" on public.hotels for delete to authenticated using ((select private.owns_company(company_id)) or (select private.is_admin()));

create policy "vehicles read" on public.vehicles for select using (
  (status = 'published' and exists (select 1 from public.companies c where c.id = company_id and c.status = 'approved'))
  or (select private.owns_company(company_id)) or (select private.is_admin()));
create policy "vehicles insert" on public.vehicles for insert to authenticated with check ((select private.owns_company(company_id)) or (select private.is_admin()));
create policy "vehicles update" on public.vehicles for update to authenticated using ((select private.owns_company(company_id)) or (select private.is_admin()));
create policy "vehicles delete" on public.vehicles for delete to authenticated using ((select private.owns_company(company_id)) or (select private.is_admin()));

create policy "experts read" on public.experts for select using (active or (select private.is_admin()));
create policy "experts admin insert" on public.experts for insert to authenticated with check ((select private.is_admin()));
create policy "experts admin update" on public.experts for update to authenticated using ((select private.is_admin()));
create policy "experts admin delete" on public.experts for delete to authenticated using ((select private.is_admin()));

create policy "partners read" on public.partners for select using (active or (select private.is_admin()));
create policy "partners admin insert" on public.partners for insert to authenticated with check ((select private.is_admin()));
create policy "partners admin update" on public.partners for update to authenticated using ((select private.is_admin()));
create policy "partners admin delete" on public.partners for delete to authenticated using ((select private.is_admin()));

-- Reviews: anyone may submit (as pending); only approved ones are public. Emails are never readable over the API.
create policy "reviews read" on public.reviews for select using (status = 'approved' or (select private.is_admin()));
create policy "reviews insert" on public.reviews for insert to anon, authenticated with check (
  status = 'pending' and exists (select 1 from public.packages p where p.id = package_id and p.status = 'published'));
create policy "reviews admin update" on public.reviews for update to authenticated using ((select private.is_admin()));
create policy "reviews admin delete" on public.reviews for delete to authenticated using ((select private.is_admin()));
revoke select, insert, update on public.reviews from anon, authenticated;
grant select (id, package_id, name, rating, title, body, status, created_at) on public.reviews to anon, authenticated;
grant insert (package_id, name, email, rating, title, body) on public.reviews to anon, authenticated;
grant update (status) on public.reviews to authenticated;

create policy "rank claims read" on public.rank_claims for select using (
  status = 'active' or (select private.owns_company(company_id)) or (select private.is_admin()));
create policy "rank claims insert" on public.rank_claims for insert to authenticated with check (
  (select private.owns_company(company_id)) and exists (select 1 from public.companies c where c.id = company_id and c.status = 'approved'));
create policy "rank claims admin update" on public.rank_claims for update to authenticated using ((select private.is_admin()));
create policy "rank claims admin delete" on public.rank_claims for delete to authenticated using ((select private.is_admin()));

-- Read functions ----------------------------------------------------------------
create or replace function public.county_stats(only_featured boolean default false)
returns table (id smallint, slug text, name text, description text, image_url text, featured boolean,
  tours bigint, companies bigint, hotels bigint, vehicles bigint, experts bigint)
language sql stable security invoker set search_path = public as $$
  select c.id, c.slug, c.name, c.description, c.image_url, c.featured,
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
$$;

create or replace function public.rank_board(p_scope text default 'overall', p_slug text default null, lim int default 50, off int default 0)
returns table (place bigint, company_id uuid, name text, slug text, tagline text, logo_url text, category text, location text,
  is_sample boolean, amount bigint, claims bigint, last_claim timestamptz, total bigint)
language sql stable security invoker set search_path = public as $$
  with t as (
    select rc.company_id, sum(rc.amount)::bigint as amt, count(*) as n, max(rc.confirmed_at) as last
    from rank_claims rc
    where rc.status = 'active' and rc.scope = p_scope and (p_scope = 'overall' or rc.scope_slug = p_slug)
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
$$;

create or replace function public.rank_activity(lim int default 12)
returns table (company_name text, company_slug text, scope text, scope_slug text, amount int, confirmed_at timestamptz)
language sql stable security invoker set search_path = public as $$
  select c.name, c.slug, rc.scope, rc.scope_slug, rc.amount, rc.confirmed_at
  from rank_claims rc join companies c on c.id = rc.company_id and c.status = 'approved'
  where rc.status = 'active'
  order by rc.confirmed_at desc nulls last
  limit greatest(1, least(lim, 50));
$$;

create or replace function public.package_rating(pid uuid)
returns table (average numeric, reviews bigint)
language sql stable security invoker set search_path = public as $$
  select round(avg(rating)::numeric, 2), count(*) from reviews where package_id = pid and status = 'approved';
$$;

grant execute on function public.county_stats, public.rank_board, public.rank_activity, public.package_rating to anon, authenticated;
