-- Travel Planner layout, plus each company's choices for its itinerary:
-- which photo goes where (cover, feature, one per day) and the stops shown on the route map.
alter table public.packages drop constraint if exists packages_itinerary_template_check;
alter table public.packages add constraint packages_itinerary_template_check
  check (itinerary_template in ('safari', 'minimal', 'journal', 'luxury', 'coastal', 'corporate', 'poster', 'signature', 'quick', 'planner'));

alter table public.packages add column if not exists itinerary_images jsonb;
alter table public.packages add column if not exists itinerary_route text[];

alter table public.packages drop constraint if exists packages_itinerary_images_check;
alter table public.packages add constraint packages_itinerary_images_check
  check (itinerary_images is null or (jsonb_typeof(itinerary_images) = 'object' and pg_column_size(itinerary_images) < 20000));
alter table public.packages drop constraint if exists packages_itinerary_route_check;
alter table public.packages add constraint packages_itinerary_route_check
  check (itinerary_route is null or cardinality(itinerary_route) <= 20);
