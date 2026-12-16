-- Growth tools for the 2027 sales plan:
--   Founding Member offer (Gold yearly at KSh 18,000, first 100), referrals, sales pipeline,
--   one-tap claim links, outreach log (leads reports and renewal reminders), featured departures.

------------------------------------------------------------------ Founding members + referrals
alter table public.memberships add column if not exists founding boolean not null default false;
alter table public.memberships add column if not exists referred_by uuid references public.companies(id) on delete set null;
alter table public.memberships add column if not exists referral_bonus boolean not null default false;

alter table public.companies add column if not exists referral_code text;
update public.companies set referral_code = upper(substr(md5(id::text || 'tck'), 1, 6)) where referral_code is null;
create unique index if not exists companies_referral_code_key on public.companies(referral_code);

create or replace function private.company_referral_code() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.referral_code is null then new.referral_code := upper(substr(md5(new.id::text || 'tck'), 1, 6)); end if;
  return new;
end $$;
drop trigger if exists companies_referral_code on public.companies;
create trigger companies_referral_code before insert on public.companies for each row execute function private.company_referral_code();

create or replace function private.founding_price() returns integer language sql immutable set search_path = '' as $$ select 18000 $$;
create or replace function private.founding_limit() returns integer language sql immutable set search_path = '' as $$ select 100 $$;

/** Founding places left: paid, active founding memberships count against the 100. */
create or replace function public.founding_places_left() returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0, private.founding_limit() - (select count(*) from public.memberships where founding and status = 'active' and not complimentary))::int;
$$;
grant execute on function public.founding_places_left() to anon, authenticated;

/** Company id for a referral code (approved companies only). */
create or replace function public.company_by_referral(code text) returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.companies where referral_code = upper(trim(code)) and status = 'approved' limit 1;
$$;
grant execute on function public.company_by_referral(text) to anon, authenticated;

create or replace function private.memberships_price_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and not private.is_admin() then
    if new.founding then
      if new.plan <> 'gold' or new.period <> 'yearly' or new.amount is distinct from private.founding_price() then
        raise exception 'Founding Member price changed; reload pricing' using errcode = '23514';
      end if;
      if public.founding_places_left() <= 0 and not public.is_founding_company(new.company_id) then
        raise exception 'All Founding Member places are taken' using errcode = '23514';
      end if;
    else
      if new.plan not in ('standard','gold','platinum','enterprise') or new.period not in ('monthly','six_months','yearly') then
        raise exception 'Plan no longer available' using errcode = '23514';
      end if;
      if new.amount is distinct from private.list_price(new.plan, new.period) then
        raise exception 'Membership price changed; reload pricing' using errcode = '23514';
      end if;
    end if;
    if new.referred_by = new.company_id then new.referred_by := null; end if;
    new.complimentary := false;
    new.referral_bonus := false;
  end if;
  return new;
end $$;

-- Founding Members get the Verified badge fee waived (documents are still checked).
create or replace function private.verifications_price_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and not private.is_admin() then
    if new.amount = 0 and exists (select 1 from public.memberships m where m.company_id = new.company_id and m.founding and m.status = 'active') then
      return new;
    end if;
    if new.amount is distinct from 5000 then
      raise exception 'Verification price changed; reload form' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

