import { createPublicClient as createClient } from "@/lib/supabase/public";
import type { SiteBadge } from "@/components/site/custom-badge";

export type Badges = { verified: boolean; plan: number; custom: SiteBadge[] };

/** Verified tick, paid-plan level and staff-awarded badges for a set of companies, in two parallel calls. */
export async function getBadges(ids: (string | null | undefined)[]): Promise<Map<string, Badges>> {
  const list = [...new Set(ids.filter(Boolean) as string[])].slice(0, 200);
  const map = new Map<string, Badges>();
  if (!list.length) return map;
  const supabase = createClient();
  const [{ data }, { data: awarded }] = await Promise.all([
    supabase.rpc("listing_badges", { ids: list }),
    supabase.from("company_badges").select("company_id, expires_at, badge:badges!inner(slug, name, description, icon, color, sort, active)").in("company_id", list).eq("badge.active", true),
  ]);
  for (const r of (data ?? []) as { company_id: string; verified: boolean; plan_level: number }[]) map.set(r.company_id, { verified: r.verified, plan: r.plan_level, custom: [] });
  const now = Date.now();
  type Row = { company_id: string; expires_at: string | null; badge: SiteBadge & { sort: number } };
  for (const r of ((awarded ?? []) as unknown as Row[]).sort((a, b) => a.badge.sort - b.badge.sort)) {
    if (r.expires_at && new Date(r.expires_at).getTime() < now) continue;
    const m = map.get(r.company_id);
    if (m) m.custom.push(r.badge);
  }
  return map;
}
