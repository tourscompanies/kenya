-- Account types, admin staff roles & permissions, audit log, notifications, analytics events, favourites, newsletter.

-- 1. Account types --------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('customer','company','admin'));
alter table public.profiles add column if not exists admin_role text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists last_seen_at timestamptz;

create table if not exists public.admin_roles (
  slug text primary key,
  name text not null,
  description text,
  is_system boolean not null default true,
  sort int not null default 100
);
create table if not exists public.permissions (
  slug text primary key,
  name text not null,
  grp text not null
);
create table if not exists public.admin_role_permissions (
  role_slug text not null references public.admin_roles(slug) on delete cascade,
  permission_slug text not null references public.permissions(slug) on delete cascade,
  primary key (role_slug, permission_slug)
);
create index if not exists admin_role_permissions_perm_idx on public.admin_role_permissions(permission_slug);
alter table public.profiles add constraint profiles_admin_role_fk foreign key (admin_role) references public.admin_roles(slug) on update cascade;
create index if not exists profiles_admin_role_idx on public.profiles(admin_role);

insert into public.admin_roles (slug, name, description, sort) values
('super_admin','Super administrator','Full control of the platform, staff and settings',1),
('directory_manager','Directory manager','Companies, categories and listings',2),
('verification_officer','Verification officer','Business and licence verification',3),
('marketplace_manager','Marketplace manager','Packages, hotels, car hire and featured placements',4),
('finance_manager','Finance manager','Bids, invoices and payments',5),
('content_editor','Content editor','Counties, experts, partners and website content',6),
('seo_manager','SEO manager','Metadata, sitemaps and redirects',7),
('marketing_manager','Marketing manager','Promotions, newsletter and campaigns',8),
('support_agent','Customer support agent','Enquiries, reviews and support',9),
('data_analyst','Data analyst','Read-only analytics',10),
('read_only','Read-only administrator','View the admin area without changing anything',11)
on conflict (slug) do nothing;

insert into public.permissions (slug, name, grp) values
('dashboard.view','View admin dashboard','Overview'),
('analytics.view','View platform analytics','Overview'),
('audit.view','View audit logs','Overview'),
('companies.view','View companies','Directory'),
('companies.manage','Approve, edit and suspend companies','Directory'),
('companies.verify','Verify businesses and licences','Directory'),
('listings.moderate','Moderate packages, hotels and vehicles','Marketplace'),
('listings.feature','Feature and sponsor listings','Marketplace'),
('destinations.manage','Manage counties and destinations','Destinations'),
('customers.view','View customers and contact details','Customers'),
('enquiries.view','View enquiries','Customers'),
('reviews.moderate','Moderate reviews','Customers'),
('finance.view','View financial records','Finance'),
('finance.manage','Confirm payments and bids','Finance'),
('content.manage','Manage experts, partners and pages','Website'),
('seo.manage','Manage SEO settings','SEO'),
('marketing.manage','Manage newsletter and campaigns','Marketing'),
('users.manage','Manage users','System'),
('staff.manage','Manage staff and roles','System'),
('settings.manage','Manage platform settings','System')
on conflict (slug) do nothing;

insert into public.admin_role_permissions (role_slug, permission_slug)
select r, p from (values
('directory_manager','dashboard.view'),('directory_manager','companies.view'),('directory_manager','companies.manage'),('directory_manager','listings.moderate'),('directory_manager','destinations.manage'),('directory_manager','enquiries.view'),
('verification_officer','dashboard.view'),('verification_officer','companies.view'),('verification_officer','companies.verify'),
('marketplace_manager','dashboard.view'),('marketplace_manager','companies.view'),('marketplace_manager','listings.moderate'),('marketplace_manager','listings.feature'),('marketplace_manager','reviews.moderate'),
('finance_manager','dashboard.view'),('finance_manager','companies.view'),('finance_manager','finance.view'),('finance_manager','finance.manage'),
('content_editor','dashboard.view'),('content_editor','content.manage'),('content_editor','destinations.manage'),
('seo_manager','dashboard.view'),('seo_manager','seo.manage'),('seo_manager','analytics.view'),
('marketing_manager','dashboard.view'),('marketing_manager','marketing.manage'),('marketing_manager','analytics.view'),('marketing_manager','listings.feature'),
('support_agent','dashboard.view'),('support_agent','companies.view'),('support_agent','customers.view'),('support_agent','enquiries.view'),('support_agent','reviews.moderate'),
('data_analyst','dashboard.view'),('data_analyst','analytics.view'),('data_analyst','companies.view'),
('read_only','dashboard.view'),('read_only','companies.view'),('read_only','analytics.view')
) as v(r, p)
on conflict do nothing;

