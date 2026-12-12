"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { audit } from "@/lib/viewer";

type Val = string | boolean | null;
type Field = { perm?: string; values: readonly Val[] };
type Cfg = { perm: string; label: [string, string]; del?: string; fields?: Record<string, Field>; site?: boolean };

/** What each admin list may do in bulk. Every op re-checks the permission here and RLS checks it again in the database. */
const TABLES: Record<string, Cfg> = {
  packages: { perm: "listings.moderate", label: ["package", "packages"], del: "listings.moderate", site: true, fields: { status: { values: ["published", "draft"] }, featured: { perm: "listings.feature", values: [true, false] } } },
  hotels: { perm: "listings.moderate", label: ["hotel", "hotels"], del: "listings.moderate", site: true, fields: { status: { values: ["published", "draft"] }, featured: { perm: "listings.feature", values: [true, false] } } },
  vehicles: { perm: "listings.moderate", label: ["vehicle", "vehicles"], del: "listings.moderate", site: true, fields: { status: { values: ["published", "draft"] }, featured: { perm: "listings.feature", values: [true, false] } } },
  pages: { perm: "content.manage", label: ["page", "pages"], del: "content.manage", site: true, fields: { status: { values: ["published", "draft"] } } },
  posts: { perm: "content.manage", label: ["post", "posts"], del: "content.manage", site: true, fields: { status: { values: ["published", "draft"] }, featured: { values: [true, false] } } },
  enquiries: { perm: "enquiries.manage", label: ["enquiry", "enquiries"], del: "enquiries.manage", fields: { status: { values: ["new", "replied", "closed"] } } },
  reviews: { perm: "reviews.moderate", label: ["review", "reviews"], del: "reviews.moderate", site: true, fields: { status: { values: ["pending", "approved", "rejected"] } } },
  contact_messages: { perm: "enquiries.manage", label: ["message", "messages"], del: "enquiries.manage", fields: { status: { values: ["new", "read", "closed"] } } },
  newsletter_subscribers: { perm: "marketing.manage", label: ["subscriber", "subscribers"], del: "marketing.manage", fields: { status: { values: ["subscribed", "unsubscribed"] } } },
  experts: { perm: "content.manage", label: ["expert", "experts"], del: "content.manage", site: true, fields: { active: { values: [true, false] }, popular: { values: [true, false] } } },
  partners: { perm: "content.manage", label: ["partner", "partners"], del: "content.manage", site: true, fields: { active: { values: [true, false] } } },
  categories: { perm: "companies.manage", label: ["category", "categories"], del: "companies.manage", site: true },
  listing_claims: { perm: "companies.manage", label: ["claim", "claims"], del: "companies.manage" },
  rank_claims: { perm: "finance.manage", label: ["bid", "bids"], del: "finance.manage", site: true },
  memberships: { perm: "finance.manage", label: ["membership", "memberships"], del: "finance.manage", site: true },
  verifications: { perm: "companies.verify", label: ["request", "requests"], del: "companies.verify" },
  counties: { perm: "destinations.manage", label: ["county", "counties"], site: true, fields: { featured: { values: [true, false] } } },
  badges: { perm: "badges.manage", label: ["badge", "badges"], del: "badges.manage", site: true, fields: { active: { values: [true, false] } } },
};

async function perms() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data } = await supabase.rpc("my_permissions");
  return { supabase, has: new Set(((data ?? []) as { permission: string }[]).map((r) => r.permission)) };
}

const parse = (v: string): Val => (v === "true" ? true : v === "false" ? false : v === "null" ? null : v);

/**
 * Bulk op on any configured admin table. `op` is "delete" or "set:<field>:<value>".
 * Deleted rows are copied into the audit log so they can be recovered by hand.
 */
