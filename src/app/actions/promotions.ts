"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

/** Staff confirm payment for a sponsored tour (activate) or cancel the request. */
export async function reviewSponsorship(fd: FormData) {
  const supabase = await createClient();
  const id = String(fd.get("id"));
  let msg: string;
  if (fd.get("op") === "activate") {
    const { data, error } = await supabase.rpc("activate_sponsorship", { sid: id, ref: String(fd.get("ref") ?? "").trim() || null });
    msg = error ? "You don’t have permission to do that." : data === "ok" ? "Tour sponsored." : String(data);
  } else {
    const { error } = await supabase.from("package_sponsorships").update({ status: "cancelled" }).eq("id", id).in("status", ["pending", "active"]);
    msg = error ? "You don’t have permission to do that." : "Cancelled.";
  }
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/packages", "layout");
  redirect(`/admin/sponsorships?msg=${encodeURIComponent(msg)}`);
}

/** Staff confirm payment for a featured departure (activate) or cancel the request. */
export async function reviewPromotion(fd: FormData) {
  const supabase = await createClient();
  const id = String(fd.get("id"));
  let msg: string;
  if (fd.get("op") === "activate") {
    const { data, error } = await supabase.rpc("activate_promotion", { pid: id, ref: String(fd.get("ref") ?? "").trim() || null });
    msg = error ? "You don’t have permission to do that." : data === "ok" ? "Departure featured." : String(data);
  } else {
    const { error } = await supabase.from("departure_promotions").update({ status: "cancelled" }).eq("id", id).in("status", ["pending", "active"]);
    msg = error ? "You don’t have permission to do that." : "Cancelled.";
  }
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/group-safaris");
  revalidatePath("/hikes");
  redirect(`/admin/promotions?msg=${encodeURIComponent(msg)}`);
}
