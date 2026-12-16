import Link from "next/link";
import { withCovers } from "@/lib/cover";
import Image from "next/image";
import { Plus } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { getSessionProfile } from "@/lib/supabase/server";
import { durationLabel, formatKes } from "@/lib/utils";
import { myCompany } from "@/lib/preview";

export default async function PackagesDashboard() {
  const { supabase } = await getSessionProfile();
  const { data: company } = { data: await myCompany() };
  if (!company)
    return (
      <>
        <PageTitle title="Packages & dates" />
        <Panel><p className="text-sm text-muted">Create your <Link prefetch={false} href="/dashboard/company/profile" className="font-bold text-brand underline">company profile</Link> first, then add packages.</p></Panel>
      </>
    );
  const today = new Date().toISOString().slice(0, 10);
  const { data: packageRows } = await supabase
    .from("packages")
    .select("id, slug, title, status, cover_url, duration_days, duration_nights, price_from, currency, departures(start_date)")
    .eq("company_id", company.id)
    .order("created_at", { ascending: false });
  const packages = withCovers(packageRows);
  return (
    <>
      <PageTitle title="Packages & dates" text="Create itineraries, publish tours to the public directory and manage departure dates.">
        <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link prefetch={false} href="/packages">View public packages</Link></Button><Button asChild><Link prefetch={false} href="/dashboard/company/packages/new"><Plus /> New package</Link></Button></div>
      </PageTitle>
      <Panel className="mb-5"><p className="text-sm text-muted">{company.status === "approved" ? "Published packages appear automatically in the public directory, including travel style, county and trip length filters. Drafts remain private." : "You can create packages now. Published packages become publicly visible once your company is approved."}</p></Panel>
      {packages?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((p) => {
            const upcoming = (p.departures ?? []).filter((d) => d.start_date >= today).length;
            return (
              <Link prefetch={false} key={p.id} href={`/dashboard/company/packages/${p.id}`} className="overflow-hidden rounded-xl bg-white shadow-[0_2px_6px_#22303e0d] transition hover:-translate-y-0.5">
                <div className="relative aspect-[16/8] bg-[#dfe6dc]">{p.cover_url && <Image src={p.cover_url} alt="" fill sizes="400px" className="object-cover" />}</div>
                <div className="p-4">
                  <div className="mb-1.5 flex gap-2">
                    <Badge variant={p.status === "published" ? "default" : "muted"}>{p.status === "published" ? "Published" : "Draft"}</Badge>
                    <Badge variant="muted">{upcoming} upcoming {upcoming === 1 ? "date" : "dates"}</Badge>
                  </div>
                  <h2 className="font-extrabold">{p.title}</h2>
                  <p className="text-sm text-muted">{durationLabel(p.duration_days, p.duration_nights)} · from {formatKes(p.price_from, p.currency)}</p>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <Panel><p className="text-sm text-muted">No packages yet. Add your first itinerary so travellers can see dates and prices.</p></Panel>
      )}
    </>
  );
}
