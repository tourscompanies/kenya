-- Trip type for packages: private trips, group-joining safaris (shared seats on fixed dates) and hikes.
-- Powers the public /group-safaris and /hikes pages.
alter table public.packages
  add column if not exists trip_type text not null default 'private'
  check (trip_type in ('private', 'group_joining', 'hike'));

create index if not exists packages_trip_type_idx on public.packages(trip_type) where status = 'published';
create index if not exists departures_upcoming_idx on public.departures(start_date) where seats_left > 0;

-- Best-guess backfill from existing titles (the part before " · ", which is the company name) and styles; operators can change it in their dashboard.
update public.packages set trip_type = 'group_joining'
  where trip_type = 'private' and (split_part(title, ' · ', 1) ~* '(group|joining)' or travel_style ~* 'group');
update public.packages set trip_type = 'hike'
  where trip_type = 'private' and split_part(title, ' · ', 1) ~* '(hike|hiking)';
