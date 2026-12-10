"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { bidSchema } from "@/lib/validation";

export type BidState = { ok?: boolean; message?: string } | undefined;

export async function placeBid(_: BidState, fd: FormData): Promise<BidState> {
  const parsed = bidSchema.safeParse({ scope: fd.get("scope"), scopeSlug: fd.get("scopeSlug") ?? "", amount: fd.get("amount") });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message };
  const d = parsed.data;
  if (d.scope !== "overall" && !d.scopeSlug) return { message: "Choose a category or county board." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { message: "Sign in with your business account to claim a rank." };
  const { data: company } = await supabase.from("companies").select("id, status").eq("owner_id", user.id).maybeSingle();
  if (!company) return { message: "Create your company profile first." };
  if (company.status !== "approved") return { message: "Your company needs to be approved before it can claim a rank." };
  const { error } = await supabase.from("rank_claims").insert({
    company_id: company.id,
    scope: d.scope,
    scope_slug: d.scope === "overall" ? null : d.scopeSlug,
    amount: d.amount,
  });
  if (error) return { message: "We couldn’t record your bid. Please try again." };
  revalidatePath("/dashboard/company/top-100");
  return { ok: true, message: "Bid received. It goes live on the board as soon as payment is confirmed." };
}
