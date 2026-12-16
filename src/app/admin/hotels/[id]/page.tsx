import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/dashboard/shell";
import { HotelForm } from "@/components/dashboard/hotel-form";
import { deleteListing } from "@/app/actions/dashboard";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { adminCompanyOptions } from "@/lib/admin-lookups";
import { requirePerm } from "@/lib/viewer";
import type { Hotel } from "@/lib/types";

export default async function AdminEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requirePerm("listings.moderate");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const { supabase, user } = await getSessionProfile();
  const { data } = await supabase.from("hotels").select("*, company:companies(status)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const x = data as unknown as Hotel & { company_id: string; company: { status: string } | null };
  const [locations, companies] = await Promise.all([getLocations(), adminCompanyOptions()]);
  return (
    <>
      <PageTitle title={x.name} text={created ? "Added. Publish it when it’s ready." : undefined}>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link prefetch={false} href={`/admin/companies/${x.company_id}`}>Back to business</Link></Button>
          <Button asChild size="sm"><a href="#rooms">Manage rooms</a></Button>
          {x.status === "published" && x.company?.status === "approved" && <Button asChild variant="outline" size="sm"><Link prefetch={false} href={`/hotels/${x.slug}`} target="_blank">View <ExternalLink /></Link></Button>}
          <form action={deleteListing}>
            <input type="hidden" name="table" value="hotels" />
            <input type="hidden" name="id" value={x.id} />
            <input type="hidden" name="adminMode" value="1" />
            <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
          </form>
        </div>
      </PageTitle>
      <HotelForm h={x} locations={locations} userId={user!.id} admin={{ companies, companyId: x.company_id }} />
    </>
  );
}
