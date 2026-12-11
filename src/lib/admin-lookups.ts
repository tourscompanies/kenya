import { createClient } from "@/lib/supabase/server";

/** Companies for the "Belongs to company" picker in Admin (approved first, then by name). */
export async function adminCompanyOptions() {
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("id, name, status").order("name").limit(3000);
  return (data ?? []).map((c) => ({ id: c.id as string, name: c.status === "approved" ? (c.name as string) : `${c.name} (${c.status})` }));
}
