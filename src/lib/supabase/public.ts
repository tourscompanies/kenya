import "server-only";
import { createClient as createSupabase } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/** Cache tag for public directory data; server actions that change listings call revalidateTag(PUBLIC_DATA). */
export const PUBLIC_DATA = "public-data";

/**
 * Read-only client for public pages. It sends no cookies, so pages can be cached and served instantly,
 * and every query result is kept in Next's data cache for 2 minutes (or until an edit revalidates it).
 * Row Level Security still applies: it only ever sees what an anonymous visitor may see.
 */
export function createPublicClient() {
  return createSupabase(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 120, tags: [PUBLIC_DATA] } }),
    },
  });
}

/** Anonymous client with no caching, for the few public writes (e.g. newsletter unsubscribe). */
export function createAnonClient() {
  return createSupabase(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
