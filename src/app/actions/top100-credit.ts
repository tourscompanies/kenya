"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { getViewer } from "@/lib/viewer";
import { z } from "zod";

const inputSchema = z.object({ id: z.uuid(), amount: z.number().int().min(100).max(10000000), expected: z.number().int().min(100).max(10000000) });
export async function editTop100Credit(input: unknown): Promise<{ok: boolean; message: string}> {
  const viewer = await getViewer();
  if (!viewer || !(viewer.permissions.has("finance.manage") || viewer.permissions.has("listings.feature"))) return { ok: false, message: "You do not have permission to edit ranking credits." };
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter a whole KSh amount from 100 to 10,000,000." };
  const db = await createClient();
  const { id, amount, expected } = parsed.data;
  const { data, error } = await db.rpc("edit_top100_credit", { p_id: id, p_amount: amount, p_expected: expected });
  if (error || data !== "ok") return { ok: false, message: error ? "Could not save the ranking credit." : String(data ?? "Could not save.") };
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/", "layout");
  revalidatePath("/admin/bids");
  return { ok: true, message: "Ranking credit saved." };
}
