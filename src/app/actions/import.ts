"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ContactRow = {
  listing_id?: string; slug?: string; phone?: string; email?: string; website?: string; address?: string;
  lat?: string; lng?: string; cover?: string; cover_source?: string; socials?: Record<string, string>;
};

/** Fill-only import (empty fields only). The database function checks the companies.manage permission and backs rows up. */
export async function importContactBatch(rows: ContactRow[]) {
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 300) return { error: "Send between 1 and 300 rows." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("apply_contact_updates", { rows });
  if (error) return { error: error.message.includes("permission") ? "You don’t have permission to import companies." : "The import failed for this batch." };
  return { result: data as { rows: number; changed: number; not_found: number } };
}

export async function revalidateAfterImport() {
  revalidatePath("/companies", "layout");
  revalidatePath("/hotels", "layout");
  revalidatePath("/admin/companies");
}
