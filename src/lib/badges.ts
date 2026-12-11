import { createPublicClient as createClient } from "@/lib/supabase/public";

export type Badges = { verified: boolean; plan: number };

/** Verified tick and paid-plan level for a set of companies, in one call. */
export async function getBadges(ids: (string | null | undefined)[]): Promise<Map<string, Badges>> {
  const list = [...new Set(ids.filter(Boolean) as string[])].slice(0, 200);
  const map = new Map<string, Badges>();
  if (!list.length) return map;
  const supabase = await createClient();
  const { data } = await supabase.rpc("listing_badges", { ids: list });
  for (const r of (data ?? []) as { company_id: string; verified: boolean; plan_level: number }[]) map.set(r.company_id, { verified: r.verified, plan: r.plan_level });
  return map;
}
