import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { PackageForm, type PackageValues } from "@/components/dashboard/package-form";
import { DepartureForm } from "@/components/dashboard/departure-form";
import { deleteDeparture, deletePackage, updateSeats } from "@/app/actions/dashboard";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { formatKes, formatRange, seatsLabel } from "@/lib/utils";
import { myCompany } from "@/lib/preview";

export default async function EditPackage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const { supabase, user } = await getSessionProfile();
  const { data: company } = { data: await myCompany() };
  if (!company) notFound();
  const { data: p } = await supabase.from("packages").select("*, departures(*)").eq("id", id).eq("company_id", company.id).maybeSingle();
  if (!p) notFound();
  const deps = [...(p.departures ?? [])].sort((a, b) => a.start_date.localeCompare(b.start_date));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <PageTitle title={p.title} text={created ? "Package created. Now add departure dates below." : "Edit details, then manage departure dates below."}>
        <div className="flex gap-2">
          {p.status === "published" && company.status === "approved" && <Button asChild variant="outline" size="sm"><Link href={`/packages/${p.slug}`} target="_blank">View on site ↗</Link></Button>}
          <form action={deletePackage}>
            <input type="hidden" name="id" value={p.id} />
            <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
          </form>
        </div>
      </PageTitle>
      <PackageForm p={p as PackageValues} locations={await getLocations()} userId={user!.id} companyApproved={company.status === "approved"} company={(await supabase.from("companies").select("name, logo_url, phone, email, whatsapp, website, licence_verified").eq("id", company.id).maybeSingle()).data} />
      <Panel title="Departure dates" className="mt-6">
        <DepartureForm packageId={p.id} days={p.duration_days} groupSize={p.group_size_max} />
        <div className="mt-6 overflow-x-auto">
          {deps.length ? (
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="pb-3">Dates</th><th className="pb-3">Price</th><th className="pb-3">Status</th><th className="pb-3">Places left</th><th /></tr></thead>
              <tbody>
                {deps.map((d) => (
                  <tr key={d.id} className={`border-t border-[#eceef1] ${d.end_date < today ? "opacity-50" : ""}`}>
                    <td className="py-3 font-bold">{formatRange(d.start_date, d.end_date)}</td>
                    <td className="py-3">{formatKes(d.price ?? p.price_from, p.currency)}</td>
                    <td className="py-3">{d.end_date < today ? "Past" : seatsLabel(d.seats_left)}</td>
                    <td className="py-3">
                      <form action={updateSeats} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="packageId" value={p.id} />
                        <input name="seatsLeft" type="number" min={0} max={d.seats_total} defaultValue={d.seats_left} className="h-9 w-20 rounded-lg border border-input px-2" aria-label="Places left" />
                        <span className="text-xs text-muted">of {d.seats_total}</span>
                        <Button size="sm" variant="outline">Update</Button>
                      </form>
                    </td>
                    <td className="py-3 text-right">
                      <form action={deleteDeparture}>
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="packageId" value={p.id} />
                        <button className="text-xs font-bold text-accent hover:underline">Remove</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted">No dates yet. Without dates, travellers can still enquire with their preferred dates.</p>
          )}
        </div>
      </Panel>
    </>
  );
}
