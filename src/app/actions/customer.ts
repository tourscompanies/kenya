"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { sendNewsletterWelcome } from "@/lib/email";

const KINDS = { package: "package_id", company: "company_id", hotel: "hotel_id", vehicle: "vehicle_id" } as const;
export type FavKind = keyof typeof KINDS;

/** Save or unsave a listing. Returns signedIn: false so the button can send the visitor to sign in. */
export async function toggleFavourite(kind: FavKind, id: string): Promise<{ signedIn: boolean; saved: boolean }> {
  const col = KINDS[kind];
  if (!col || !z.uuid().safeParse(id).success) return { signedIn: true, saved: false };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { signedIn: false, saved: false };
  const { data: existing } = await supabase.from("favourites").select("id").eq("user_id", user.id).eq(col, id).maybeSingle();
  if (existing) await supabase.from("favourites").delete().eq("id", existing.id);
  else await supabase.from("favourites").insert({ user_id: user.id, [col]: id });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard/customer", "layout");
  return { signedIn: true, saved: !existing };
}

/** Which of these ids the signed-in visitor has saved (for rendering hearts). */
export async function savedIds(kind: FavKind, ids: string[]): Promise<string[]> {
  const col = KINDS[kind];
  if (!col || !ids.length) return [];
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase.from("favourites").select(col).eq("user_id", user.id).in(col, ids.slice(0, 100));
  return ((data ?? []) as unknown as Record<string, string>[]).map((r) => r[col]);
}

export type NewsletterState = { ok?: boolean; error?: string } | undefined;

export async function subscribeNewsletter(_: NewsletterState, fd: FormData): Promise<NewsletterState> {
  if (fd.get("website")) return { ok: true }; // honeypot
  const email = z.email().safeParse(String(fd.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { error: "Enter a valid email address." };
  if (fd.get("consent") !== "on") return { error: "Tick the box to agree to receive emails." };
  const supabase = await createClient();
  const { error } = await supabase.from("newsletter_subscribers").insert({ email: email.data, consent: true, status: "subscribed", source: String(fd.get("source") ?? "footer").slice(0, 40) });
  // A repeat sign-up hits the unique email index; treat it as success without revealing whether the address exists.
  if (error && error.code !== "23505") return { error: "We couldn’t sign you up. Please try again." };
  if (!error) await sendNewsletterWelcome(email.data);
  return { ok: true };
}

/** Travellers can remove their own review (RLS only allows deleting rows they wrote). */
export async function deleteMyReview(fd: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("reviews").delete().eq("id", String(fd.get("id"))).eq("user_id", user.id);
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard/customer/reviews");
  revalidatePath("/packages", "layout");
}
