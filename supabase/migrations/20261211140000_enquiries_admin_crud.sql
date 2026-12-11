-- Admin CRUD for enquiries (applied via MCP on 2026-12-11)
insert into public.permissions (slug, name, grp) values ('enquiries.manage', 'Add, edit and delete enquiries', 'Customers') on conflict (slug) do nothing;
insert into public.admin_role_permissions (role_slug, permission_slug)
  select r, 'enquiries.manage' from unnest(array['directory_manager','support_agent']) r
  on conflict do nothing;

drop policy if exists "enquiries owner update" on public.enquiries;
create policy "enquiries owner update" on public.enquiries for update to authenticated
  using ((select private.owns_company(company_id)) or (select private.has_perm('enquiries.manage')))
  with check ((select private.owns_company(company_id)) or (select private.has_perm('enquiries.manage')));

create policy "enquiries staff insert" on public.enquiries for insert to authenticated
  with check ((select private.has_perm('enquiries.manage')));

create policy "enquiries staff delete" on public.enquiries for delete to authenticated
  using ((select private.has_perm('enquiries.manage')));