export async function bulkAdmin(table: string, ids: string[], op: string): Promise<{ ok: boolean; message: string }> {
  const cfg = TABLES[table];
  if (!cfg) return { ok: false, message: "This list doesn’t support bulk actions." };
  const clean = [...new Set(ids)].filter((x) => /^[0-9a-f-]{1,36}$/i.test(x)).slice(0, 200);
  if (!clean.length) return { ok: false, message: "Select at least one row." };
  const { supabase, has } = await perms();
  const idCol = table === "counties" ? "id" : "id";
  const name = clean.length === 1 ? cfg.label[0] : cfg.label[1];

  if (op === "delete") {
    if (!cfg.del || !has.has(cfg.del)) return { ok: false, message: "You don’t have permission to delete these." };
    const { data: old } = await supabase.from(table).select("*").in(idCol, clean);
    const { error, count } = await supabase.from(table).delete({ count: "exact" }).in(idCol, clean);
    if (error) return { ok: false, message: error.code === "23503" ? `Some ${cfg.label[1]} are still in use, so they can’t be deleted.` : `We couldn’t delete the selected ${cfg.label[1]}.` };
    await audit(`bulk.delete`, table, null, { ids: clean, rows: old ?? [] });
    done(cfg, table);
    return { ok: true, message: `Deleted ${count ?? clean.length} ${name}.` };
  }

  const [kind, field, raw] = op.split(":");
  const f = kind === "set" ? cfg.fields?.[field] : undefined;
  const value = parse(raw ?? "");
  if (!f || !f.values.includes(value)) return { ok: false, message: "That change isn’t allowed here." };
  if (!has.has(f.perm ?? cfg.perm)) return { ok: false, message: "You don’t have permission to do that." };
  const { error, count } = await supabase.from(table).update({ [field]: value }, { count: "exact" }).in(idCol, clean);
  if (error) return { ok: false, message: `We couldn’t update the selected ${cfg.label[1]}.` };
  await audit(`bulk.${field}`, table, null, { ids: clean, value });
  done(cfg, table);
  return { ok: true, message: `Updated ${count ?? clean.length} ${name}.` };
}

function done(cfg: Cfg, table: string) {
  if (cfg.site) revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin", "layout");
  if (cfg.site) revalidatePath("/", "layout");
  void table;
}

/**
 * Bulk review of requests that must go through their database functions (so owners are notified and
 * the side effects happen): listing claims, plan requests, verification requests and Top 100 bids.
 * "delete" falls through to bulkAdmin.
 */
export async function bulkReview(kind: "listing_claims" | "memberships" | "verifications" | "rank_claims", ids: string[], op: string): Promise<{ ok: boolean; message: string }> {
  if (op === "delete") return bulkAdmin(kind, ids, op);
  const clean = [...new Set(ids)].filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 100);
  if (!clean.length) return { ok: false, message: "Select at least one row." };
  const { supabase, has } = await perms();
  const approve = op === "approve";
  if (op !== "approve" && op !== "reject") return { ok: false, message: "That change isn’t allowed here." };
  let ok = 0;
  const notes: string[] = [];
  for (const id of clean) {
    let res: { data: unknown; error: unknown };
    if (kind === "listing_claims") {
      if (!has.has("companies.manage")) return { ok: false, message: "You don’t have permission to review claims." };
      res = await supabase.rpc("review_claim", { claim_id: id, approve, note: null });
    } else if (kind === "memberships") {
      if (!has.has("finance.manage")) return { ok: false, message: "You don’t have permission to confirm plans." };
      res = approve ? await supabase.rpc("activate_membership", { mid: id, ref: "Confirmed in bulk" }) : await supabase.rpc("cancel_membership", { mid: id });
    } else if (kind === "verifications") {
      if (!has.has("companies.verify")) return { ok: false, message: "You don’t have permission to review verifications." };
      res = await supabase.rpc("review_verification", { vid: id, approve, ref: approve ? "Confirmed in bulk" : null, note: null });
    } else {
      if (!has.has("finance.manage")) return { ok: false, message: "You don’t have permission to confirm bids." };
      const r = await supabase.from("rank_claims").update(approve ? { status: "active", payment_provider: "manual", payment_ref: "Confirmed in bulk" } : { status: "rejected" }).eq("id", id);
      res = { data: r.error ? null : "ok", error: r.error };
    }
    if (!res.error && res.data === "ok") ok++;
    else if (typeof res.data === "string") notes.push(res.data);
  }
  await audit(`bulk.${op}`, kind, null, { ids: clean });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  const skipped = clean.length - ok;
  return { ok: ok > 0, message: `${approve ? "Approved" : "Rejected"} ${ok}.${skipped ? ` ${skipped} skipped${notes[0] ? ` (${notes[0]})` : ""}.` : ""}` };
}
