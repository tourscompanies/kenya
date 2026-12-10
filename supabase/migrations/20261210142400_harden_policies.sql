-- Move RLS helpers into a schema the API does not expose. Policies keep working (they reference the functions by id).
create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.is_admin() set schema private;
alter function public.owns_company(uuid) set schema private;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.owns_company(uuid) to anon, authenticated;

create or replace function public.companies_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon','authenticated') or private.is_admin() then return new; end if;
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

-- Only admins (or server roles) can change a role
create or replace function public.profiles_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and current_user in ('anon','authenticated') and not private.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;
create trigger profiles_guard_trg before update on public.profiles
  for each row execute function public.profiles_guard();

-- Trigger-only functions must not be callable over the API
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.companies_guard() from public, anon, authenticated;
revoke execute on function public.profiles_guard() from public, anon, authenticated;
revoke execute on function public.companies_search_update() from public, anon, authenticated;
revoke execute on function public.packages_search_update() from public, anon, authenticated;

-- One permissive policy per role/action
drop policy "categories admin write" on public.categories;
create policy "categories admin insert" on public.categories for insert to authenticated with check ((select private.is_admin()));
create policy "categories admin update" on public.categories for update to authenticated using ((select private.is_admin()));
create policy "categories admin delete" on public.categories for delete to authenticated using ((select private.is_admin()));
drop policy "locations admin write" on public.locations;
create policy "locations admin insert" on public.locations for insert to authenticated with check ((select private.is_admin()));
create policy "locations admin update" on public.locations for update to authenticated using ((select private.is_admin()));
create policy "locations admin delete" on public.locations for delete to authenticated using ((select private.is_admin()));
drop policy "profiles self update" on public.profiles;
drop policy "profiles admin update" on public.profiles;
create policy "profiles update" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));
