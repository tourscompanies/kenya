import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";

// Share sidebar and dashboard reads only within the current server render.
export const pendingCount = cache(async (table: "memberships" | "verifications" | "listing_claims") => {
  const supabase = await createClient();
  return supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "pending");
});
