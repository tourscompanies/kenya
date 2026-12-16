-- One round trip for "who is signed in" (profile, own company, staff permissions) instead of three.
create or replace function public.viewer_context()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when (select auth.uid()) is null then null else jsonb_build_object(
    'profile', (select jsonb_build_object('full_name', p.full_name, 'role', p.role, 'admin_role', p.admin_role) from public.profiles p where p.id = (select auth.uid())),
    'company', (select jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'status', c.status) from public.companies c where c.owner_id = (select auth.uid()) limit 1),
    'permissions', coalesce((select jsonb_agg(m.permission) from public.my_permissions() m), '[]'::jsonb)
  ) end;
$$;
revoke all on function public.viewer_context() from public;
grant execute on function public.viewer_context() to authenticated;

-- All admin sidebar badges in one query. Staff only; everyone else gets nothing.
create or replace function public.admin_badge_counts()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin') then '{}'::jsonb else jsonb_build_object(
    'pending', (select count(*) from public.companies where status = 'pending'),
    'bids', (select count(*) from public.rank_claims where status = 'pending'),
    'reviews', (select count(*) from public.reviews where status = 'pending'),
    'claims', (select count(*) from public.listing_claims where status = 'pending'),
    'plans', (select count(*) from public.memberships where status = 'pending'),
    'verifs', (select count(*) from public.verifications where status = 'pending'),
    'messages', (select count(*) from public.contact_messages where status = 'new'),
    'shop', (select count(*) from public.shop_orders where status in ('pending', 'paid'))
  ) end;
$$;
revoke all on function public.admin_badge_counts() from public;
grant execute on function public.admin_badge_counts() to authenticated;
