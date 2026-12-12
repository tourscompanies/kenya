"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { audit, getViewer } from "@/lib/viewer";

const schema = z.object({ kind: z.enum(["featured", "top100"]), board: z.string().regex(/^(overall|(category|county):[a-z0-9-]+)$/).max(160), ids: z.array(z.uuid()).max(100) });
export async function saveDisplayOrder(input: unknown): Promise<{ ok: boolean; message: string }> {
  const viewer = await getViewer();
  if (!viewer?.permissions.has("listings.feature")) return { ok: false, message: "You do not have permission to arrange listings." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid order." };
  const { kind, board, ids } = parsed.data;
  const db = await createClient();
  if (new Set(ids).size !== ids.length) return { ok: false, message: "Each company may appear only once." };
  if (ids.length) {
    const { data, error } = await db.rpc("company_order_candidates", { p_kind: kind, p_board: board }).in("id", ids);
    if (error || data?.length !== ids.length) return { ok: false, message: "Some companies are no longer eligible. Reload this page and try again." };
  }
  const { error } = ids.length
    ? await db.from("company_display_orders").upsert({ kind, board, company_ids: ids }, { onConflict: "kind,board" })
    : await db.from("company_display_orders").delete().eq("kind", kind).eq("board", board);
  if (error) return { ok: false, message: "Order could not be saved. Please retry." };
  await audit("company.display_order", "company_display_orders", null, { kind, board, ids });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/", "layout");
  return { ok: true, message: ids.length ? "Display order saved." : "Automatic order restored." };
}
