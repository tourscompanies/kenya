-- Staff-reviewed, time-limited badge partnerships.
create table public.company_badge_features (
  company_id uuid primary key references public.companies(id) on delete cascade,
  backlink_url text not null check (backlink_url ~ '^https://[^[:space:]]+$'),
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  approved_by uuid references auth.users(id) on delete set null
);
alter table public.company_badge_features enable row level security;
revoke all on public.company_badge_features from anon, authenticated;
grant select on public.company_badge_features to authenticated;
create policy "Staff read badge features" on public.company_badge_features for select to authenticated
  using (exists (select 1 from public.my_permissions() where permission='listings.feature'));

create function public.admin_badge_feature(p_company uuid, p_backlink text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.my_permissions() where permission='listings.feature') then
    raise exception 'Permission denied';
  end if;
  if p_backlink is null then
    update public.company_badge_features set expires_at=now() where company_id=p_company;
    return;
  end if;
  if p_backlink !~ '^https://[^[:space:]]+$' or length(p_backlink)>2048 then
    raise exception 'Invalid backlink URL';
  end if;
  if not exists (select 1 from public.companies where id=p_company and status='approved') then
    raise exception 'Company must be approved';
  end if;
  if exists (select 1 from public.company_badge_features where company_id=p_company and expires_at>now()) then
    raise exception 'Feature is already active';
  end if;
  insert into public.company_badge_features(company_id,backlink_url,starts_at,expires_at,approved_by)
  values(p_company,p_backlink,now(),now()+interval '1 month',auth.uid())
  on conflict(company_id) do update set backlink_url=excluded.backlink_url,
    starts_at=excluded.starts_at,expires_at=excluded.expires_at,approved_by=excluded.approved_by;
end;
$$;
revoke all on function public.admin_badge_feature(uuid,text) from public, anon;
grant execute on function public.admin_badge_feature(uuid,text) to authenticated;

create function public.badge_featured_companies(lim integer default 24, off integer default 0)
returns table(id uuid, slug text, name text, tagline text, logo_url text, cover_url text, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id,c.slug,c.name,c.tagline,c.logo_url,c.cover_url,f.expires_at
  from public.company_badge_features f join public.companies c on c.id=f.company_id
  where c.status='approved' and f.expires_at>now()
  order by f.starts_at desc,c.id
  limit greatest(1,least(lim,100)) offset greatest(0,off);
$$;
revoke all on function public.badge_featured_companies(integer,integer) from public;
grant execute on function public.badge_featured_companies(integer,integer) to anon, authenticated;
