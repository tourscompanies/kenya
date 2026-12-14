import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";

// Request-scoped so the navigation badge and summary use the same result.
export const newEnquiryCount = cache(async (companyId: string) => {
  const db = await createClient();
  return db.from("enquiries").select("id", { count: "exact", head: true })
    .eq("company_id", companyId).eq("status", "new");
});
