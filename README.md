# Tour Companies Kenya

Directory of tour companies, safari operators and travel agencies in Kenya, with travel packages, departure dates, enquiries, and company and admin dashboards.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Lucide · Supabase (PostgreSQL, Auth, Storage, RLS, full-text search, pg_trgm, PostGIS) · Resend · Zod · React Hook Form · Leaflet + OpenStreetMap · Docker on HCode.

## Run locally

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev
```

## Environment

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | build arg + runtime | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | build arg + runtime | Supabase publishable key (safe in the browser; RLS protects data) |
| `NEXT_PUBLIC_SITE_URL` | build arg + runtime | Public site address, used in emails, sitemap and auth links |
| `NEXT_PUBLIC_GA_ID` | build arg | Google Analytics 4 measurement ID (optional) |
| `RESEND_API_KEY` | runtime secret | Sends enquiry emails to companies |
| `EMAIL_FROM` | runtime | Sender, on a domain verified in Resend |
| `GOOGLE_SITE_VERIFICATION` | runtime | Search Console HTML-tag token (optional) |

## Project layout

- `src/app/(site)` — public pages: home, `/companies`, `/companies/[slug]`, `/packages`, `/packages/[slug]`, `/for-businesses`
- `src/app/(auth)` — sign in and sign up
- `src/app/dashboard` — company dashboard: profile, packages, departure dates, enquiries
- `src/app/admin` — admin: approve companies, check licences, feature listings, unpublish packages
- `src/app/actions` — server actions (all writes go through Supabase with the signed-in user's session, so RLS applies)
- `supabase/migrations` — database schema, RLS policies and search functions

## Roles

New sign-ups are `company` users. They can create one company profile, which starts as `pending` until an admin approves it. To make someone an admin, run in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
```

## Sample data

The database ships with listings marked as samples so the site doesn't look empty. Remove them from **Admin → Overview → Remove all sample listings** before launch.
