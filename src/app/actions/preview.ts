"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { audit, requirePerm } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";
import { PREVIEW_COOKIE, PREVIEW_PATH } from "@/lib/preview";

/** Staff: open a company's dashboard exactly as its owner sees it (read-only). */
export async function startPreview(companyId: string) {
  await requirePerm("companies.view");
  if (!/^[0-9a-f-]{36}$/i.test(companyId)) throw new Error("Unknown company.");
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("id").eq("id", companyId).maybeSingle();
  if (!data) throw new Error("Unknown company.");
  (await cookies()).set(PREVIEW_COOKIE, companyId, { path: PREVIEW_PATH, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 8 });
  await audit("company.preview", "companies", companyId);
  redirect(PREVIEW_PATH);
}

export async function endPreview() {
  (await cookies()).delete({ name: PREVIEW_COOKIE, path: PREVIEW_PATH });
  redirect("/admin/companies");
}
