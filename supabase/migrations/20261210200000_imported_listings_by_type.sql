-- Applied as imported_listings_by_type: categories for air charter, tour guides and conference & events;
-- re-categorise imported companies; create hotel listings for imported hotels and lodges;
-- the tour company directory leaves out hotels unless the Hotels & Lodges category is chosen.
insert into public.categories (slug, name, description, icon, sort) values
  ('air-charter', 'Air Charter', 'Charter flights and air safaris', 'plane', 8),
  ('tour-guides', 'Tour Guides', 'Licensed guides and guiding services', 'users', 9),
  ('conference-events', 'Conference & Events', 'Venues and conference organisers', 'building', 10)
on conflict (slug) do nothing;

update public.companies c set category_id = cat.id
from public.company_sources cs, public.categories cat
where cs.company_id = c.id
  and cat.slug = case cs.source->>'primary_category'
    when 'Air charter' then 'air-charter' when 'Tour guides' then 'tour-guides' when 'Conference providers' then 'conference-events' end;

insert into public.hotels (company_id, slug, name, hotel_type, summary, description, location_id, address, phone, email, status)
select c.id, c.slug, c.name,
  case when c.name ~* '\mcamps?\M' then 'Tented camp' when c.name ~* '\mlodges?\M' then 'Lodge' when c.name ~* '\mresorts?\M' then 'Resort'
       when c.name ~* '\mvillas?\M' then 'Villa' when c.name ~* '\mcottages?\M' then 'Cottage' when c.name ~* '\mapartments?\M' then 'Apartment'
       when c.name ~* 'guest ?house' then 'Guest house' else 'Hotel' end,
  c.tagline, c.description, c.location_id, c.address, c.phone, c.email, 'published'
from public.companies c join public.company_sources cs on cs.company_id = c.id
where cs.source->>'primary_category' = 'Hotels & lodges' and not exists (select 1 from public.hotels h where h.company_id = c.id)
on conflict (slug) do nothing;
-- search_companies: see the applied migration; when no category is chosen, hotels-lodges companies are excluded.
