-- Which map an itinerary's route uses: 'kenya', 'world', or null for automatic (world when a stop is outside Kenya).
alter table public.packages add column if not exists itinerary_map text;
alter table public.packages drop constraint if exists packages_itinerary_map_check;
alter table public.packages add constraint packages_itinerary_map_check check (itinerary_map is null or itinerary_map in ('kenya', 'world'));
