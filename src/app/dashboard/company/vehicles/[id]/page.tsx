import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/dashboard/shell";
import { VehicleForm } from "@/components/dashboard/vehicle-form";
import { deleteListing } from "@/app/actions/dashboard";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import type { Vehicle } from "@/lib/types";
import { companyKey } from "@/lib/preview";

export default async function EditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const { supabase, user } = await getSessionProfile();
  const { data: company } = await supabase.from("companies").select("id, status").eq(...(await companyKey(user!.id))).maybeSingle();
  if (!company) notFound();
  const { data } = await supabase.from("vehicles").select("*").eq("id", id).eq("company_id", company.id).maybeSingle();
  if (!data) notFound();
  const x = data as unknown as Vehicle;
  return (
    <>
      <PageTitle title={x.name} text={created ? "Added. Publish it when it’s ready." : undefined}>
        <div className="flex gap-2">
          {x.status === "published" && company.status === "approved" && <Button asChild variant="outline" size="sm"><Link href={`/car-hire/${x.slug}`} target="_blank">View on site ↗</Link></Button>}
          <form action={deleteListing}>
            <input type="hidden" name="table" value="vehicles" />
            <input type="hidden" name="id" value={x.id} />
            <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
          </form>
        </div>
      </PageTitle>
      <VehicleForm v={x} locations={await getLocations()} userId={user!.id} />
    </>
  );
}
