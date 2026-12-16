-- Partner tours booked on another site (Viator share links). Only staff can set the booking link,
-- so a company cannot send customers away from the site.
alter table public.packages
  add column if not exists booking_url text check (booking_url is null or (booking_url ~ '^https://www\.viator\.com/tours/[A-Za-z0-9/_%.-]+\?[A-Za-z0-9=&_.%-]+$' and char_length(booking_url) <= 500)),
  add column if not exists external_source text check (external_source is null or external_source = 'viator'),
  add column if not exists external_code text check (external_code is null or external_code ~ '^[0-9A-Za-z]{3,30}$'),
  add column if not exists external_rating numeric(2,1) check (external_rating is null or external_rating between 0 and 5),
  add column if not exists external_reviews int check (external_reviews is null or external_reviews >= 0);
create unique index if not exists packages_external_code on public.packages (external_source, external_code);

create or replace function public.packages_guard()
returns trigger language plpgsql set search_path to '' as $$
begin
  if current_user not in ('anon','authenticated') or private.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.featured := false; new.is_sample := false;
    new.booking_url := null; new.external_source := null; new.external_code := null; new.external_rating := null; new.external_reviews := null;
  else
    new.featured := old.featured; new.is_sample := old.is_sample; new.company_id := old.company_id;
    new.booking_url := old.booking_url; new.external_source := old.external_source; new.external_code := old.external_code;
    new.external_rating := old.external_rating; new.external_reviews := old.external_reviews;
  end if;
  return new;
end $$;

-- The partner listing that holds Viator tours.
insert into public.companies (slug, name, tagline, description, category_id, location_id, website, status, services, destinations)
values ('viator-kenya-tours', 'Viator Kenya Tours',
  'Kenya tours you can book online with instant confirmation',
  '<p>Day trips, safaris and experiences across Kenya from local operators, bookable online through Viator, a Tripadvisor company. You get instant confirmation, secure payment in your own currency and, on most tours, free cancellation up to 24 hours before.</p><p>Tour Companies in Kenya may earn a commission when you book through these links, at no extra cost to you.</p>',
  2, 1, 'https://www.viator.com/', 'approved', '{"Day trips","Safaris","Airport transfers","City tours"}', '{"Nairobi","Maasai Mara","Amboseli","Mombasa","Diani","Naivasha","Tsavo"}')
on conflict (slug) do nothing;
