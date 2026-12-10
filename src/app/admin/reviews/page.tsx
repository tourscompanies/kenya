import { requirePerm } from "@/lib/viewer";
import Link from "next/link";
import { Star } from "lucide-react";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { setReviewStatus } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";

export default async function AdminReviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePerm("reviews.moderate");
  const { status = "pending" } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("reviews").select("id, name, rating, title, body, status, created_at, package:packages(title, slug)").order("created_at", { ascending: false }).limit(200);
  if (["pending", "approved", "rejected"].includes(status)) q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <PageTitle title="Reviews" text="Approve genuine traveller reviews. Rejected reviews stay hidden." />
      <div className="mb-4 flex gap-2">
        {[["pending", "Waiting"], ["approved", "Published"], ["rejected", "Rejected"]].map(([v, l]) => (
          <Link key={v} href={`?status=${v}`} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", status === v ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>
        ))}
      </div>
      <div className="space-y-3">
        {(data ?? []).map((r) => {
          const pkg = r.package as unknown as { title: string; slug: string } | null;
          return (
            <Panel key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 max-w-3xl">
                  <p className="text-xs text-muted">{pkg?.title} · {formatDate(r.created_at.slice(0, 10))}</p>
                  <p className="mt-1 flex items-center gap-2 font-bold">{r.name} <span className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-3.5", r.rating >= n ? "fill-[#f4b400] text-[#f4b400]" : "text-[#cfd6cf]")} />)}</span></p>
                  {r.title && <p className="mt-1 font-bold">{r.title}</p>}
                  <p className="mt-1 whitespace-pre-line text-sm">{r.body}</p>
                </div>
                <form action={setReviewStatus} className="flex gap-1.5">
                  <input type="hidden" name="id" value={r.id} />
                  {r.status !== "approved" && <button name="status" value="approved" className="rounded-md bg-brand px-3 py-1.5 text-xs font-bold text-white">Publish</button>}
                  {r.status !== "rejected" && <button name="status" value="rejected" className="rounded-md border border-line px-3 py-1.5 text-xs font-bold">Reject</button>}
                  <button name="status" value="delete" className="rounded-md px-3 py-1.5 text-xs font-bold text-accent">Delete</button>
                </form>
              </div>
            </Panel>
          );
        })}
        {!data?.length && <Panel><p className="text-sm text-muted">No reviews here.</p></Panel>}
      </div>
    </>
  );
}
