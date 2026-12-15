"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { audit } from "@/lib/viewer";

export type BadgeFeatureState = { ok?: boolean; message?: string };

export async function saveBadgeFeature(_: BadgeFeatureState, fd: FormData): Promise<BadgeFeatureState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: permissions } = await supabase.rpc("my_permissions");
  if (!user || !(permissions ?? []).some((p: { permission: string }) => p.permission === "listings.feature"))
    return { message: "You do not have permission to manage featured placement." };
  const id = String(fd.get("companyId") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return { message: "Invalid company." };
  const remove = fd.get("op") === "remove";
  let backlink: string | null = null;
  if (!remove) {
    try {
      const url = new URL(String(fd.get("backlink") ?? "").trim());
      if (url.protocol !== "https:" || url.username || url.password || url.hostname === "tourcompaniesinkenya.co.ke" || url.hostname.endsWith(".tourcompaniesinkenya.co.ke") || url.href.length > 2048) throw new Error();
      backlink = url.href;
    } catch { return { message: "Enter the HTTPS page on the company’s website." }; }
    if (fd.get("reviewed") !== "on") return { message: "Confirm you reviewed the badge and link first." };
  }
  const { error } = await supabase.rpc("admin_badge_feature", { p_company: id, p_backlink: backlink });
  if (error) return { message: "Could not change placement. Check that the company is approved and has no active badge feature." };
  await audit(remove ? "badge_feature.end" : "badge_feature.grant", "companies", id, { backlink });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/", "layout");
  revalidatePath("/admin/companies/" + id);
  return { ok: true, message: remove ? "Badge feature ended." : "Featured placement activated for one month." };
}
