"use server";
import { checkout } from "@/lib/paystack";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PERIODS, priceFor, type Period, type PlanId } from "@/lib/plans";
import { sendPlanActivated } from "@/lib/email";
import { formatDate } from "@/lib/utils";

export type PlanState = { ok?: boolean; message?: string; needAuth?: boolean } | undefined;

export async function requestPlan(_: PlanState, fd: FormData): Promise<PlanState> {
  const plan = String(fd.get("plan")) as PlanId;
  const period = String(fd.get("period")) as Period;
  if (!["standard", "gold", "platinum", "enterprise"].includes(plan)) return { message: "Choose a plan." };
  if (!PERIODS.some((p) => p.id === period)) return { message: "Choose a billing period." };
  const amount = priceFor(plan, period);
  if (Number(fd.get("quotedAmount")) !== amount || amount <= 0) return { message: "Pricing has changed. Reload the pricing page and review the current amount before continuing." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { needAuth: true, message: "Sign in with your business account to upgrade." };
  const { data: company } = await supabase.from("companies").select("id, status").eq("owner_id", user.id).maybeSingle();
  if (!company) return { message: "List or claim your business first, then choose a plan." };
  const { data: open } = await supabase.from("memberships").select("id").eq("company_id", company.id).eq("status", "pending").maybeSingle();
  if (open) return { message: "You already have a plan request waiting. Contact us if you need help completing payment." };
  // the amount is set here from the price list, never from the browser
  const { data: charge, error } = await supabase.from("memberships").insert({ company_id: company.id, plan, period, amount }).select("id, amount").single();
  if (error) return { message: "We couldn’t record your request. Reload the pricing page and try again." };
  if (!charge || charge.amount !== amount) return { message: "The recorded amount differs from the price shown. No checkout was opened; contact our team." };
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard/company");
  if (charge && process.env.PAYSTACK_SECRET_KEY) {
    await checkout("plan", charge.id, charge.amount, user.email);
    return { ok: true, message: "Request saved. Checkout could not open. Contact us before submitting another request." };
  }
  return { ok: true, message: "Request received. Our team will send you payment details and switch on your plan once paid." };
}

export async function reviewMembership(fd: FormData) {
  const supabase = await createClient();
  const id = String(fd.get("id"));
  const { data, error } = fd.get("op") === "activate"
    ? await supabase.rpc("activate_membership", { mid: id, ref: String(fd.get("ref") ?? "").trim() || null })
    : await supabase.rpc("cancel_membership", { mid: id });
  if (!error && data === "ok" && fd.get("op") === "activate") {
    const { data: m } = await supabase.from("memberships").select("plan, ends_at, company:companies(name, owner:profiles!companies_owner_id_fkey(email, full_name))").eq("id", id).maybeSingle();
    const co = m?.company as unknown as { name: string; owner: { email: string | null; full_name: string | null } | null } | null;
    if (m && co) await sendPlanActivated(co.owner, { id, companyName: co.name, plan: String(m.plan).replace(/^./, (x) => x.toUpperCase()), until: m.ends_at ? formatDate(String(m.ends_at).slice(0, 10)) : null });
  }
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin/memberships");
  revalidatePath("/", "layout");
  const msg = error ? "You don’t have permission to do that." : data === "ok" ? (fd.get("op") === "activate" ? "Plan activated." : "Plan cancelled.") : String(data);
  redirect(`/admin/memberships?msg=${encodeURIComponent(msg)}`);
}