-- Helpers (private schema, not exposed over the API)
create or replace function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin' and admin_role is not null);
$$;
create or replace function private.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin' and admin_role = 'super_admin');
$$;
create or replace function private.has_perm(perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin' and p.admin_role is not null
      and (p.admin_role = 'super_admin'
           or exists (select 1 from public.admin_role_permissions rp where rp.role_slug = p.admin_role and rp.permission_slug = perm))
  );
$$;
-- is_admin keeps its meaning for existing RLS: staff who may change records (not read-only roles).
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
    and coalesce(admin_role, 'super_admin') not in ('read_only','data_analyst'));
$$;
grant execute on function private.is_staff(), private.is_super_admin(), private.has_perm(text) to anon, authenticated;

-- Current user's permissions, for the dashboard UI (server still checks every action)
create or replace function public.my_permissions()
returns table (permission text)
language sql stable security definer set search_path = '' as $$
  select pm.slug from public.permissions pm
  where exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin' and p.admin_role = 'super_admin')
  union
  select rp.permission_slug from public.admin_role_permissions rp
  join public.profiles p on p.admin_role = rp.role_slug and p.role = 'admin'
  where p.id = (select auth.uid());
$$;
grant execute on function public.my_permissions() to authenticated;

-- Only super admins may change anyone's role or staff role
create or replace function public.profiles_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and not private.is_super_admin() then
    new.role := old.role;
    new.admin_role := old.admin_role;
    new.email := old.email;
  end if;
  if new.role <> 'admin' then new.admin_role := null; end if;
  return new;
end $$;

-- New sign-ups: account type from sign-up form may only be customer or company
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone, email, role)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone', new.email,
    case when new.raw_user_meta_data->>'account_type' = 'customer' then 'customer' else 'company' end);
  return new;
end $$;
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

alter table public.admin_roles enable row level security;
alter table public.permissions enable row level security;
alter table public.admin_role_permissions enable row level security;
create policy "admin roles read" on public.admin_roles for select to authenticated using ((select private.is_staff()));
create policy "admin roles write" on public.admin_roles for insert to authenticated with check ((select private.is_super_admin()));
create policy "admin roles update" on public.admin_roles for update to authenticated using ((select private.is_super_admin()));
create policy "admin roles delete" on public.admin_roles for delete to authenticated using ((select private.is_super_admin()) and not is_system);
create policy "permissions read" on public.permissions for select to authenticated using ((select private.is_staff()));
create policy "role perms read" on public.admin_role_permissions for select to authenticated using ((select private.is_staff()));
create policy "role perms insert" on public.admin_role_permissions for insert to authenticated with check ((select private.is_super_admin()) and role_slug <> 'super_admin');
create policy "role perms delete" on public.admin_role_permissions for delete to authenticated using ((select private.is_super_admin()) and role_slug <> 'super_admin');

-- Staff can see profiles (for user management); everyone else only their own
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_staff()));

-- 2. Audit log ----------------------------------------------------------------
create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_id);
alter table public.audit_logs enable row level security;
create policy "audit read" on public.audit_logs for select to authenticated using ((select private.has_perm('audit.view')));
create policy "audit insert" on public.audit_logs for insert to authenticated with check ((select private.is_staff()) and actor_id = (select auth.uid()));

-- 3. Notifications --------------------------------------------------------------
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
create policy "notifications own read" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications own update" on public.notifications for update to authenticated using (user_id = (select auth.uid()));
create policy "notifications own delete" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

create or replace function private.notify(uid uuid, ntype text, ntitle text, nbody text, nlink text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, link) select uid, ntype, ntitle, nbody, nlink where uid is not null;
$$;
create or replace function private.notify_staff(perm text, ntype text, ntitle text, nbody text, nlink text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, link)
  select p.id, ntype, ntitle, nbody, nlink from public.profiles p
  where p.role = 'admin' and (p.admin_role = 'super_admin' or exists (select 1 from public.admin_role_permissions rp where rp.role_slug = p.admin_role and rp.permission_slug = perm));
$$;
revoke execute on function private.notify(uuid,text,text,text,text), private.notify_staff(text,text,text,text,text) from public, anon, authenticated;

create or replace function public.trg_notify_enquiry() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner uuid;
begin
  select owner_id into owner from public.companies where id = new.company_id;
  perform private.notify(owner, 'enquiry.new', case when new.kind = 'booking' then 'New booking request' else 'New enquiry' end,
    'From ' || new.name, '/dashboard/company/enquiries');
  return new;
