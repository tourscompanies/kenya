import Link from "next/link";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { Phone } from "@/lib/icons";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Badge } from "@/components/ui/badge";
import { getAuthUser } from "@/lib/supabase/server";
import { formatDate, formatKes } from "@/lib/utils";
import { myEnquiries } from "../data";

export default async function MyEnquiries() {
  // The user id comes from the sign-in token (checked locally), so the query starts without waiting for the profile
  const v = (await getAuthUser())!;
  const rows = await myEnquiries(v.id);
  return (
    <>
      <PageTitle title="Enquiries & bookings" text="Requests you sent to companies while signed in. Booking requests are not confirmed until the company replies — no payment is taken on this site." />
      {rows.length ? (
        <div className="space-y-4">
          {rows.map((e) => {
            const href = e.package ? `/packages/${e.package.slug}` : e.hotel ? `/hotels/${e.hotel.slug}` : e.vehicle ? `/car-hire/${e.vehicle.slug}` : e.company ? `/companies/${e.company.slug}` : "#";
            const wa = e.company?.whatsapp?.replace(/\D/g, "");
            return (
              <Panel key={e.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="mb-1 flex flex-wrap gap-1.5">
                      <Badge variant={e.kind === "booking" ? "solid" : "muted"}>{e.kind === "booking" ? "Booking request" : "Enquiry"}</Badge>
                      <Badge variant={e.status === "new" ? "warning" : e.status === "replied" ? "default" : "muted"}>{e.status === "new" ? "Waiting for reply" : e.status === "replied" ? "Company replied" : "Closed"}</Badge>
                    </div>
                    <Link prefetch={false} href={href} className="text-lg font-extrabold hover:text-brand">{e.package?.title ?? e.hotel?.name ?? e.vehicle?.name ?? "General enquiry"}</Link>
                    <p className="text-sm text-muted">
                      to {e.company ? <Link prefetch={false} href={`/companies/${e.company.slug}`} className="font-semibold hover:text-brand">{e.company.name}</Link> : "—"} · sent {formatDate(e.created_at.slice(0, 10))}
                      {e.travel_date && ` · travel ${formatDate(e.travel_date)}`}{e.travellers ? ` · ${e.travellers} traveller${e.travellers > 1 ? "s" : ""}` : ""}
                      {e.total != null && ` · estimate ${formatKes(e.total, e.package?.currency)}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25d366] px-3 text-sm font-bold text-white"><WhatsAppIcon className="size-4" /> WhatsApp</a>}
                    {e.company?.phone && <a href={`tel:${e.company.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-bold"><Phone className="size-4" /> Call</a>}
                  </div>
                </div>
                {e.message && <p className="mt-3 whitespace-pre-line rounded-lg bg-[#f7f8f9] p-3 text-sm text-[#566a7f]">{e.message}</p>}
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel><p className="py-8 text-center text-sm text-muted">No enquiries yet. <Link prefetch={false} href="/packages" className="font-bold text-brand">Browse tours</Link> and send one while signed in.</p></Panel>
      )}
    </>
  );
}
