import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Badge } from "@/components/ui/badge";
import { reviewClaim } from "@/app/actions/claims";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { cn, formatDate } from "@/lib/utils";
import { RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { BulkReview } from "@/components/dashboard/bulk-review";

type Row = { id: string; full_name: string; position: string | null; phone: string; email: string; evidence: string | null; status: string; review_note: string | null; created_at: string; company: { name: string; slug: string; phone: string | null; email: string | null; website: string | null } | null };

export default async function Claims({ searchParams }: { searchParams: Promise<{ status?: string; msg?: string }> }) {
  await requirePerm("companies.manage");
  const sp = await searchParams;
  const status = ["approved", "rejected"].includes(sp.status ?? "") ? sp.status! : "pending";
  const supabase = await createClient();
  const { data } = await supabase.from("listing_claims").select("id, full_name, position, phone, email, evidence, status, review_note, created_at, company:companies(name, slug, phone, email, website)").eq("status", status).order("created_at", { ascending: status === "pending" }).limit(100);
  const rows = (data ?? []) as unknown as Row[];
  return (
    <>
      <PageTitle title="Listing claims" text="Businesses asking to manage their listing. Check the claimant against the contacts on the listing before approving." />
      {sp.msg && <p className="mb-4 rounded-lg bg-brand-mint p-3 text-sm font-semibold text-brand" role="status">{sp.msg}</p>}
      <div className="mb-4 flex gap-2">
        {["pending", "approved", "rejected"].map((s) => <Link prefetch={false} key={s} href={`?status=${s}`} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold capitalize", status === s ? "bg-brand text-white" : "bg-white text-muted")}>{s === "pending" ? "Waiting for review" : s}</Link>)}
      </div>
      <BulkReview kind="listing_claims" ops={[
        ...(status === "pending" ? [{ op: "approve", label: "Approve" }, { op: "reject", label: "Reject" }] : []),
        { op: "delete", label: "Delete", tone: "danger" as const, confirm: "Delete {n} claims?" },
      ]}>
      {rows.length ? (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</p>
          {rows.map((r) => (
            <Panel key={r.id}>
              <div className="grid gap-5 lg:grid-cols-[1fr_1fr_320px]">
                <div>
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><RowCheck id={r.id} label={r.full_name} /> Listing</p>
                  {r.company ? <Link prefetch={false} href={`/companies/${r.company.slug}`} target="_blank" className="text-lg font-extrabold hover:text-brand">{r.company.name} ↗</Link> : "—"}
                  <p className="mt-1 text-xs text-muted">On file: {r.company?.phone ?? "no phone"} · {r.company?.email ?? "no email"}{r.company?.website ? ` · ${r.company.website.replace(/^https?:\/\//, "")}` : ""}</p>
                  <p className="mt-2 text-xs text-muted">Claimed {formatDate(r.created_at.slice(0, 10))}</p>
                </div>
                <div className="text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8592a3]">Claimant</p>
                  <strong>{r.full_name}</strong>{r.position && <span className="text-muted"> · {r.position}</span>}
                  <p><a href={`tel:${r.phone}`} className="text-brand">{r.phone}</a> · <a href={`mailto:${r.email}`} className="text-brand">{r.email}</a></p>
                  {r.evidence && <p className="mt-2 whitespace-pre-line rounded-lg bg-[#f7f8f9] p-2.5 text-xs text-[#566a7f]">{r.evidence}</p>}
                </div>
                {r.status === "pending" ? (
                  <form action={reviewClaim} className="space-y-2">
                    <input type="hidden" name="id" value={r.id} />
                    <textarea name="note" rows={2} maxLength={500} placeholder="Note to the claimant (optional)" className="w-full rounded-lg border border-line p-2 text-sm" />
                    <div className="flex gap-2">
                      <button name="decision" value="approve" className="h-9 flex-1 rounded-lg bg-brand text-sm font-bold text-white">Approve</button>
                      <button name="decision" value="reject" className="h-9 flex-1 rounded-lg border border-line text-sm font-bold text-accent">Reject</button>
                    </div>
                  </form>
                ) : (
                  <div className="text-sm"><Badge variant={r.status === "approved" ? "default" : "muted"}>{r.status}</Badge>{r.review_note && <p className="mt-2 text-xs text-muted">{r.review_note}</p>}</div>
                )}
              </div>
            </Panel>
          ))}
        </div>
      ) : (
        <Panel><p className="py-8 text-center text-sm text-muted">No {status === "pending" ? "claims waiting" : `${status} claims`}.</p></Panel>
      )}
      </BulkReview>
    </>
  );
}
