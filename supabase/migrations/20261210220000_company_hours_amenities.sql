alter table public.companies add column if not exists amenities text[] not null default '{}';
alter table public.companies add column if not exists opening_hours jsonb;
alter table public.companies add constraint companies_amenities_max check (cardinality(amenities) <= 40);
