"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { audit } from "@/lib/viewer";

export type EnquiryFormState = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> } | undefined;

/** Staff-only: checks the permission here, and RLS ("enquiries.manage") checks it again in the database. */
async function requireManage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/enquiries");
  const { data } = await supabase.rpc("my_permissions");
  if (!((data ?? []) as { permission: string }[]).some((r) => r.permission === "enquiries.manage")) throw new Error("You don’t have permission to manage enquiries.");
  return supabase;
}

const opt = (s: z.ZodString) => s.optional().or(z.literal("")).transform((v) => (v ? v : null));
const schema = z.object({
  companyId: z.uuid("Choose the company this enquiry is for."),
  kind: z.enum(["enquiry", "booking"]),
  status: z.enum(["new", "replied", "closed"]),
  name: z.string().trim().min(2, "Enter the traveller’s name.").max(120),
  email: z.email("Enter a valid email address.").max(200),
  phone: opt(z.string().trim().max(40)),
  travelDate: opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.")),
  travellers: z.union([z.literal(""), z.coerce.number().int().min(1, "At least 1.").max(100)]).transform((v) => (v === "" ? null : v)),
  total: z.union([z.literal(""), z.coerce.number().int().min(0).max(100_000_000)]).transform((v) => (v === "" ? null : v)),
  message: opt(z.string().trim().max(4000)),
});

export async function saveEnquiry(_: EnquiryFormState, fd: FormData): Promise<EnquiryFormState> {
  const supabase = await requireManage();
  const raw = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const d = parsed.data;
  const row = {
    company_id: d.companyId, kind: d.kind, status: d.status, name: d.name, email: d.email, phone: d.phone,
    travel_date: d.travelDate, travellers: d.travellers, total: d.total, message: d.message,
  };
  const id = String(fd.get("id") || "");
  const res = id
    ? await supabase.from("enquiries").update(row).eq("id", id).select("id").single()
    : await supabase.from("enquiries").insert(row).select("id").single();
  if (res.error || !res.data) return { message: "We couldn’t save this enquiry. Check the company is approved and try again." };
  await audit(id ? "enquiry.update" : "enquiry.create", "enquiries", res.data.id, { company: d.companyId, status: d.status });
  revalidatePath("/admin/enquiries", "layout");
  revalidatePath("/dashboard", "layout");
  if (!id) redirect(`/admin/enquiries/${res.data.id}?saved=1`);
  return { ok: true, message: "Saved." };
}

export async function setEnquiryStatus(fd: FormData) {
  const supabase = await requireManage();
  const id = String(fd.get("id"));
  const status = z.enum(["new", "replied", "closed"]).parse(fd.get("status"));
  await supabase.from("enquiries").update({ status }).eq("id", id);
  await audit("enquiry.status", "enquiries", id, { status });
  revalidatePath("/admin/enquiries", "layout");
}

export async function deleteEnquiry(fd: FormData) {
  const supabase = await requireManage();
  const id = String(fd.get("id"));
  const { data: old } = await supabase.from("enquiries").select("*").eq("id", id).maybeSingle();
  if (!old) return;
  const { error } = await supabase.from("enquiries").delete().eq("id", id);
  if (error) throw new Error("We couldn’t delete this enquiry.");
  // The full row goes into the audit log, so a deleted enquiry can still be recovered by hand.
  await audit("enquiry.delete", "enquiries", id, { row: old });
  revalidatePath("/admin/enquiries", "layout");
  revalidatePath("/dashboard", "layout");
  if (fd.get("back")) redirect("/admin/enquiries");
}
