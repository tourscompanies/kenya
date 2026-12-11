import "server-only";
import { cache } from "react";
import { createPublicClient as createClient } from "./supabase/public";
import type { Category, CountyStat, Location } from "./types";

export const getCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, slug, name, description, icon").order("sort");
  return data ?? [];
});

export const getLocations = cache(async (): Promise<Location[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("locations").select("id, slug, name, kind, sort, c:counties(name)").order("sort").order("name");
  return (data ?? []).map(({ c, ...l }) => ({ ...l, county: (c as unknown as { name: string } | null)?.name ?? null })) as Location[];
});

export const getCountyStats = cache(async (onlyFeatured = false): Promise<CountyStat[]> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("county_stats", { only_featured: onlyFeatured });
  return (data ?? []) as CountyStat[];
});

export const getCounties = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("counties").select("id, slug, name").order("name");
  return (data ?? []) as { id: number; slug: string; name: string }[];
});

export const HOTEL_SELECT = "*, location:locations(name, slug, county:counties(name, slug)), company:companies!inner(id, name, slug, whatsapp, phone, is_sample, status, owner_id)";
export const VEHICLE_SELECT = "*, location:locations(name, slug, county:counties(name, slug)), company:companies!inner(id, name, slug, whatsapp, phone, is_sample, status, owner_id)";
export const HOTEL_SELECT_COUNTY = "*, location:locations!inner(name, slug, county:counties!inner(name, slug)), company:companies!inner(id, name, slug, whatsapp, phone, is_sample, status, owner_id)";
export const VEHICLE_SELECT_COUNTY = "*, location:locations!inner(name, slug, county:counties!inner(name, slug)), company:companies!inner(id, name, slug, whatsapp, phone, is_sample, status, owner_id)";
