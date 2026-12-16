import Link from "next/link";
import { Star, Trash2 } from "@/lib/icons";
import { deleteMyReview } from "@/app/actions/customer";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export default async function MyReviews() {
  // The user id comes from the sign-in token (checked locally), so the query starts without waiting for the profile
  const v = (await getAuthUser())!;
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("id, rating, title, body, status, created_at, package:packages(title, slug)").eq("user_id", v.id).order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as { id: string; rating: number; title: string | null; body: string; status: string; created_at: string; package: { title: string; slug: string } | null }[];
  return (
    <>
      <PageTitle title="My reviews" text="Reviews you posted while signed in. Each one is checked by our team before it appears on the site." />
      {rows.length ? (
        <div className="space-y-4">
          {rows.map((r) => (
            <Panel key={r.id}>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="flex">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < r.rating ? "fill-[#f4b400] text-[#f4b400]" : "text-line"}`} />)}</span>
                <Badge variant={r.status === "approved" ? "default" : r.status === "pending" ? "warning" : "muted"}>{r.status === "approved" ? "Published" : r.status === "pending" ? "Being checked" : "Not published"}</Badge>
                <span className="text-xs text-muted">{formatDate(r.created_at.slice(0, 10))}</span>
                <form action={deleteMyReview} className="ml-auto">
                  <input type="hidden" name="id" value={r.id} />
                  <button className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-accent hover:bg-accent-soft"><Trash2 className="size-3.5" /> Delete</button>
                </form>
              </div>
              {r.package && <Link prefetch={false} href={`/packages/${r.package.slug}`} className="text-sm font-bold text-brand">{r.package.title}</Link>}
              {r.title && <h3 className="mt-1 font-extrabold">{r.title}</h3>}
              <p className="mt-1 text-sm text-[#566a7f]">{r.body}</p>
            </Panel>
          ))}
        </div>
      ) : (
        <Panel><p className="py-8 text-center text-sm text-muted">No reviews yet. After a trip, open the tour page and leave a review while signed in.</p></Panel>
      )}
    </>
  );
}
