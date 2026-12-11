-- Website pages and blog posts written in the rich-text editor (HTML, sanitised by the app before saving and again when shown).
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 160),
  excerpt text,
  content text not null default '',
  cover_url text,
  meta_title text,
  meta_description text,
  status text not null default 'draft' check (status in ('draft','published')),
  show_in_footer boolean not null default false,
  sort int not null default 100,
  author_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 160),
  excerpt text,
  content text not null default '',
  cover_url text,
  category text,
  tags text[] not null default '{}',
  meta_title text,
  meta_description text,
  status text not null default 'draft' check (status in ('draft','published')),
  featured boolean not null default false,
  published_at timestamptz,
  author_id uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_published_idx on public.posts (status, published_at desc);

create or replace function private.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now();
  if tg_table_name = 'posts' and new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new; end $$;
drop trigger if exists pages_touch on public.pages;
create trigger pages_touch before insert or update on public.pages for each row execute function private.touch_updated_at();
drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before insert or update on public.posts for each row execute function private.touch_updated_at();

alter table public.pages enable row level security;
alter table public.posts enable row level security;

create policy pages_public_read on public.pages for select using (status = 'published' or private.has_perm('content.manage'));
create policy pages_staff_insert on public.pages for insert with check (private.has_perm('content.manage'));
create policy pages_staff_update on public.pages for update using (private.has_perm('content.manage')) with check (private.has_perm('content.manage'));
create policy pages_staff_delete on public.pages for delete using (private.has_perm('content.manage'));

create policy posts_public_read on public.posts for select using (status = 'published' or private.has_perm('content.manage'));
create policy posts_staff_insert on public.posts for insert with check (private.has_perm('content.manage'));
create policy posts_staff_update on public.posts for update using (private.has_perm('content.manage')) with check (private.has_perm('content.manage'));
create policy posts_staff_delete on public.posts for delete using (private.has_perm('content.manage'));

grant select on public.pages, public.posts to anon, authenticated;
grant insert, update, delete on public.pages, public.posts to authenticated;