-- Activation also applies the referral bonus: one free month for both, on the new member's first paid plan.
create or replace function public.activate_membership(mid uuid, ref text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare m public.memberships; co text; first_paid boolean; rm uuid;
begin
  if not private.has_perm('finance.manage') then raise exception 'not allowed'; end if;
  select * into m from public.memberships where id = mid for update;
  if m.id is null or m.status <> 'pending' then return 'This request has already been handled.'; end if;
  update public.memberships set status = 'active', starts_at = now(),
    ends_at = case m.period when 'monthly' then now() + interval '1 month' when 'six_months' then now() + interval '6 months' when 'yearly' then now() + interval '1 year' else null end,
    payment_ref = left(ref, 120), confirmed_by = auth.uid()
  where id = mid;
  select name into co from public.companies where id = m.company_id;
  if m.referred_by is not null then
    select not exists (select 1 from public.memberships x where x.company_id = m.company_id and x.id <> m.id and x.status in ('active','expired') and not x.complimentary) into first_paid;
    if first_paid then
      update public.memberships set ends_at = ends_at + interval '1 month', referral_bonus = true where id = mid and ends_at is not null;
      select x.id into rm from public.memberships x where x.company_id = m.referred_by and x.status = 'active' and x.ends_at is not null order by x.ends_at desc limit 1;
      if rm is not null then
        update public.memberships set ends_at = ends_at + interval '1 month', referral_bonus = true where id = rm;
        perform private.notify((select owner_id from public.companies where id = m.referred_by), 'referral.bonus', 'You earned a free month',
          co || ' joined with your referral code. We added one month to your plan.', '/dashboard/company');
      end if;
    end if;
  end if;
  perform private.notify((select owner_id from public.companies where id = m.company_id), 'plan.active', 'Your ' || initcap(m.plan) || ' plan is active', co || ' now has ' || initcap(m.plan) || ' benefits.', '/dashboard/company');
  insert into public.audit_logs (actor_id, action, entity, entity_id, details) values (auth.uid(), 'membership.activate', 'memberships', mid::text,
    jsonb_build_object('company', co, 'plan', m.plan, 'period', m.period, 'amount', m.amount, 'ref', ref, 'founding', m.founding, 'referred_by', m.referred_by));
  update public.sales_leads set status = 'paid', updated_at = now() where company_id = m.company_id;
  return 'ok';
end $$;

/** Which of these companies are Founding Members (for the profile badge). */
create or replace function public.founding_members_in(ids uuid[]) returns setof uuid language sql stable security definer set search_path = '' as $$
  select distinct m.company_id from public.memberships m
  where m.company_id = any(ids[1:200]) and m.founding and m.status = 'active' and (m.ends_at is null or m.ends_at > now());
$$;
grant execute on function public.founding_members_in(uuid[]) to anon, authenticated;

------------------------------------------------------------------ Sales pipeline
create table if not exists public.sales_leads (
  company_id uuid primary key references public.companies(id) on delete cascade,
  status text not null default 'new' check (status in ('new','messaged','replied','claimed','trial','paid','declined')),
  next_follow_up date,
  notes text check (char_length(notes) <= 4000),
  no_reports boolean not null default false,
  last_contact_at timestamptz,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.sales_leads enable row level security;
drop policy if exists "sales leads staff" on public.sales_leads;
create policy "sales leads staff" on public.sales_leads for all to authenticated
  using ((select private.has_perm('companies.manage'))) with check ((select private.has_perm('companies.manage')));

------------------------------------------------------------------ Outreach log (leads reports, renewal reminders)
create table if not exists public.outreach_log (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null check (kind in ('leads_report','renewal_14','renewal_3','claim_message','offer_message')),
  period_key text not null,
  channel text not null check (channel in ('email','whatsapp')),
  sent_by uuid references public.profiles(id) on delete set null,
  sent_at timestamptz not null default now(),
  unique (company_id, kind, period_key, channel)
);
alter table public.outreach_log enable row level security;
drop policy if exists "outreach staff" on public.outreach_log;
create policy "outreach staff" on public.outreach_log for all to authenticated
  using ((select private.has_perm('companies.manage')) or (select private.has_perm('finance.view')))
  with check ((select private.has_perm('companies.manage')) or (select private.has_perm('finance.view')));

/** Monthly leads report: one row per approved, non-sample company for the month starting at month_start. */
create or replace function public.monthly_leads_report(month_start date)
returns table(company_id uuid, name text, slug text, email text, phone text, whatsapp text, owner_email text, owner_name text,
  county text, plan_level int, views bigint, whatsapp_clicks bigint, phone_clicks bigint, enquiries bigint, no_reports boolean)
language sql stable security definer set search_path = '' as $$
  with ev as (
    select e.company_id,
      count(*) filter (where e.event in ('company_view','package_view','hotel_view','vehicle_view')) views,
      count(*) filter (where e.event = 'whatsapp_click') wa,
      count(*) filter (where e.event = 'phone_click') ph
    from public.analytics_events e
    where e.day >= month_start and e.day < (month_start + interval '1 month')::date and e.company_id is not null
    group by 1
  ), enq as (
    select q.company_id, count(*) n from public.enquiries q
    where q.created_at >= month_start and q.created_at < month_start + interval '1 month' group by 1
  )
  select c.id, c.name, c.slug, c.email, c.phone, c.whatsapp, p.email, p.full_name,
    (select ct.name from public.locations l join public.counties ct on ct.id = l.county_id where l.id = c.location_id),
    public.plan_level(c.id), coalesce(ev.views, 0), coalesce(ev.wa, 0), coalesce(ev.ph, 0), coalesce(enq.n, 0),
    coalesce(sl.no_reports, false)
  from public.companies c
  left join public.profiles p on p.id = c.owner_id
  left join ev on ev.company_id = c.id
  left join enq on enq.company_id = c.id
  left join public.sales_leads sl on sl.company_id = c.id
  where c.status = 'approved' and not c.is_sample
    and (private.has_perm('companies.manage') or private.has_perm('analytics.view'))
  order by coalesce(ev.views, 0) desc, c.name;
$$;

------------------------------------------------------------------ One-tap claim links
create table if not exists private.app_secrets (name text primary key, value text not null);
insert into private.app_secrets (name, value) values ('claim_link', encode(extensions.gen_random_bytes(32), 'hex')) on conflict (name) do nothing;
revoke all on private.app_secrets from public, anon, authenticated;

create or replace function private.claim_token_for(cid uuid) returns text language sql stable security definer set search_path = '' as $$
  select substr(encode(extensions.hmac(cid::text, (select value from private.app_secrets where name = 'claim_link'), 'sha256'), 'hex'), 1, 24);
$$;

/** Staff: the token for a company's one-tap claim link (sent only to the number on the listing). */
create or replace function public.claim_link_token(cid uuid) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_perm('companies.manage') then raise exception 'not allowed'; end if;
  return private.claim_token_for(cid);
end $$;

/** Is this token valid for this company? (Lets the claim page show the one-tap form.) */
create or replace function public.claim_token_valid(cid uuid, token text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(length(token) = 24 and token = private.claim_token_for(cid), false);
$$;
grant execute on function public.claim_token_valid(uuid, text) to anon, authenticated;

/** Signed-in user claims a listing with a valid one-tap link: approved straight away. */
create or replace function public.claim_with_token(cid uuid, token text, p_name text, p_phone text, p_position text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare co public.companies; uid uuid := auth.uid(); em text;
begin
  if uid is null then return 'Sign in first.'; end if;
  if not public.claim_token_valid(cid, token) then return 'This claim link is not valid. Ask us for a new one.'; end if;
  select * into co from public.companies where id = cid for update;
  if co.id is null or co.status <> 'approved' or co.is_sample then return 'This listing cannot be claimed.'; end if;
  if co.owner_id is not null then return case when co.owner_id = uid then 'ok' else 'This listing already has an owner.' end; end if;
  if exists (select 1 from public.companies where owner_id = uid) then return 'Your account already manages another listing. One account can manage one company.'; end if;
  if char_length(coalesce(trim(p_name), '')) < 2 or char_length(coalesce(trim(p_phone), '')) < 7 then return 'Add your name and phone number.'; end if;
  select email into em from auth.users where id = uid;
  update public.companies set owner_id = uid where id = cid;
  update public.profiles set role = 'company' where id = uid and role = 'customer';
  insert into public.listing_claims (company_id, user_id, full_name, position, phone, email, evidence, status, review_note, reviewed_at)
    values (cid, uid, left(trim(p_name), 120), left(p_position, 80), left(trim(p_phone), 30), left(coalesce(em, 'unknown@example.com'), 200),
      'One-tap claim link sent to the listing''s own number', 'approved', 'Approved by one-tap claim link', now());
  update public.listing_claims set status = 'rejected', reviewed_at = now(), review_note = 'Listing claimed with a one-tap link.'
    where company_id = cid and status = 'pending' and user_id <> uid;
  insert into public.sales_leads (company_id, status, updated_at) values (cid, 'claimed', now())
    on conflict (company_id) do update set status = case when public.sales_leads.status in ('paid','trial') then public.sales_leads.status else 'claimed' end, updated_at = now();
  insert into public.audit_logs (actor_id, action, entity, entity_id, details) values (uid, 'claim.one_tap', 'companies', cid::text, jsonb_build_object('company', co.name));
  perform private.notify_staff('companies.manage', 'claim.one_tap', 'Listing claimed', co.name || ' was claimed with a one-tap link.', '/admin/sales');
  return 'ok';
end $$;
grant execute on function public.claim_with_token(uuid, text, text, text, text) to authenticated;

------------------------------------------------------------------ Featured departures (KSh 500 a week)
create table if not exists public.departure_promotions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  departure_id uuid not null references public.departures(id) on delete cascade,
  weeks int not null check (weeks between 1 and 8),
  amount int not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  payment_ref text check (char_length(payment_ref) <= 120),
  confirmed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists departure_promotions_live_idx on public.departure_promotions(departure_id) where status = 'active';
alter table public.departure_promotions enable row level security;
drop policy if exists "promotions read" on public.departure_promotions;
create policy "promotions read" on public.departure_promotions for select
  using (status = 'active' or (select private.owns_company(company_id)) or (select private.has_perm('finance.view')));
drop policy if exists "promotions owner insert" on public.departure_promotions;
create policy "promotions owner insert" on public.departure_promotions for insert to authenticated
  with check ((select private.owns_company(company_id)) and status = 'pending'
    and amount = weeks * 500
    and exists (select 1 from public.departures d join public.packages p on p.id = d.package_id where d.id = departure_id and p.company_id = departure_promotions.company_id));
drop policy if exists "promotions staff" on public.departure_promotions;
create policy "promotions staff" on public.departure_promotions for update to authenticated
  using ((select private.has_perm('finance.manage'))) with check ((select private.has_perm('finance.manage')));

create or replace function public.activate_promotion(pid uuid, ref text default null) returns text language plpgsql security definer set search_path = '' as $$
declare pr public.departure_promotions;
begin
  if not private.has_perm('finance.manage') then raise exception 'not allowed'; end if;
  select * into pr from public.departure_promotions where id = pid for update;
  if pr.id is null or pr.status <> 'pending' then return 'This request has already been handled.'; end if;
  update public.departure_promotions set status = 'active', starts_at = now(), ends_at = now() + make_interval(weeks => pr.weeks),
    payment_ref = left(ref, 120), confirmed_by = auth.uid() where id = pid;
  perform private.notify((select owner_id from public.companies where id = pr.company_id), 'promo.active', 'Your departure is featured',
    'It now shows first on the departures page for ' || pr.weeks || ' week' || case when pr.weeks = 1 then '' else 's' end || '.', '/dashboard/company/packages');
  insert into public.audit_logs (actor_id, action, entity, entity_id, details) values (auth.uid(), 'promotion.activate', 'departure_promotions', pid::text, jsonb_build_object('amount', pr.amount, 'weeks', pr.weeks, 'ref', ref));
  return 'ok';
end $$;

create or replace function private.notify_promotion() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_staff('finance.manage', 'promo.request', 'Featured departure request',
    (select name from public.companies where id = new.company_id) || ' wants to feature a departure for ' || new.weeks || ' week(s)', '/admin/promotions');
  return new;
end $$;
drop trigger if exists departure_promotions_notify on public.departure_promotions;
create trigger departure_promotions_notify after insert on public.departure_promotions for each row execute function private.notify_promotion();

/** Staff: claim tokens for a page of companies at once (sales pipeline). */
create or replace function public.claim_link_tokens(ids uuid[]) returns table(company_id uuid, token text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_perm('companies.manage') then raise exception 'not allowed'; end if;
  return query select c.id, private.claim_token_for(c.id) from public.companies c where c.id = any(ids[1:200]);
end $$;

-- Founding renewals: a company that has been a Founding Member renews at the founding price even when all places are taken.
create or replace function public.founding_places_left() returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0, private.founding_limit() - (select count(distinct company_id) from public.memberships where founding and status in ('active','expired') and not complimentary))::int;
$$;
create or replace function public.is_founding_company(cid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships where company_id = cid and founding and status in ('active','expired') and not complimentary);
$$;
grant execute on function public.is_founding_company(uuid) to authenticated;
-- (memberships_price_guard: the places check is skipped when public.is_founding_company(new.company_id).)
