-- Applied via MCP on 2026-12-11 (migration "category_pages"):
-- categories.intro (<= 4000 chars) and categories.meta_description (<= 170 chars), seeded with an
-- introduction and Google description for each of the 10 categories. Editable in Admin → Categories.
alter table public.categories add column if not exists intro text check (char_length(intro) <= 4000);
alter table public.categories add column if not exists meta_description text check (char_length(meta_description) <= 170);
