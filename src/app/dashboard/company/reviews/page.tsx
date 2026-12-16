import Link from "next/link";
import { EmptyState, PageTitle, Panel } from "@/components/dashboard/shell";
import { replyToReview } from "@/app/actions/reviews";
import { createClient } from "@/lib/supabase/server";
import { myCompany } from "@/lib/preview";
import { MessageSquareQuote, Star } from "@/lib/icons";
import { cn, formatDate } from "@/lib/utils";

type Row = { id: string; name: string; rating: number; title: string | null; body: string; created_at: string; reply: string | null; replied_at: string | null; photos: string[]; package: { title: string; slug: string } };

/** Reviews on the company's tours, with a public reply under each. Replies show travellers the business cares. */
export default async function CompanyReviews({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const company = await myCompany();
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = company
    ? await supabase.from("reviews").select("id, name, rating, title, body, created_at, reply, replied_at, photos, package:packages!inner(title, slug, company_id)").eq("status", "approved").eq("package.company_id", company.id).order("created_at", { ascending: false }).limit(100)
    : { data: [] };
  const rows = (data ?? []) as unknown as Row[];
  const waiting = rows.filter((r) => !r.reply).length;
  return (
    <>
      <PageTitle title="Reviews" text={waiting ? `${waiting} review${waiting === 1 ? "" : "s"} without a reply. A short, friendly reply shows future travellers that you care.` : "Reviews travellers left on your tours, and your replies."} />
      {sp.msg && <p role="status" className="mb-4 rounded-xl bg-[#e3f4f1] p-3 text-sm font-semibold text-[#0b6e61]">{sp.msg}</p>}
      {!rows.length ? (
        <Panel><EmptyState icon={MessageSquareQuote} text="No reviews yet. Ask happy travellers to review your tour on its page after their trip." /></Panel>
      ) : (
        <div className="grid gap-4">
          {rows.map((r) => (
            <Panel key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{r.name} <span className="font-normal text-muted">· {formatDate(r.created_at.slice(0, 10))}</span></p>
                  <Link prefetch={false} href={`/packages/${r.package.slug}#reviews`} target="_blank" className="text-xs font-semibold text-[#0b6e61] hover:underline">{r.package.title} ↗</Link>
                </div>
                <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-4", r.rating >= k ? "fill-[#f4b400] text-[#f4b400]" : "text-[#e5e2da]")} />)}</span>
              </div>
              {r.title && <p className="mt-3 font-bold">{r.title}</p>}
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#46564d]">{r.body}</p>
              <form action={replyToReview} className="mt-4 grid gap-2">
                <input type="hidden" name="id" value={r.id} />
                <label className="text-xs font-bold uppercase tracking-wider text-muted" htmlFor={`reply-${r.id}`}>{r.reply ? "Your reply (edit or clear it)" : "Reply publicly"}</label>
                <textarea id={`reply-${r.id}`} name="reply" rows={3} maxLength={1500} defaultValue={r.reply ?? ""} placeholder="Thank you for travelling with us…" className="rounded-xl border border-line bg-white p-3 text-sm outline-none focus:border-[#0d9482]" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted">{r.replied_at ? `Replied ${formatDate(r.replied_at.slice(0, 10))}` : "Shown under the review on your tour page."}</span>
                  <button className="h-10 rounded-xl bg-[#0d9482] px-4 text-sm font-bold text-white hover:bg-[#0b7b6c]">{r.reply ? "Update reply" : "Post reply"}</button>
                </div>
              </form>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
