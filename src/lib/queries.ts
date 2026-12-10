import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Category, Location } from "./types";

export const getCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, slug, name, description, icon").order("sort");
  return data ?? [];
});

export const getLocations = cache(async (): Promise<Location[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("locations").select("id, slug, name, county, kind").order("sort");
  return data ?? [];
});
