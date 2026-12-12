import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { setEnquiryStatus } from "@/app/actions/dashboard";
import { getSessionProfile } from "@/lib/supabase/server";
import { cn, formatDate, formatKes, formatRange } from "@/lib/utils";
import { companyKey } from "@/lib/preview";

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const { supabase, user } = await getSessionProfile();
  const { data: company } = await supabase.from("companies").select("id").eq(...(await companyKey(user!.id))).maybeSingle();
  let q = supabase
    .from("enquiries")
    .select("*, package:packages(title, slug), departure:departures(start_date, end_date), hotel:hotels(name, slug), vehicle:vehicles(name, slug)")
    .eq("company_id", company?.id ?? "00000000-0000-0000-0000-000000000000")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status && ["new", "replied", "closed"].includes(status)) q = q.eq("status", status);
  const { data: rows } = await q;
  const tabs = [["", "All"], ["new", "New"], ["replied", "Replied"], ["closed", "Closed"]];
  return (
    <>
      <PageTitle title="Enquiries" text="Messages from travellers. Reply by email or phone, then update the status." />
      <div className="mb-4 flex gap-2">
        {tabs.map(([v, l]) => (
          <Link key={v} href={v ? `?status=${v}` : "?"} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", (status ?? "") === v ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>
        ))}
      </div>
      {rows?.length ? (
        <div className="space-y-3">
          {rows.map((e) => {
            const pkg = e.package as { title: string; slug: string } | null;
            const dep = e.departure as { start_date: string; end_date: string } | null;
            const hotel = e.hotel as { name: string } | null;
            const vehicle = e.vehicle as { name: string } | null;
            return (
              <Panel key={e.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-lg">{e.name}</strong>
                      {e.kind === "booking" && <Badge variant="solid">Booking request</Badge>}
                      <Badge variant={e.status === "new" ? "sample" : e.status === "replied" ? "default" : "muted"}>{e.status}</Badge>
                      <span className="text-xs text-muted">{formatDate(e.created_at.slice(0, 10))}</span>
                    </div>
                    <p className="mt-1 text-sm">
                      {pkg ? <>About <strong>{pkg.title}</strong></> : hotel ? <>Stay at <strong>{hotel.name}</strong></> : vehicle ? <>Hire of <strong>{vehicle.name}</strong></> : "General enquiry"}
                      {dep && <> · {formatRange(dep.start_date, dep.end_date)}</>}
                      {e.travel_date && <> · {formatDate(e.travel_date)}</>}
                      {e.kind === "booking" && <> · {e.adults ?? 0} adults{e.youths ? `, ${e.youths} youth` : ""}{e.children ? `, ${e.children} children` : ""}</>}
                      {e.total != null && <> · <strong>{formatKes(e.total)}</strong></>}
                      {e.travellers && <> · {e.travellers} {e.travellers === 1 ? "traveller" : "travellers"}</>}
                    </p>
                    {e.message && <p className="mt-2 whitespace-pre-line rounded-lg bg-[#f7f8f5] p-3 text-sm">{e.message}</p>}
                    <div className="mt-3 flex flex-wrap gap-4 text-sm">
                      <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Your enquiry${pkg ? `: ${pkg.title}` : ""}`)}`} className="flex items-center gap-1.5 font-bold text-brand hover:underline"><Mail className="size-4" /> {e.email}</a>
                      {e.phone && <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 font-bold text-brand hover:underline"><Phone className="size-4" /> {e.phone}</a>}
                    </div>
                  </div>
                  <form action={setEnquiryStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={e.id} />
                    {(["new", "replied", "closed"] as const).map((s) => (
                      <button key={s} name="status" value={s} disabled={e.status === s} className={cn("rounded-lg border px-3 py-1.5 text-xs font-bold capitalize", e.status === s ? "border-brand bg-brand-mint text-brand" : "border-line text-muted hover:bg-[#f2f4f2]")}>
                        {s}
                      </button>
                    ))}
                  </form>
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel><p className="text-sm text-muted">No enquiries {status ? `marked “${status}”` : "yet"}.</p></Panel>
      )}
    </>
  );
}