end $$;
create trigger enquiries_notify_trg after insert on public.enquiries for each row execute function public.trg_notify_enquiry();

create or replace function public.trg_notify_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and not new.is_sample then
    perform private.notify_staff('companies.manage', 'company.registered', 'New company registration', new.name, '/admin/companies?status=pending');
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    perform private.notify(new.owner_id, 'company.' || new.status,
      case new.status when 'approved' then 'Your listing is live' when 'rejected' then 'Your listing needs changes' else 'Listing status updated' end,
      new.name, '/dashboard/company');
  elsif tg_op = 'UPDATE' and new.licence_verified and not old.licence_verified then
    perform private.notify(new.owner_id, 'company.verified', 'Licence checked', 'Your tourism licence has been checked.', '/dashboard/company');
  end if;
  return new;
end $$;
create trigger companies_notify_trg after insert or update on public.companies for each row execute function public.trg_notify_company();

create or replace function public.trg_notify_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_staff('reviews.moderate', 'review.new', 'Review waiting for moderation', new.name || ' · ' || new.rating || '★', '/admin/reviews');
  return new;
end $$;
create trigger reviews_notify_trg after insert on public.reviews for each row execute function public.trg_notify_review();

create or replace function public.trg_notify_bid() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    perform private.notify_staff('finance.manage', 'bid.new', 'New Top 100 bid', 'KSh ' || new.amount, '/admin/bids');
  end if;
  return new;
end $$;
create trigger rank_claims_notify_trg after insert on public.rank_claims for each row execute function public.trg_notify_bid();
revoke execute on function public.trg_notify_enquiry(), public.trg_notify_company(), public.trg_notify_review(), public.trg_notify_bid() from public, anon, authenticated;

-- 4. Customers: link enquiries & reviews to accounts; favourites ---------------
alter table public.enquiries add column if not exists customer_id uuid references auth.users(id) on delete set null;
create index if not exists enquiries_customer_idx on public.enquiries(customer_id);
drop policy if exists "enquiries owner read" on public.enquiries;
create policy "enquiries read" on public.enquiries for select to authenticated using (
  customer_id = (select auth.uid()) or (select private.owns_company(company_id)) or (select private.has_perm('enquiries.view')));
drop policy if exists "enquiries public insert" on public.enquiries;
create policy "enquiries public insert" on public.enquiries for insert to anon, authenticated with check (
  status = 'new' and (customer_id is null or customer_id = (select auth.uid()))
  and exists (select 1 from public.companies c where c.id = company_id and c.status = 'approved'));

alter table public.reviews add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists reviews_user_idx on public.reviews(user_id);
grant select (user_id) on public.reviews to authenticated;
grant insert (user_id) on public.reviews to anon, authenticated;
drop policy if exists "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select using (status = 'approved' or user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "reviews insert" on public.reviews;
create policy "reviews insert" on public.reviews for insert to anon, authenticated with check (
  status = 'pending' and (user_id is null or user_id = (select auth.uid()))
  and exists (select 1 from public.packages p where p.id = package_id and p.status = 'published'));

create table if not exists public.favourites (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid references public.packages(id) on delete cascade,
  company_id uuid references public.companies(id) on delete cascade,
  hotel_id uuid references public.hotels(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(package_id, company_id, hotel_id, vehicle_id) = 1)
);
create unique index if not exists favourites_unique on public.favourites(user_id, coalesce(package_id, company_id, hotel_id, vehicle_id));
create index if not exists favourites_package_idx on public.favourites(package_id);
create index if not exists favourites_company_idx on public.favourites(company_id);
create index if not exists favourites_hotel_idx on public.favourites(hotel_id);
create index if not exists favourites_vehicle_idx on public.favourites(vehicle_id);
alter table public.favourites enable row level security;
create policy "favourites own read" on public.favourites for select to authenticated using (user_id = (select auth.uid()));
create policy "favourites own insert" on public.favourites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "favourites own delete" on public.favourites for delete to authenticated using (user_id = (select auth.uid()));

