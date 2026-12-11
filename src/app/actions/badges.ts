"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { audit } from "@/lib/viewer";
import { BADGE_ICONS } from "@/components/site/custom-badge";

const schema = z.object({
  name: z.string().trim().min(2, "At least 2 characters.").max(40),
  description: z.string().trim().max(200).optional().transform((v) => v || null),
  icon: z.string().refine((v) => v in BADGE_ICONS, "Choose an icon."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour."),
  sort: z.coerce.number().int().min(0).max(9999).default(100),
});

export async function saveBadge(fd: FormData) {
  const supabase = await createClient();
  const { data: perms } = await supabase.rpc("my_permissions");
  if (!((perms ?? []) as { permission: string }[]).some((r) => r.permission === "badges.manage")) redirect("/admin?denied=1");
  const id = String(fd.get("id") ?? "");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) redirect(`/admin/badges?msg=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the badge details.")}`);
  const d = parsed.data;
  const row = { ...d, active: fd.get("active") === "on" || !id };
  const slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "badge";
  const { error } = id
    ? await supabase.from("badges").update(row).eq("id", id)
    : await supabase.from("badges").insert({ ...row, slug: `${slug}-${Math.random().toString(36).slice(2, 6)}` });
  await audit(id ? "badge.update" : "badge.create", "badges", id || null, { name: d.name });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin/badges");
  revalidatePath("/", "layout");
  redirect(`/admin/badges?msg=${encodeURIComponent(error ? "We couldn’t save that badge." : id ? "Badge saved." : "Badge added.")}`);
}
