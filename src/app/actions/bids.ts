"use server";
import { paystackReady } from "@/lib/paystack-key";
import { checkout } from "@/lib/paystack";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { bidSchema } from "@/lib/validation";
import { inPreview } from "@/lib/preview";
import { nextRankClaim, nairobiDayStart } from "@/lib/rank-claim";
import { formatKes } from "@/lib/utils";

export type BidState = { ok?: boolean; message?: string } | undefined;

export async function placeBid(_: BidState, fd: FormData): Promise<BidState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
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
  // A claim of a named position must still meet its current quote before checkout.
  const targetInput = fd.get("targetPlace");
  if (targetInput !== null) {
    const target = Number(targetInput);
    if (!Number.isInteger(target) || target < 1 || target > 100) return { message: "Choose a valid ranking position." };
    const since = fd.get("period") === "today" ? nairobiDayStart() : null;
    const scopeSlug = d.scope === "overall" ? null : d.scopeSlug;
    let ownQuery = supabase.from("rank_claims").select("amount").eq("company_id", company.id).eq("status", "active").eq("scope", d.scope);
    if (scopeSlug) ownQuery = ownQuery.eq("scope_slug", scopeSlug);
    if (since) ownQuery = ownQuery.gte("confirmed_at", since);
    const [rank, own] = await Promise.all([
      supabase.rpc("rank_board", { p_scope: d.scope, p_slug: scopeSlug, lim: 1, off: target - 1, p_since: since }),
      ownQuery,
    ]);
    if (rank.error || own.error) return { message: "Could not check the current ranking. Please refresh and try again." };
    const total = (own.data ?? []).reduce((sum, row) => sum + Number(row.amount), 0);
    const minimum = nextRankClaim(rank.data?.[0]?.amount, total);
    if (d.amount < minimum) return { message: `The ranking has changed. The current minimum is ${formatKes(minimum)}. Refresh the page before continuing.` };
  }
  const { data: charge, error } = await supabase.from("rank_claims").insert({
    company_id: company.id,
    scope: d.scope,
    scope_slug: d.scope === "overall" ? null : d.scopeSlug,
    amount: d.amount,
  }).select("id, amount").single();
  if (error) return { message: "We couldn’t record your bid. Please try again." };
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard/company/top-100");
  if (charge && paystackReady()) {
    await checkout("bid", charge.id, charge.amount, user.email);
    return { ok: true, message: "Request saved. Checkout could not open. Contact us before submitting another request." };
  }
  return { ok: true, message: "Bid received. It goes live on the board as soon as payment is confirmed." };
}

export type BusinessHit = { id: string; name: string; slug: string; place: string | null; category: string | null; mine: boolean; claimed: boolean };

/** Search approved businesses for the claim box. Marks which one the signed-in user manages. */
export async function findBusinesses(q: string): Promise<BusinessHit[]> {
  const term = q.replace(/[%_,()*]/g, " ").trim().slice(0, 60);
  if (term.length < 2) return [];
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data } = await supabase
    .from("companies")
    .select("id, name, slug, owner_id, category:categories(name), location:locations(name)")
    .eq("status", "approved").eq("is_sample", false).ilike("name", `%${term}%`).order("name").limit(8);
  return ((data ?? []) as unknown as { id: string; name: string; slug: string; owner_id: string | null; category: { name: string } | null; location: { name: string } | null }[]).map((c) => ({
    id: c.id, name: c.name, slug: c.slug, place: c.location?.name ?? null, category: c.category?.name ?? null,
    mine: !!user && c.owner_id === user.id, claimed: !!c.owner_id,
  }));
}
