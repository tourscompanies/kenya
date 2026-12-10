"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { expertSchema, partnerSchema } from "@/lib/validation";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (data?.role !== "admin") redirect("/dashboard");
  return supabase;
}

export async function moderateCompany(fd: FormData) {
  const supabase = await requireAdmin();
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  const { data: c } = await supabase.from("companies").select("slug, licence_verified, featured").eq("id", id).single();
  if (!c) return;
  if (op === "delete") {
    await supabase.from("companies").delete().eq("id", id);
  } else {
    const patch =
      op === "approve" ? { status: "approved" } :
      op === "reject" ? { status: "rejected" } :
      op === "pending" ? { status: "pending" } :
      op === "verify" ? { licence_verified: !c.licence_verified } :
      op === "feature" ? { featured: !c.featured } : null;
    if (!patch) return;
    await supabase.from("companies").update(patch).eq("id", id);
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/companies");
  revalidatePath(`/companies/${c.slug}`);
  revalidatePath("/");
}

export async function setPackageStatus(fd: FormData) {
  const supabase = await requireAdmin();
  const status = String(fd.get("status")) === "published" ? "published" : "draft";
  await supabase.from("packages").update({ status }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/packages");
  revalidatePath("/packages");
}

export async function removeSampleData() {
  const supabase = await requireAdmin();
  await supabase.from("experts").delete().eq("is_sample", true);
  await supabase.from("companies").delete().eq("is_sample", true);
  revalidatePath("/", "layout");
}


export type AdminFormState = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> } | undefined;
const obj = (fd: FormData) => Object.fromEntries(Array.from(fd.keys()).map((k) => [k, fd.get(k)]));
const empty = <T,>(v: T | "" | undefined) => (v === "" || v === undefined ? null : v);

export async function setBidStatus(fd: FormData) {
  const supabase = await requireAdmin();
  const status = String(fd.get("status"));
  if (!["active", "rejected", "pending"].includes(status)) return;
  const ref = String(fd.get("paymentRef") ?? "").trim().slice(0, 80);
  await supabase.from("rank_claims").update({ status, ...(status === "active" ? { payment_provider: "manual", payment_ref: ref || null } : {}) }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/bids");
  revalidatePath("/top-companies");
}

export async function setReviewStatus(fd: FormData) {
  const supabase = await requireAdmin();
  const status = String(fd.get("status"));
  if (status === "delete") await supabase.from("reviews").delete().eq("id", String(fd.get("id")));
  else if (["approved", "rejected", "pending"].includes(status)) await supabase.from("reviews").update({ status }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/reviews");
  revalidatePath("/packages", "layout");
}

export async function toggleFeatured(fd: FormData) {
  const supabase = await requireAdmin();
  const table = String(fd.get("table"));
  if (!["packages", "hotels", "vehicles"].includes(table)) return;
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  if (op === "feature") {
    const { data } = await supabase.from(table as "packages").select("featured").eq("id", id).single();
    await supabase.from(table as "packages").update({ featured: !data?.featured }).eq("id", id);
  } else if (op === "unpublish" || op === "publish") {
    await supabase.from(table as "packages").update({ status: op === "publish" ? "published" : "draft" }).eq("id", id);
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

export async function saveExpert(_: AdminFormState, fd: FormData): Promise<AdminFormState> {
  const supabase = await requireAdmin();
  const parsed = expertSchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const d = parsed.data;
  const row = {
    name: d.name, title: empty(d.title), bio: empty(d.bio), photo_url: empty(d.photoUrl), county_id: empty(d.countyId), whatsapp: empty(d.whatsapp),
    phone: empty(d.phone), email: empty(d.email), languages: d.languages, specialties: d.specialties, popular: d.popular, active: d.active, sort: empty(d.sort) ?? 100,
  };
  const id = String(fd.get("id") || "");
  const { error } = id ? await supabase.from("experts").update(row).eq("id", id) : await supabase.from("experts").insert(row);
  if (error) return { message: "We couldn’t save this expert." };
  revalidatePath("/admin/experts");
  revalidatePath("/experts");
  if (!id) redirect("/admin/experts");
  return { ok: true, message: "Saved." };
}

export async function savePartner(_: AdminFormState, fd: FormData): Promise<AdminFormState> {
  const supabase = await requireAdmin();
  const parsed = partnerSchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const d = parsed.data;
  const row = { name: d.name, logo_url: empty(d.logoUrl), website: empty(d.website), description: empty(d.description), kind: d.kind || "Partner", active: d.active, sort: empty(d.sort) ?? 100 };
  const id = String(fd.get("id") || "");
  const { error } = id ? await supabase.from("partners").update(row).eq("id", id) : await supabase.from("partners").insert(row);
  if (error) return { message: "We couldn’t save this partner." };
  revalidatePath("/admin/partners");
  revalidatePath("/partners");
  if (!id) redirect("/admin/partners");
  return { ok: true, message: "Saved." };
}

export async function deleteRow(fd: FormData) {
  const supabase = await requireAdmin();
  const table = String(fd.get("table"));
  if (table !== "experts" && table !== "partners") return;
  await supabase.from(table).delete().eq("id", String(fd.get("id")));
  revalidatePath(`/admin/${table}`);
  revalidatePath(`/${table}`);
  redirect(`/admin/${table}`);
}

export async function saveCounty(_: AdminFormState, fd: FormData): Promise<AdminFormState> {
  const supabase = await requireAdmin();
  const id = Number(fd.get("id"));
  const image = String(fd.get("imageUrl") ?? "").trim();
  if (image && !/^https:\/\//.test(image)) return { message: "Image must be an https:// link." };
  const { error } = await supabase.from("counties").update({
    image_url: image || null,
    description: String(fd.get("description") ?? "").trim().slice(0, 300) || null,
    featured: fd.get("featured") === "on",
    sort: Number(fd.get("sort")) || 100,
  }).eq("id", id);
  if (error) return { message: "We couldn’t save this county." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}
