-- Research record for each imported company: sources, review notes, socials, image candidates. Staff-only.
create table if not exists public.company_sources (
  company_id uuid primary key references public.companies(id) on delete cascade,
  listing_id text unique,
  source jsonb not null default '{}'::jsonb,
  imported_at timestamptz not null default now()
);
alter table public.company_sources enable row level security;
create policy "company sources staff read" on public.company_sources for select to authenticated using ((select private.has_perm('companies.view')));
create policy "company sources staff update" on public.company_sources for update to authenticated using ((select private.has_perm('companies.manage')));

-- Staging table for CSV uploads from the Supabase table editor. RLS on, no policies: not reachable through the API.
create table if not exists public.import_companies_csv (
  "listing_id" text, "company_name" text, "slug" text, "primary_category" text, "additional_categories" text, "country" text, "county" text, "town" text, "address" text, "phone" text, "email" text, "website" text, "logo_url" text, "short_description" text, "association" text, "source_member_id" text, "reported_tra_number" text, "room_count" text, "bed_count" text, "source_name" text, "source_url" text, "source_type" text, "researched_date" text, "licence_status" text, "publication_status" text, "review_notes" text, "phone_source_url" text, "email_source_url" text, "website_source_url" text, "county_source_url" text, "town_source_url" text, "address_source_url" text, "contact_source_type" text, "contact_scope" text, "contact_review_status" text, "enrichment_date" text, "google_maps_lookup_url" text, "official_website_lookup_url" text, "image_research_url" text, "image_source_type" text, "image_rights_status" text, "image_license" text, "image_credit" text, "image_file_url" text, "image_license_source_url" text, "outscraper_place_id" text, "outscraper_source_rows" text, "outscraper_business_status" text, "outscraper_category" text, "outscraper_subtypes" text, "outscraper_locality" text, "outscraper_county_raw" text, "county_assignment_method" text, "latitude" text, "longitude" text, "alternate_phone" text, "alternate_email" text, "alternate_website" text, "contact_conflict" text, "match_status" text, "possible_duplicate_of" text, "outscraper_source_url" text, "image_candidate_url" text, "logo_candidate_url" text, "image_candidate_rights" text, "working_hours_source" text, "business_facebook" text, "business_instagram" text, "business_linkedin" text, "business_youtube" text, "business_x" text
);
alter table public.import_companies_csv enable row level security;

-- Bulk imports send one summary alert instead of one per company.
create or replace function public.trg_notify_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and not new.is_sample then
    if coalesce(current_setting('tck.bulk_import', true), '') <> 'on' then
      perform private.notify_staff('companies.manage', 'company.registered', 'New company registration', new.name, '/admin/companies?status=pending');
    end if;
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    perform private.notify(new.owner_id, 'company.' || new.status,
      case new.status when 'approved' then 'Your listing is live' when 'rejected' then 'Your listing needs changes' else 'Listing status updated' end, new.name, '/dashboard/company');
  elsif tg_op = 'UPDATE' and new.licence_verified and not old.licence_verified then
    perform private.notify(new.owner_id, 'company.verified', 'Licence checked', 'Your tourism licence has been checked.', '/dashboard/company');
  end if;
  return new;
end $$;
