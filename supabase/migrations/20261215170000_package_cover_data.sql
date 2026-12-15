-- 30 package covers were stored as base64 "data:" URLs (up to ~150 KB each). Every page that showed
-- those trips carried the photos inline in its HTML and again in its page data, making pages 1–2.5 MB.
-- Keep the image bytes in cover_data and point cover_url at a short, cacheable image address instead,
-- served by src/app/media/cover/[id]/[file]/route.ts. A trigger converts any future data: cover too.
alter table public.packages add column if not exists cover_data text;

create or replace function private.package_cover_to_route() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.cover_url like 'data:image/%' then
    new.cover_data := new.cover_url;
    new.cover_url := '/media/cover/' || new.id || '/' || left(md5(new.cover_data), 10) || '.' ||
      case when new.cover_data like 'data:image/png%' then 'png'
           when new.cover_data like 'data:image/webp%' then 'webp'
           when new.cover_data like 'data:image/avif%' then 'avif'
           else 'jpg' end;
  elsif new.cover_url is distinct from old.cover_url and new.cover_url not like '/media/cover/%' then
    new.cover_data := null; -- a normal photo replaced the embedded one
  end if;
  return new;
end $$;

drop trigger if exists package_cover_to_route on public.packages;
create trigger package_cover_to_route before insert or update of cover_url on public.packages
  for each row execute function private.package_cover_to_route();

-- Convert the existing ones (the trigger does the work).
update public.packages set cover_url = cover_url where cover_url like 'data:image/%';
