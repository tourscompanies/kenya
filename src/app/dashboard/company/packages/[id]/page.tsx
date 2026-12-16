import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { PackageForm, type PackageValues } from "@/components/dashboard/package-form";
import { DepartureForm } from "@/components/dashboard/departure-form";
import { deleteDeparture, deletePackage, requestPromotion, requestSponsorship, updateSeats } from "@/app/actions/dashboard";
import { SPONSOR_WEEK_PRICE } from "@/lib/plans";
import { PROMO_WEEK_PRICE } from "@/lib/plans";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { formatKes, formatRange, seatsLabel, siteUrl } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { myCompany } from "@/lib/preview";

export default async function EditPackage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; promo?: string; sponsor?: string }> }) {
  const { id } = await params;
  const { created, promo, sponsor } = await searchParams;
  const { supabase, user } = await getSessionProfile();
  const { data: company } = { data: await myCompany() };
  if (!company) notFound();
  const { data: p } = await supabase.from("packages").select("*, departures(*)").eq("id", id).eq("company_id", company.id).maybeSingle();
  if (!p) notFound();
  const deps = [...(p.departures ?? [])].sort((a, b) => a.start_date.localeCompare(b.start_date));
  const today = new Date().toISOString().slice(0, 10);
  const { data: promos } = deps.length ? await supabase.from("departure_promotions").select("departure_id, status, ends_at").in("departure_id", deps.map((d) => d.id)).in("status", ["pending", "active"]) : { data: [] };
  const { data: sponsorship } = await supabase.from("package_sponsorships").select("status, ends_at").eq("package_id", p.id).in("status", ["pending", "active"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const promoOf = new Map((promos ?? []).map((x) => [x.departure_id as string, x as { status: string; ends_at: string | null }]));
  return (
    <>
      <PageTitle title={p.title} text={created ? "Package created. Now add departure dates below." : "Edit details, then manage departure dates below."}>
        <div className="flex gap-2">
          {p.status === "published" && company.status === "approved" && <Button asChild variant="outline" size="sm"><Link prefetch={false} href={`/packages/${p.slug}`} target="_blank">View on site ↗</Link></Button>}
          <form action={deletePackage}>
            <input type="hidden" name="id" value={p.id} />
            <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
          </form>
        </div>
      </PageTitle>
      <PackageForm p={p as PackageValues} locations={await getLocations()} userId={user!.id} companyApproved={company.status === "approved"} company={(await supabase.from("companies").select("name, logo_url, phone, email, whatsapp, website, licence_verified").eq("id", company.id).maybeSingle()).data} />
      {p.status === "published" && !p.external_source && (
        <Panel title="Sponsor this tour" className="mt-6">
          {sponsor && <p className="mb-3 rounded-xl bg-[#e3f4f1] p-3 text-sm" role="status">{sponsor === "requested" ? "Sponsorship saved. Once payment is confirmed, your tour shows in the Sponsored tours row on other package pages." : sponsor === "exists" ? "This tour is already sponsored or waiting for payment." : "We couldn’t save the request. Please try again."}</p>}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-xl text-sm text-[#56645b]">Show this tour in the <strong>Sponsored tours</strong> row on other package pages, where travellers are already comparing trips. {SPONSOR_WEEK_PRICE.toLocaleString("en-KE")} KSh a week.</p>
            {sponsorship ? (
              <span className="rounded-full bg-[#fdeee6] px-3 py-1.5 text-sm font-bold text-[#c23700]">{sponsorship.status === "active" ? `Sponsored${sponsorship.ends_at ? ` until ${formatRange(sponsorship.ends_at.slice(0, 10), sponsorship.ends_at.slice(0, 10))}` : ""}` : "Awaiting payment"}</span>
            ) : (
              <form action={requestSponsorship} className="flex items-center gap-2">
                <input type="hidden" name="packageId" value={p.id} />
                <select name="weeks" className="h-10 rounded-xl border border-line bg-white px-3 text-sm" aria-label="Weeks">
                  {[1, 2, 4].map((w) => <option key={w} value={w}>{w} week{w === 1 ? "" : "s"} · KSh {(w * SPONSOR_WEEK_PRICE).toLocaleString("en-KE")}</option>)}
                </select>
                <button className="h-10 rounded-xl bg-[#EF4300] px-4 text-sm font-bold text-white hover:bg-[#d23b00]">Sponsor</button>
              </form>
            )}
          </div>
        </Panel>
      )}
      <Panel title="Departure dates" className="mt-6">
        {promo && <p className="mb-4 rounded-xl bg-white p-3 text-sm ring-1 ring-line" role="status">{promo === "requested" ? "Feature request saved. Once payment is confirmed, the date shows first on the public page." : promo === "exists" ? "That date is already featured or waiting for payment." : "We couldn’t save the feature request. Please try again."}</p>}
        {p.trip_type !== "private" && <p className="mb-4 rounded-xl bg-brand-mint/50 p-3 text-sm">Upcoming dates with seats left appear on the public <Link prefetch={false} href={p.trip_type === "hike" ? "/hikes" : "/group-safaris"} target="_blank" className="font-bold text-brand hover:underline">{p.trip_type === "hike" ? "Hikes" : "Group Safaris"}</Link> page. Use <strong>Share</strong> to post a date in WhatsApp or Facebook groups. Travellers book straight to your WhatsApp.</p>}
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
                      {d.end_date >= today && d.seats_left > 0 && p.status === "published" && (
                        <a target="_blank" rel="noopener" className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-[#0b7b6c] hover:underline"
                          href={`https://wa.me/?text=${encodeURIComponent(`${p.title}\n${formatRange(d.start_date, d.end_date)} · ${formatKes(d.price ?? p.price_from, p.currency)} per person · ${seatsLabel(d.seats_left)}\nBook your seat: ${siteUrl()}/packages/${p.slug}?dep=${d.id}`)}`}>
                          <WhatsAppIcon className="size-3.5" /> Share
                        </a>
                      )}
                      {p.trip_type !== "private" && d.end_date >= today && d.seats_left > 0 && p.status === "published" && (
                        promoOf.get(d.id) ? <span className="mb-1 block text-xs font-bold text-accent-dark">{promoOf.get(d.id)!.status === "active" ? `★ Featured${promoOf.get(d.id)!.ends_at ? ` until ${formatRange(promoOf.get(d.id)!.ends_at!.slice(0, 10), promoOf.get(d.id)!.ends_at!.slice(0, 10))}` : ""}` : "Feature: awaiting payment"}</span> : (
                        <form action={requestPromotion} className="mb-1 flex items-center justify-end gap-1">
                          <input type="hidden" name="departureId" value={d.id} />
                          <input type="hidden" name="packageId" value={p.id} />
                          <select name="weeks" defaultValue="1" aria-label="Weeks to feature" className="h-7 rounded-md border border-input px-1 text-xs">{[1, 2, 4].map((w) => <option key={w} value={w}>{w} wk · {formatKes(w * PROMO_WEEK_PRICE)}</option>)}</select>
                          <button className="h-7 rounded-md bg-accent-dark px-2 text-xs font-bold text-white">★ Feature</button>
                        </form>
                      ))}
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
