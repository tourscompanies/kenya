-- Import of Tour_Companies_Kenya_Consolidated.csv (952 rows) from public.import_companies_csv.
-- Every row is marked draft / licence not independently verified in the source, so companies are created as
-- status 'pending' (not public) for staff to review and approve from /admin/companies.
-- Safe to re-run: rows whose listing_id was already imported are skipped.

begin;
set local tck.bulk_import = 'on';   -- skip one notification per company; a single summary is sent below

with src as (
  select s.*, nullif(trim(s.county), '') as county_n, nullif(trim(s.town), '') as town_n
  from public.import_companies_csv s
  where nullif(trim(s.listing_id), '') is not null
    and not exists (select 1 from public.company_sources cs where cs.listing_id = trim(s.listing_id))
),
cty as (
  select c.id, c.capital, lower(regexp_replace(c.name, '[^A-Za-z]', '', 'g')) as k from public.counties c
),
prepared as (
  select s.*,
    cty.id as county_id,
    coalesce(
      (select l.id from public.locations l where cty.id is not null and l.county_id = cty.id and lower(l.name) = lower(s.town_n) order by l.kind = 'sub_county', l.sort limit 1),
      (select l.id from public.locations l where cty.id is null and s.town_n is not null and lower(l.name) = lower(s.town_n) order by l.kind = 'sub_county', l.sort limit 1),
      (select l.id from public.locations l where l.county_id = cty.id and l.kind = 'town' and lower(l.name) = lower(cty.capital) limit 1)
    ) as location_id,
    case trim(s.primary_category)
      when 'Hotels & lodges' then 'hotels-lodges'
      when 'Tour operators' then 'safari-operators'
      when 'Car hire' then 'car-hire-transfers'
      when 'Airport transfers' then 'car-hire-transfers'
      when 'Travel agencies' then 'travel-agencies'
      when 'Air charter' then 'travel-agencies'
      when 'Corporate travel' then 'corporate-travel'
      when 'Conference providers' then 'corporate-travel'
      when 'Tour guides' then 'adventure-tours'
      when 'Adventure providers' then 'adventure-tours'
    end as cat_slug,
    case when exists (select 1 from public.companies c where c.slug = trim(s.slug)) then trim(s.slug) || '-' || lower(right(trim(s.listing_id), 4)) else trim(s.slug) end as final_slug
  from src s
  left join cty on cty.k = lower(regexp_replace(coalesce(s.county_n, ''), '[^A-Za-z]', '', 'g')) and s.county_n is not null
),
ins as (
  insert into public.companies (slug, name, tagline, description, category_id, location_id, address, phone, email, website,
    services, licence_number, licence_verified, status, featured, is_sample, geom)
  select
    p.final_slug,
    trim(p.company_name),
    nullif(trim(p.short_description), ''),
    nullif(concat_ws(E'\n\n',
      nullif(trim(p.short_description), ''),
      case when nullif(p.room_count, '') is not null
        then format('Registered capacity: %s rooms, %s beds (Tourism Regulatory Authority register, as reported).', p.room_count, coalesce(nullif(p.bed_count, ''), 'unknown')) end
    ), ''),
    (select id from public.categories where slug = p.cat_slug),
    p.location_id,
    nullif(trim(p.address), ''),
    nullif(trim(p.phone), ''),
    nullif(lower(trim(p.email)), ''),
    nullif(trim(p.website), ''),
    coalesce(array(select distinct trim(x) from unnest(string_to_array(p.primary_category || ';' || coalesce(p.additional_categories, ''), ';')) x where trim(x) <> ''), '{}'),
    nullif(trim(p.reported_tra_number), ''),
    false, 'pending', false, false,
    case when p.latitude ~ '^-?[0-9.]+$' and p.longitude ~ '^-?[0-9.]+$'
      then extensions.st_setsrid(extensions.st_makepoint(p.longitude::float8, p.latitude::float8), 4326)::extensions.geography end
  from prepared p
  returning id, slug
),
linked as (
  insert into public.company_sources (company_id, listing_id, source)
  select i.id, trim(p.listing_id),
    jsonb_strip_nulls(to_jsonb(p) - 'county_n' - 'town_n' - 'county_id' - 'location_id' - 'cat_slug' - 'final_slug')
  from ins i
  join prepared p on p.final_slug = i.slug
  returning company_id
)
select count(*) as imported from linked;

select private.notify_staff('companies.manage', 'company.import', 'Companies imported for review',
  (select count(*) from public.company_sources where imported_at > now() - interval '5 minutes') || ' companies from the consolidated list are waiting for review.',
  '/admin/companies?status=pending');

commit;
