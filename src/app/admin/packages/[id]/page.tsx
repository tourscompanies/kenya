import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/dashboard/shell";
import { PackageForm, type PackageValues } from "@/components/dashboard/package-form";
import { deletePackage } from "@/app/actions/dashboard";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { adminCompanyOptions } from "@/lib/admin-lookups";
import { requirePerm } from "@/lib/viewer";

export default async function AdminEditPackage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requirePerm("listings.moderate");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const { supabase, user } = await getSessionProfile();
  const { data: p } = await supabase.from("packages").select("*, company:companies(status)").eq("id", id).maybeSingle();
  if (!p) notFound();
  const [locations, companies] = await Promise.all([getLocations(), adminCompanyOptions()]);
  const live = (p.company as { status: string } | null)?.status === "approved";
  return (
    <>
      <PageTitle title={p.title} text={created ? "Package created. The company can add departure dates from their dashboard." : undefined}>
        <div className="flex gap-2">
          {p.status === "published" && live && <Button asChild variant="outline" size="sm"><Link prefetch={false} href={`/packages/${p.slug}`} target="_blank">View <ExternalLink /></Link></Button>}
          <form action={deletePackage}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="adminMode" value="1" />
            <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
          </form>
        </div>
      </PageTitle>
      <PackageForm p={p as PackageValues} locations={locations} userId={user!.id} companyApproved={live} admin={{ companies, companyId: p.company_id }} />
    </>
  );
}
