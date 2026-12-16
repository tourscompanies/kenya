"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { inPreview } from "@/lib/preview";

/** A business replies (or clears its reply) under a review of one of its tours. The database checks ownership. */
export async function replyToReview(fd: FormData) {
  if (await inPreview()) redirect("/dashboard/company/reviews");
  const supabase = await createClient();
  const id = String(fd.get("id") ?? "");
  const body = String(fd.get("reply") ?? "").slice(0, 1500);
  const { data, error } = await supabase.rpc("reply_to_review", { rid: id, body });
  revalidatePath("/packages", "layout");
  revalidatePath("/dashboard/company/reviews");
  redirect(`/dashboard/company/reviews?msg=${encodeURIComponent(error ? "You can only reply to reviews of your own tours." : data === "ok" ? (body.trim() ? "Reply posted." : "Reply removed.") : String(data))}`);
}
