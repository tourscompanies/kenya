-- Existing membership amounts and lifetime benefits remain untouched.
alter table public.memberships drop constraint memberships_plan_check;
alter table public.memberships add constraint memberships_plan_check check (plan in ('standard','gold','platinum','lifetime','enterprise'));

create or replace function private.list_price(plan text, period text) returns integer
language sql immutable set search_path = '' as $$
  select case when plan = 'lifetime' then 30500
    else (round((case plan when 'standard' then 1500 when 'gold' then 3500 when 'platinum' then 6500 when 'enterprise' then 15000 else 0 end)
      * (case period when 'six_months' then 5.4 when 'yearly' then 9.6 else 1 end) / 10.0) * 10)::int end;
$$;
-- Reject stale or altered quoted prices rather than silently charging a different amount.
create or replace function private.memberships_price_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and not private.is_admin() then
    if new.plan not in ('standard','gold','platinum','enterprise') or new.period not in ('monthly','six_months','yearly') then
      raise exception 'Plan no longer available' using errcode='23514';
    end if;
    if new.amount is distinct from private.list_price(new.plan,new.period) then
      raise exception 'Membership price changed; reload pricing' using errcode='23514';
    end if;
    new.complimentary := false;
  end if;
  return new;
end;
$$;
create or replace function private.verifications_price_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and not private.is_admin() and new.amount is distinct from 5000 then
    raise exception 'Verification price changed; reload form' using errcode='23514';
  end if;
  return new;
end;
$$;
CREATE OR REPLACE FUNCTION public.plan_level(cid uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(max(case m.plan when 'standard' then 1 when 'gold' then 2 when 'enterprise' then 4 else 3 end), 0)
  from public.memberships m
  where m.company_id = cid and m.status = 'active' and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now());
$function$
;
CREATE OR REPLACE FUNCTION public.admin_promote(ids uuid[], kind text, plan text DEFAULT NULL::text, months integer DEFAULT NULL::integer, scope text DEFAULT 'overall'::text, scope_slug text DEFAULT NULL::text, amount integer DEFAULT NULL::integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cid uuid; n int := 0; top bigint; amt int; co record;
begin
  if not private.has_perm('listings.feature') then raise exception 'not allowed'; end if;
  if coalesce(array_length(ids, 1), 0) = 0 or array_length(ids, 1) > 200 then return 0; end if;
  if kind = 'top100' then
    if scope not in ('overall','category','county') or ((scope = 'overall') <> (scope_slug is null)) then raise exception 'bad board'; end if;
    select coalesce(max(s), 0) into top from (select sum(r.amount) s from public.rank_claims r where r.status = 'active' and r.scope = admin_promote.scope
      and (admin_promote.scope = 'overall' or r.scope_slug = admin_promote.scope_slug) group by r.company_id) x;
  end if;
  foreach cid in array ids loop
    select id, name, owner_id into co from public.companies where id = cid;
    continue when co.id is null;
    if kind = 'plan' then
      if plan not in ('standard','gold','platinum','enterprise') then raise exception 'bad plan'; end if;
      insert into public.memberships (company_id, plan, period, amount, status, starts_at, ends_at, payment_ref, confirmed_by, complimentary)
      values (cid, plan, case when plan = 'lifetime' then 'lifetime' when coalesce(months, 12) >= 12 then 'yearly' when months >= 6 then 'six_months' else 'monthly' end,
        0, 'active', now(), case when plan = 'lifetime' or months is null then null else now() + make_interval(months => months) end,
        'Complimentary (granted by staff)', auth.uid(), true);
      perform private.notify(co.owner_id, 'plan.active', initcap(plan) || ' plan added', co.name || ' now has ' || initcap(plan) || ' benefits.', '/dashboard/company');
    elsif kind = 'unplan' then
      update public.memberships set status = 'cancelled', confirmed_by = auth.uid() where company_id = cid and complimentary and status in ('pending','active');
    elsif kind = 'top100' then
      -- amount given: use it; otherwise place above the current #1 on that board
      amt := greatest(100, least(10000000, coalesce(admin_promote.amount, (top + 100 * (array_length(ids, 1) - n))::int)));
      insert into public.rank_claims (company_id, scope, scope_slug, amount, status, payment_provider, payment_ref, created_by, confirmed_at, complimentary)
      values (cid, admin_promote.scope, admin_promote.scope_slug, amt, 'active', 'complimentary', 'Granted by staff', auth.uid(), now(), true);
      perform private.notify(co.owner_id, 'bid.active', 'Added to the Top 100', co.name || ' was placed on the Top 100 board.', '/top-companies');
    elsif kind = 'untop' then
      update public.rank_claims set status = 'rejected' where company_id = cid and complimentary and status = 'active'
        and rank_claims.scope = admin_promote.scope and (admin_promote.scope = 'overall' or rank_claims.scope_slug = admin_promote.scope_slug);
    else raise exception 'bad kind';
    end if;
    n := n + 1;
  end loop;
  insert into public.audit_logs (actor_id, action, entity, details)
  values (auth.uid(), 'promote.' || kind, 'companies', jsonb_build_object('ids', ids, 'plan', plan, 'months', months, 'scope', scope, 'slug', scope_slug, 'amount', amount));
  return n;
end $function$
;
CREATE OR REPLACE FUNCTION public.featured_members(min_level integer DEFAULT 3, county_slug text DEFAULT NULL::text, lim integer DEFAULT 8, cat_slug text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, slug text, name text, tagline text, logo_url text, cover_url text, category text, location text, plan_level integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  -- Paid or complimentary plan at min_level or above, or picked as Featured by staff
  select c.id, c.slug, c.name, c.tagline, c.logo_url, c.cover_url, cat.name, l.name, public.plan_level(c.id)
  from public.companies c
  left join public.categories cat on cat.id = case when cat_slug is null then c.category_id else (select id from public.categories where slug = cat_slug) end
  left join public.locations l on l.id = c.location_id
  left join public.counties co on co.id = l.county_id
  where c.status = 'approved' and (public.plan_level(c.id) >= min_level or c.featured or array_position((select o.company_ids from public.company_display_orders o where o.kind='featured' and o.board=case when cat_slug is not null then 'category:'||cat_slug when county_slug is not null then 'county:'||county_slug else 'overall' end), c.id) is not null)
    and (county_slug is null or co.slug = county_slug)
    and (cat_slug is null or cat.id = any(c.category_ids))
  order by array_position((select o.company_ids from public.company_display_orders o where o.kind='featured' and o.board=case when cat_slug is not null then 'category:'||cat_slug when county_slug is not null then 'county:'||county_slug else 'overall' end), c.id) asc nulls last,
    public.plan_level(c.id) desc, c.featured desc, c.name, c.id
  limit greatest(1, least(lim, 24));
$function$
;
CREATE OR REPLACE FUNCTION public.company_order_candidates(p_kind text, p_board text)
 RETURNS TABLE(id uuid, name text, slug text, logo_url text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select c.id,c.name,c.slug,c.logo_url
  from public.companies c
  left join public.locations l on l.id=c.location_id
  left join public.counties co on co.id=l.county_id
  where c.status='approved'
    and (p_board='overall' or (p_board like 'category:%' and exists(select 1 from public.categories ca where ca.slug=split_part(p_board,':',2) and ca.id=any(c.category_ids))) or (p_board like 'county:%' and co.slug=split_part(p_board,':',2)))
    and p_kind in ('top100','featured') and exists (select 1 from public.my_permissions() where permission='listings.feature')
  order by c.name,c.id;
$function$
;
