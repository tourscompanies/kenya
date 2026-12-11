import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Every company (any status) for the enquiry form's company list. */
export async function companyOptions() {
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("id, name").order("name").range(0, 4999);
  return (data ?? []) as { id: string; name: string }[];
}
