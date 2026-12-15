-- Nine HTML itinerary layouts, plus optional custom colours per package (applied to the live database).
alter table public.packages drop constraint if exists packages_itinerary_template_check;
alter table public.packages add constraint packages_itinerary_template_check
  check (itinerary_template in ('safari', 'minimal', 'journal', 'luxury', 'coastal', 'corporate', 'poster', 'signature', 'quick'));
alter table public.packages add column if not exists itinerary_primary text;
alter table public.packages add column if not exists itinerary_accent text;
do $$ begin
  alter table public.packages add constraint packages_itinerary_primary_check check (itinerary_primary is null or itinerary_primary ~ '^#[0-9a-fA-F]{6}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.packages add constraint packages_itinerary_accent_check check (itinerary_accent is null or itinerary_accent ~ '^#[0-9a-fA-F]{6}$');
exception when duplicate_object then null; end $$;
