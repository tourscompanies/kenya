import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/dashboard/shell";
import { VehicleForm } from "@/components/dashboard/vehicle-form";
import { deleteListing } from "@/app/actions/dashboard";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { adminCompanyOptions } from "@/lib/admin-lookups";
import { requirePerm } from "@/lib/viewer";
import type { Vehicle } from "@/lib/types";

export default async function AdminEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requirePerm("listings.moderate");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const { supabase, user } = await getSessionProfile();
  const { data } = await supabase.from("vehicles").select("*, company:companies(status)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const x = data as unknown as Vehicle & { company_id: string; company: { status: string } | null };
  const [locations, companies] = await Promise.all([getLocations(), adminCompanyOptions()]);
  return (
    <>
      <PageTitle title={x.name} text={created ? "Added. Publish it when it’s ready." : undefined}>
        <div className="flex gap-2">
          {x.status === "published" && x.company?.status === "approved" && <Button asChild variant="outline" size="sm"><Link prefetch={false} href={`/car-hire/${x.slug}`} target="_blank">View <ExternalLink /></Link></Button>}
          <form action={deleteListing}>
            <input type="hidden" name="table" value="vehicles" />
            <input type="hidden" name="id" value={x.id} />
            <input type="hidden" name="adminMode" value="1" />
            <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
          </form>
        </div>
      </PageTitle>
      <VehicleForm v={x} locations={locations} userId={user!.id} admin={{ companies, companyId: x.company_id }} />
    </>
  );
}
