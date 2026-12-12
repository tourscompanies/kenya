"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VERIFICATION_PRICE } from "@/lib/plans";
import { inPreview } from "@/lib/preview";

export type VerifyState = { ok?: boolean; message?: string } | undefined;

/** Owner applies for the blue tick. The fee is set here from the price list, never from the browser. */
export async function requestVerification(_: VerifyState, fd: FormData): Promise<VerifyState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/company/verification");
  const { data: company } = await supabase.from("companies").select("id, status").eq("owner_id", user.id).maybeSingle();
  if (!company) return { message: "Create or claim your company profile first." };
  const docs = String(fd.get("documents") ?? "").split("\n").map((s) => s.trim()).filter((s) => /^https:\/\//.test(s)).slice(0, 8);
  if (docs.length < 1) return { message: "Upload at least your business registration certificate." };
  const contact = String(fd.get("contactName") ?? "").trim().slice(0, 120);
  const reg = String(fd.get("registration") ?? "").trim().slice(0, 80);
  if (!contact) return { message: "Add the name of the person we can call." };
  const { error } = await supabase.from("verifications").insert({
    company_id: company.id, amount: VERIFICATION_PRICE, documents: docs, contact_name: contact, registration_number: reg || null,
    note: String(fd.get("note") ?? "").trim().slice(0, 600) || null,
  });
  if (error) return { message: error.code === "23505" ? "You already have a request being checked." : "We couldn’t send your request. Please try again." };
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard/company/verification");
  return { ok: true, message: "Request received. We’ll call you to arrange payment and check your documents, usually within 2 working days." };
}

export async function reviewVerification(fd: FormData) {
  const supabase = await createClient();
  const approve = fd.get("op") === "approve";
  const { data, error } = await supabase.rpc("review_verification", {
    vid: String(fd.get("id")), approve, ref: String(fd.get("ref") ?? "").trim() || null, note: String(fd.get("note") ?? "").trim() || null,
  });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin/verifications");
  revalidatePath("/", "layout");
  const msg = error ? "You don’t have permission to do that." : data === "ok" ? (approve ? "Verified. The blue tick is now live for a year." : "Request rejected.") : String(data);
  redirect(`/admin/verifications?msg=${encodeURIComponent(msg)}`);
}
