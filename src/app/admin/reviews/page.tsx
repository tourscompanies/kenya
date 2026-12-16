import { requirePerm } from "@/lib/viewer";
import Link from "next/link";
import { Star } from "@/lib/icons";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { setReviewStatus } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";

export default async function AdminReviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePerm("reviews.moderate");
  const { status = "pending" } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("reviews").select("id, name, rating, title, body, status, created_at, photos, reply, package:packages(title, slug)").order("created_at", { ascending: false }).limit(200);
  if (["pending", "approved", "rejected"].includes(status)) q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <PageTitle title="Reviews" text="Approve genuine traveller reviews. Rejected reviews stay hidden." />
      <div className="mb-4 flex gap-2">
        {[["pending", "Waiting"], ["approved", "Published"], ["rejected", "Rejected"]].map(([v, l]) => (
          <Link prefetch={false} key={v} href={`?status=${v}`} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", status === v ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>
        ))}
      </div>
      <Bulk table="reviews" ops={[
        { op: "set:status:approved", label: "Publish" },
        { op: "set:status:rejected", label: "Reject" },
        { op: "set:status:pending", label: "Back to waiting" },
        { op: "delete", label: "Delete", tone: "danger", confirm: "Permanently delete {n} reviews?" },
      ]}>
      {!!data?.length && <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</p>}
      <div className="space-y-3">
        {(data ?? []).map((r) => {
          const pkg = r.package as unknown as { title: string; slug: string } | null;
          return (
            <Panel key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 max-w-3xl gap-3">
                  <span className="pt-0.5"><RowCheck id={r.id} label={r.name} /></span>
                  <div className="min-w-0">
                  <p className="text-xs text-muted">{pkg?.title} · {formatDate(r.created_at.slice(0, 10))}</p>
                  <p className="mt-1 flex items-center gap-2 font-bold">{r.name} <span className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-3.5", r.rating >= n ? "fill-[#f4b400] text-[#f4b400]" : "text-[#cfd6cf]")} />)}</span></p>
                  {r.title && <p className="mt-1 font-bold">{r.title}</p>}
                  <p className="mt-1 whitespace-pre-line text-sm">{r.body}</p>
                  {(r.photos ?? []).length > 0 && <div className="mt-2 flex gap-2">{(r.photos as string[]).map((src) => <a key={src} href={src} target="_blank" rel="noopener"><img src={src} alt="Review photo" className="size-16 rounded-lg object-cover ring-1 ring-line" /></a>)}</div>}
                  {r.reply && <p className="mt-2 rounded-lg bg-[#eef8f6] p-2 text-xs"><strong>Company reply:</strong> {r.reply}</p>}
                  </div>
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
      </Bulk>
    </>
  );
}
