"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const claimSchema = z.object({
  companyId: z.uuid(),
  slug: z.string().min(1).max(200),
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  position: z.string().trim().max(80).optional(),
  phone: z.string().trim().min(7, "Enter a phone number we can call.").max(30),
  email: z.email("Enter a valid email address.").max(200),
  evidence: z.string().trim().max(2000).optional(),
  confirm: z.literal("on", { message: "Confirm that you are authorised to manage this business." }),
});

export type ClaimState = { error?: string; ok?: boolean } | undefined;

export async function submitClaim(_: ClaimState, fd: FormData): Promise<ClaimState> {
  const parsed = claimSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/claim/${d.slug}`);
  const { error } = await supabase.from("listing_claims").insert({
    company_id: d.companyId, user_id: user.id, full_name: d.fullName, position: d.position || null,
    phone: d.phone, email: d.email.toLowerCase(), evidence: d.evidence || null,
  });
  if (error) {
    if (error.code === "23505") return { error: "You already have a claim waiting for review for this listing." };
    return { error: "This listing can’t be claimed right now. It may already be managed by someone." };
  }
  return { ok: true };
}

export async function reviewClaim(fd: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("review_claim", {
    claim_id: String(fd.get("id")),
    approve: fd.get("decision") === "approve",
    note: String(fd.get("note") ?? "").trim() || null,
  });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin/claims");
  revalidatePath("/admin", "layout");
  if (error) redirect(`/admin/claims?msg=${encodeURIComponent("You don’t have permission to review claims.")}`);
  if (data !== "ok") redirect(`/admin/claims?msg=${encodeURIComponent(String(data))}`);
  redirect(`/admin/claims?msg=${encodeURIComponent(fd.get("decision") === "approve" ? "Claim approved. The listing is now in their company dashboard." : "Claim rejected.")}`);
}
