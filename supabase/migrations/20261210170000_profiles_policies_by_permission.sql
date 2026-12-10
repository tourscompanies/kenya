-- Staff see only the profiles their permissions cover.
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or (select private.has_perm('customers.view'))
  or (select private.has_perm('users.manage'))
  or (role = 'admin' and (select private.is_staff()))
  or (role = 'company' and (select private.has_perm('companies.view')))
);
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update" on public.profiles for update to authenticated using (
  id = (select auth.uid()) or (select private.has_perm('users.manage')) or (select private.has_perm('staff.manage'))
);
