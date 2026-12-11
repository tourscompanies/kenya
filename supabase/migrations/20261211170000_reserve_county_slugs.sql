-- Applied via MCP on 2026-12-11: hotels, vehicles and packages may not take a county slug or "kenya"
-- (those URLs are county listing pages). A short suffix is added automatically.
create or replace function private.avoid_county_slug() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.slug = 'kenya' or exists (select 1 from public.counties c where c.slug = new.slug) then
    new.slug := new.slug || '-' || substr(md5(random()::text), 1, 4);
  end if;
  return new;
end $$;
create trigger hotels_avoid_county_slug before insert or update of slug on public.hotels for each row execute function private.avoid_county_slug();
create trigger vehicles_avoid_county_slug before insert or update of slug on public.vehicles for each row execute function private.avoid_county_slug();
create trigger packages_avoid_county_slug before insert or update of slug on public.packages for each row execute function private.avoid_county_slug();
