-- Adjust staff-awarded ranking credit without rewriting customer payments.
create or replace function public.edit_top100_credit(p_id uuid, p_amount integer, p_expected integer)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.rank_claims;
begin
  if auth.uid() is null or not (private.has_perm('finance.manage') or private.has_perm('listings.feature')) then
    raise exception 'not allowed' using errcode='42501';
  end if;
  if p_amount is null or p_amount < 100 or p_amount > 10000000 then return 'Enter an amount between KSh 100 and KSh 10,000,000.'; end if;
  select * into r from public.rank_claims where id=p_id for update;
  if not found or not r.complimentary or r.payment_provider is distinct from 'complimentary' or r.status <> 'active' then
    return 'Only active complimentary ranking credits can be edited. Paid records are unchanged.';
  end if;
  if r.amount is distinct from p_expected then return 'The amount has changed. Reload before editing.'; end if;
  if r.amount = p_amount then return 'ok'; end if;
  update public.rank_claims set amount=p_amount where id=r.id;
  insert into public.audit_logs(actor_id,action,entity,entity_id,details)
  values(auth.uid(),'bid.credit.edit','rank_claims',r.id::text,jsonb_build_object('company_id',r.company_id,'scope',r.scope,'scope_slug',r.scope_slug,'old_amount',r.amount,'new_amount',p_amount));
  return 'ok';
end;
$$;
revoke all on function public.edit_top100_credit(uuid,integer,integer) from public,anon;
grant execute on function public.edit_top100_credit(uuid,integer,integer) to authenticated;

-- Public breakdown of ranking value, distinguishing paid bids and staff credits.
create or replace function public.rank_credit_totals(p_scope text,p_slug text,p_ids uuid[],p_since timestamptz default null)
returns table(company_id uuid, credit bigint)
language sql stable security invoker set search_path = '' as $$
  select r.company_id, sum(r.amount)::bigint
  from public.rank_claims r join public.companies c on c.id=r.company_id and c.status='approved'
  where r.status='active' and r.complimentary and r.scope=p_scope
    and (p_scope='overall' or r.scope_slug=p_slug)
    and r.company_id=any(p_ids)
    and (p_since is null or r.confirmed_at>=p_since)
  group by r.company_id;
$$;
grant execute on function public.rank_credit_totals(text,text,uuid[],timestamptz) to anon,authenticated;

-- Latest paid activity must not report complimentary credit as a customer payment.
create or replace function public.rank_activity(lim integer default 12)
returns table(company_name text, company_slug text, scope text, scope_slug text, amount integer, confirmed_at timestamptz)
language sql stable set search_path = 'public' as $$
  select c.name,c.slug,rc.scope,rc.scope_slug,rc.amount,rc.confirmed_at
  from rank_claims rc join companies c on c.id=rc.company_id and c.status='approved'
  where rc.status='active' and not rc.complimentary
  order by rc.confirmed_at desc nulls last
  limit greatest(1,least(lim,50));
$$;
