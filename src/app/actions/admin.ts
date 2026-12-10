"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
  await supabase.from("companies").delete().eq("is_sample", true);
  revalidatePath("/", "layout");
}
