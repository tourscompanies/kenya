"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getViewer, requirePerm } from "@/lib/viewer";
import { redirect } from "next/navigation";

const STATUSES = ["new", "messaged", "replied", "claimed", "trial", "paid", "declined"] as const;

/** Saves a company's place in the sales pipeline: status, next follow-up and notes. */
export async function saveLead(fd: FormData) {
  const v = await requirePerm("companies.manage");
  const supabase = await createClient();
  const status = String(fd.get("status") ?? "new");
  const follow = String(fd.get("nextFollowUp") ?? "");
  await supabase.from("sales_leads").upsert({
    company_id: String(fd.get("companyId")),
    status: (STATUSES as readonly string[]).includes(status) ? status : "new",
    next_follow_up: /^\d{4}-\d{2}-\d{2}$/.test(follow) ? follow : null,
    notes: String(fd.get("notes") ?? "").trim().slice(0, 4000) || null,
    no_reports: fd.get("noReports") === "on",
    updated_by: v.id, updated_at: new Date().toISOString(),
  });
  revalidatePath("/admin/sales");
}

/** Records that a WhatsApp script was opened for a company: moves "new" to "messaged" and sets a follow-up in 3 days. */
export async function logOutreach(companyId: string, kind: "claim_message" | "offer_message" | "leads_report" | "renewal_14" | "renewal_3", periodKey: string) {
  const v = await getViewer();
  if (!v || !(v.permissions.has("companies.manage") || v.permissions.has("finance.view"))) redirect("/admin?denied=1");
  const supabase = await createClient();
  const now = new Date();
  const follow = new Date(now.getTime() + 3 * 86400000).toISOString().slice(0, 10);
  const { data: lead } = await supabase.from("sales_leads").select("status, next_follow_up").eq("company_id", companyId).maybeSingle();
  await supabase.from("sales_leads").upsert({
    company_id: companyId,
    status: !lead || lead.status === "new" ? "messaged" : lead.status,
    next_follow_up: kind === "claim_message" && (!lead || lead.status === "new" || lead.status === "messaged") ? follow : lead?.next_follow_up ?? null,
    last_contact_at: now.toISOString(), updated_by: v.id, updated_at: now.toISOString(),
  });
  await supabase.from("outreach_log").upsert({ company_id: companyId, kind, period_key: periodKey, channel: "whatsapp", sent_by: v.id }, { onConflict: "company_id,kind,period_key,channel", ignoreDuplicates: true });
  return { ok: true };
}
