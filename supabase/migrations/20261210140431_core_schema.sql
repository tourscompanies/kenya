create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'company' check (role in ('company','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

-- Reference data
create table public.categories (
  id smallserial primary key,
  slug text unique not null,
  name text not null,
  description text,
  icon text not null default 'compass',
  sort int not null default 0
);

create table public.locations (
  id smallserial primary key,
  slug text unique not null,
  name text not null,
  county text,
  kind text not null default 'town' check (kind in ('town','destination')),
  geom extensions.geography(Point,4326),
  sort int not null default 0
);

-- Companies
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  slug text unique not null,
  name text not null,
  tagline text,
  description text,
  category_id smallint references public.categories(id),
  location_id smallint references public.locations(id),
  address text,
  phone text,
  email text,
  website text,
  whatsapp text,
  logo_url text,
  cover_url text,
  services text[] not null default '{}',
  destinations text[] not null default '{}',
  licence_number text,
  licence_verified boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  featured boolean not null default false,
  is_sample boolean not null default false,
  geom extensions.geography(Point,4326),
  search tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index companies_search_idx on public.companies using gin(search);
create index companies_name_trgm_idx on public.companies using gin(name extensions.gin_trgm_ops);
create index companies_geom_idx on public.companies using gist(geom);
create index companies_owner_idx on public.companies(owner_id);
create index companies_status_idx on public.companies(status);
create index companies_category_idx on public.companies(category_id);
create index companies_location_idx on public.companies(location_id);

-- Packages
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  slug text unique not null,
  title text not null,
  summary text,
  description text,
  destination text,
  location_id smallint references public.locations(id),
  travel_style text,
  duration_days int not null default 1 check (duration_days > 0),
  duration_nights int not null default 0 check (duration_nights >= 0),
  price_from int check (price_from >= 0),
  currency text not null default 'KES',
  group_size_max int,
  highlights text[] not null default '{}',
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  good_to_know text[] not null default '{}',
  suits jsonb not null default '[]',
  itinerary jsonb not null default '[]',
  cover_url text,
  gallery text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','published')),
  is_sample boolean not null default false,
  search tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index packages_search_idx on public.packages using gin(search);
create index packages_title_trgm_idx on public.packages using gin(title extensions.gin_trgm_ops);
create index packages_company_idx on public.packages(company_id);
create index packages_location_idx on public.packages(location_id);

create table public.departures (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  seats_total int not null default 10 check (seats_total >= 0),
  seats_left int not null default 10 check (seats_left >= 0),
  price int check (price >= 0),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index departures_package_idx on public.departures(package_id, start_date);

-- Enquiries
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  package_id uuid references public.packages(id) on delete set null,
  departure_id uuid references public.departures(id) on delete set null,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200),
  phone text check (char_length(phone) <= 40),
  travellers int check (travellers between 1 and 100),
  travel_date date,
  message text check (char_length(message) <= 4000),
  status text not null default 'new' check (status in ('new','replied','closed')),
  created_at timestamptz not null default now()
);
create index enquiries_company_idx on public.enquiries(company_id, created_at desc);
create index enquiries_package_idx on public.enquiries(package_id);
create index enquiries_departure_idx on public.enquiries(departure_id);

-- Search vectors
create or replace function public.companies_search_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.search :=
    setweight(to_tsvector('english', coalesce(new.name,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.tagline,'') || ' ' || array_to_string(new.services,' ') || ' ' || array_to_string(new.destinations,' ')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description,'')), 'C');
  new.updated_at := now();
  return new;
end $$;
create trigger companies_search_trg before insert or update on public.companies
  for each row execute function public.companies_search_update();

create or replace function public.packages_search_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.search :=
    setweight(to_tsvector('english', coalesce(new.title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.destination,'') || ' ' || coalesce(new.travel_style,'') || ' ' || coalesce(new.summary,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description,'') || ' ' || array_to_string(new.highlights,' ')), 'C');
  new.updated_at := now();
  return new;
end $$;
create trigger packages_search_trg before insert or update on public.packages
  for each row execute function public.packages_search_update();

-- Owners cannot approve, verify or feature themselves (server roles and admins can)
create or replace function public.companies_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon','authenticated') or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.licence_verified := false; new.featured := false; new.is_sample := false;
    new.owner_id := (select auth.uid());
  else
    new.status := case when old.status = 'rejected' then 'pending' else old.status end;
    new.licence_verified := case when new.licence_number is distinct from old.licence_number then false else old.licence_verified end;
    new.featured := old.featured; new.is_sample := old.is_sample; new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
create trigger companies_guard_trg before insert or update on public.companies
  for each row execute function public.companies_guard();

create or replace function public.owns_company(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.companies where id = cid and owner_id = (select auth.uid()));
$$;

-- Row level security
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.locations enable row level security;
alter table public.companies enable row level security;
alter table public.packages enable row level security;
alter table public.departures enable row level security;
alter table public.enquiries enable row level security;

create policy "profiles self read" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles self update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()) and role = (select p.role from public.profiles p where p.id = (select auth.uid())));
create policy "profiles admin update" on public.profiles for update to authenticated using ((select public.is_admin()));

create policy "categories public read" on public.categories for select using (true);
create policy "categories admin write" on public.categories for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "locations public read" on public.locations for select using (true);
create policy "locations admin write" on public.locations for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "companies read" on public.companies for select using (status = 'approved' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "companies owner insert" on public.companies for insert to authenticated with check (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "companies owner update" on public.companies for update to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "companies admin delete" on public.companies for delete to authenticated using ((select public.is_admin()));

create policy "packages read" on public.packages for select using (
  (status = 'published' and exists (select 1 from public.companies c where c.id = company_id and c.status = 'approved'))
  or (select public.owns_company(company_id)) or (select public.is_admin()));
create policy "packages owner insert" on public.packages for insert to authenticated with check ((select public.owns_company(company_id)) or (select public.is_admin()));
create policy "packages owner update" on public.packages for update to authenticated using ((select public.owns_company(company_id)) or (select public.is_admin()));
create policy "packages owner delete" on public.packages for delete to authenticated using ((select public.owns_company(company_id)) or (select public.is_admin()));

create policy "departures read" on public.departures for select using (exists (select 1 from public.packages p where p.id = package_id));
create policy "departures owner insert" on public.departures for insert to authenticated with check (exists (select 1 from public.packages p where p.id = package_id and ((select public.owns_company(p.company_id)) or (select public.is_admin()))));
create policy "departures owner update" on public.departures for update to authenticated using (exists (select 1 from public.packages p where p.id = package_id and ((select public.owns_company(p.company_id)) or (select public.is_admin()))));
create policy "departures owner delete" on public.departures for delete to authenticated using (exists (select 1 from public.packages p where p.id = package_id and ((select public.owns_company(p.company_id)) or (select public.is_admin()))));

create policy "enquiries public insert" on public.enquiries for insert to anon, authenticated with check (
  status = 'new' and exists (select 1 from public.companies c where c.id = company_id and c.status = 'approved'));
create policy "enquiries owner read" on public.enquiries for select to authenticated using ((select public.owns_company(company_id)) or (select public.is_admin()));
create policy "enquiries owner update" on public.enquiries for update to authenticated using ((select public.owns_company(company_id)) or (select public.is_admin()));
