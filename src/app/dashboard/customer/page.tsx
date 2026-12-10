import Link from "next/link";
import { Compass, Heart, Inbox, Star } from "lucide-react";
import { PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { formatDate } from "@/lib/utils";
import { myEnquiries } from "./data";

export default async function CustomerHome() {
  const v = (await getViewer())!;
  const supabase = await createClient();
  const [enq, saved, reviews] = await Promise.all([
    myEnquiries(v.id, 5),
    supabase.from("favourites").select("id", { count: "exact", head: true }).eq("user_id", v.id),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", v.id),
  ]);
  const { count: enqCount } = await supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("customer_id", v.id);
  return (
    <>
      <PageTitle title={`Hello${v.fullName ? `, ${v.fullName.split(" ")[0]}` : ""}`} text="Your enquiries, saved tours and reviews in one place." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Enquiries sent" value={enqCount ?? 0} href="/dashboard/customer/enquiries" />
        <StatCard label="Saved" value={saved.count ?? 0} tone="accent" href="/dashboard/customer/saved" />
        <StatCard label="Reviews written" value={reviews.count ?? 0} tone="amber" href="/dashboard/customer/reviews" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel title="Latest enquiries" action={<Link href="/dashboard/customer/enquiries" className="text-sm font-bold text-brand hover:underline">All</Link>}>
          {enq.length ? (
            <ul className="divide-y divide-[#eceef1] text-sm">
              {enq.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                  <span><strong>{e.package?.title ?? e.hotel?.name ?? e.vehicle?.name ?? "General enquiry"}</strong><span className="block text-xs text-muted">{e.company?.name} · sent {formatDate(e.created_at.slice(0, 10))}</span></span>
                  <span className="rounded-md bg-brand-mint px-2 py-0.5 text-[11px] font-bold text-brand">{e.status === "new" ? "Sent" : e.status === "contacted" ? "Company replied" : "Closed"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted">You haven’t sent an enquiry while signed in yet. Enquiries you send from a tour, hotel or car hire page will show here.</p>
          )}
        </Panel>
        <Panel title="Plan your next trip">
          <div className="grid gap-2 text-sm">
            {[["/packages", "Browse tour packages", Compass], ["/companies", "Find a tour company", Inbox], ["/hotels", "Hotels & lodges", Star], ["/car-hire", "Car hire", Heart]].map(([href, l, I]) => {
              const Icon = I as typeof Compass;
              return <Link key={href as string} href={href as string} className="flex items-center gap-2 rounded-lg border border-line p-3 font-semibold hover:border-brand hover:bg-brand-mint"><Icon className="size-4 text-brand" />{l as string}</Link>;
            })}
          </div>
        </Panel>
      </div>
    </>
  );
}