-- 5. First-party analytics events ------------------------------------------------
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  event text not null check (event in ('company_view','package_view','hotel_view','vehicle_view','whatsapp_click','phone_click','website_click','email_click','enquiry_submit','listing_impression')),
  company_id uuid references public.companies(id) on delete cascade,
  package_id uuid references public.packages(id) on delete cascade,
  hotel_id uuid references public.hotels(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete cascade,
  visitor text not null check (char_length(visitor) between 8 and 64),
  day date not null default (now() at time zone 'Africa/Nairobi')::date,
  referrer_host text check (char_length(referrer_host) <= 120),
  created_at timestamptz not null default now()
);
-- One event of a kind per visitor, item and day: stops refresh inflation
create unique index if not exists analytics_events_dedupe on public.analytics_events(event, coalesce(package_id, hotel_id, vehicle_id, company_id), visitor, day);
create index if not exists analytics_events_company_day on public.analytics_events(company_id, day);
create index if not exists analytics_events_day on public.analytics_events(day);
create index if not exists analytics_events_package_idx on public.analytics_events(package_id);
create index if not exists analytics_events_hotel_idx on public.analytics_events(hotel_id);
create index if not exists analytics_events_vehicle_idx on public.analytics_events(vehicle_id);
alter table public.analytics_events enable row level security;
-- No direct reads or writes: events come in through track_event() and are read only as aggregates.
create or replace function public.track_event(p_event text, p_visitor text, p_company uuid default null, p_package uuid default null,
  p_hotel uuid default null, p_vehicle uuid default null, p_referrer text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare cid uuid := p_company;
begin
  if p_visitor is null or char_length(p_visitor) not between 8 and 64 then return; end if;
  -- Resolve and validate the owning company from the listing so events cannot be attributed arbitrarily
  if p_package is not null then select company_id into cid from public.packages where id = p_package and status = 'published';
  elsif p_hotel is not null then select company_id into cid from public.hotels where id = p_hotel and status = 'published';
  elsif p_vehicle is not null then select company_id into cid from public.vehicles where id = p_vehicle and status = 'published';
  end if;
  if cid is null or not exists (select 1 from public.companies where id = cid and status = 'approved') then return; end if;
  insert into public.analytics_events (event, company_id, package_id, hotel_id, vehicle_id, visitor, referrer_host)
  values (p_event, cid, p_package, p_hotel, p_vehicle, p_visitor, left(p_referrer, 120))
  on conflict do nothing;
end $$;
revoke execute on function public.track_event(text, text, uuid, uuid, uuid, uuid, text) from public;
grant execute on function public.track_event(text, text, uuid, uuid, uuid, uuid, text) to anon, authenticated;

create or replace function public.company_stats(cid uuid, from_day date, to_day date)
returns table (day date, event text, n bigint)
language sql stable security definer set search_path = '' as $$
  select e.day, e.event, count(*) from public.analytics_events e
  where e.company_id = cid and e.day between from_day and to_day
    and (private.owns_company(cid) or private.has_perm('analytics.view'))
  group by 1, 2 order by 1;
$$;
create or replace function public.platform_stats(from_day date, to_day date)
returns table (day date, event text, n bigint)
language sql stable security definer set search_path = '' as $$
  select e.day, e.event, count(*) from public.analytics_events e
  where e.day between from_day and to_day and private.has_perm('dashboard.view')
  group by 1, 2 order by 1;
$$;
create or replace function public.top_listings(from_day date, to_day date, lim int default 8)
returns table (kind text, id uuid, views bigint)
language sql stable security definer set search_path = '' as $$
  select k, i, count(*) from (
    select case when e.package_id is not null then 'package' when e.hotel_id is not null then 'hotel' when e.vehicle_id is not null then 'vehicle' else 'company' end as k,
      coalesce(e.package_id, e.hotel_id, e.vehicle_id, e.company_id) as i
    from public.analytics_events e
    where e.event in ('company_view','package_view','hotel_view','vehicle_view') and e.day between from_day and to_day
      and private.has_perm('dashboard.view')
  ) x group by 1, 2 order by 3 desc limit least(lim, 50);
$$;
grant execute on function public.company_stats(uuid, date, date), public.platform_stats(date, date), public.top_listings(date, date, int) to authenticated;

-- 6. Newsletter ----------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text not null unique check (char_length(email) between 5 and 200),
  consent boolean not null check (consent),
  status text not null default 'subscribed' check (status in ('subscribed','unsubscribed')),
  source text,
  created_at timestamptz not null default now()
);
alter table public.newsletter_subscribers enable row level security;
create policy "newsletter insert" on public.newsletter_subscribers for insert to anon, authenticated with check (status = 'subscribed' and consent);
create policy "newsletter read" on public.newsletter_subscribers for select to authenticated using ((select private.has_perm('marketing.manage')));
create policy "newsletter update" on public.newsletter_subscribers for update to authenticated using ((select private.has_perm('marketing.manage')));

-- 7. Dashboard aggregates for admins -----------------------------------------------
create or replace function public.admin_overview(from_ts timestamptz, to_ts timestamptz)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when not private.has_perm('dashboard.view') then null else jsonb_build_object(
    'companies_total', (select count(*) from public.companies where not is_sample),
    'companies_approved', (select count(*) from public.companies where status = 'approved' and not is_sample),
    'companies_pending', (select count(*) from public.companies where status = 'pending'),
    'companies_rejected', (select count(*) from public.companies where status = 'rejected'),
    'companies_verified', (select count(*) from public.companies where licence_verified and not is_sample),
    'companies_new', (select count(*) from public.companies where created_at between from_ts and to_ts and not is_sample),
    'packages_total', (select count(*) from public.packages where not is_sample),
    'packages_published', (select count(*) from public.packages where status = 'published' and not is_sample),
    'packages_draft', (select count(*) from public.packages where status = 'draft'),
    'hotels_published', (select count(*) from public.hotels where status = 'published' and not is_sample),
    'vehicles_published', (select count(*) from public.vehicles where status = 'published' and not is_sample),
    'customers_total', (select count(*) from public.profiles where role = 'customer'),
    'customers_new', (select count(*) from public.profiles where role = 'customer' and created_at between from_ts and to_ts),
    'enquiries_total', (select count(*) from public.enquiries),
    'enquiries_period', (select count(*) from public.enquiries where created_at between from_ts and to_ts),
    'enquiries_new', (select count(*) from public.enquiries where status = 'new'),
    'bookings_period', (select count(*) from public.enquiries where kind = 'booking' and created_at between from_ts and to_ts),
    'reviews_pending', (select count(*) from public.reviews where status = 'pending'),
    'bids_pending', (select count(*) from public.rank_claims where status = 'pending'),
    'bids_revenue_period', (select coalesce(sum(amount), 0) from public.rank_claims where status = 'active' and confirmed_at between from_ts and to_ts),
    'bids_revenue_total', (select coalesce(sum(amount), 0) from public.rank_claims r join public.companies c on c.id = r.company_id where r.status = 'active' and not c.is_sample),
    'newsletter', (select count(*) from public.newsletter_subscribers where status = 'subscribed'),
    'by_county', (select coalesce(jsonb_agg(x order by x.n desc), '[]') from (select co.name, count(*) n from public.companies c join public.locations l on l.id = c.location_id join public.counties co on co.id = l.county_id where c.status = 'approved' group by co.name order by 2 desc limit 10) x),
    'by_category', (select coalesce(jsonb_agg(x order by x.n desc), '[]') from (select cat.name, count(*) n from public.companies c join public.categories cat on cat.id = c.category_id where c.status = 'approved' group by cat.name) x),
    'registrations', (select coalesce(jsonb_agg(x order by x.d), '[]') from (select (created_at at time zone 'Africa/Nairobi')::date d, count(*) filter (where role = 'company') companies, count(*) filter (where role = 'customer') customers from public.profiles where created_at between from_ts and to_ts group by 1) x),
    'enquiries_by_day', (select coalesce(jsonb_agg(x order by x.d), '[]') from (select (created_at at time zone 'Africa/Nairobi')::date d, count(*) n from public.enquiries where created_at between from_ts and to_ts group by 1) x)
  ) end;
$$;
grant execute on function public.admin_overview(timestamptz, timestamptz) to authenticated;

revoke execute on function public.company_stats(uuid, date, date), public.platform_stats(date, date), public.top_listings(date, date, int), public.admin_overview(timestamptz, timestamptz), public.my_permissions() from public, anon;
grant execute on function public.company_stats(uuid, date, date), public.platform_stats(date, date), public.top_listings(date, date, int), public.admin_overview(timestamptz, timestamptz), public.my_permissions() to authenticated;

-- 8. Super administrator ------------------------------------------------------------
update public.profiles set role = 'admin', admin_role = 'super_admin'
where id = (select id from auth.users where lower(email) = 'tourscompaniesinkenya@gmail.com' and email_confirmed_at is not null);

-- audit actor joins to profiles for display
alter table public.audit_logs drop constraint if exists audit_logs_actor_id_fkey;
alter table public.audit_logs add constraint audit_logs_actor_id_fkey foreign key (actor_id) references public.profiles(id) on delete set null;
alter table public.companies drop constraint if exists companies_owner_id_fkey;
alter table public.companies add constraint companies_owner_id_fkey foreign key (owner_id) references public.profiles(id) on delete set null;
