import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { CompanyForm } from "@/components/dashboard/company-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCategories, getLocations } from "@/lib/queries";
import { requirePerm } from "@/lib/viewer";

export default async function AdminEditCompany({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requirePerm("companies.manage");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const { supabase, user } = await getSessionProfile();
  const [{ data: c }, categories, locations] = await Promise.all([
    supabase.from("companies").select("*, owner:profiles!companies_owner_id_fkey(email, full_name)").eq("id", id).maybeSingle(),
    getCategories(),
    getLocations(),
  ]);
  if (!c) notFound();
  const { data: coords } = c.geom ? await supabase.rpc("company_coords", { cid: c.id }) : { data: null };
  const [pk, ho, ve] = await Promise.all(["packages", "hotels", "vehicles"].map((t) => supabase.from(t).select("id", { count: "exact", head: true }).eq("company_id", c.id)));
  const owner = c.owner as { email: string | null; full_name: string | null } | null;
  return (
    <>
      <PageTitle title={c.name} text={created ? "Company added. It is live and can be claimed by the business." : owner ? `Owner: ${owner.full_name ?? ""} ${owner.email ?? ""}` : "No owner yet: the business can claim this listing."}>
        <div className="flex items-center gap-2">
          <Badge variant={c.status === "approved" ? "default" : c.status === "pending" ? "warning" : "sample"}>{c.status === "approved" ? "Live" : c.status}</Badge>
          {c.status === "approved" && <Button asChild variant="outline" size="sm"><Link href={`/companies/${c.slug}`} target="_blank">View <ExternalLink /></Link></Button>}
        </div>
      </PageTitle>
      <Panel className="mb-5">
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={`/admin/packages?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{pk.count ?? 0} packages</Link>
          <Link href={`/admin/hotels?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{ho.count ?? 0} hotels</Link>
          <Link href={`/admin/vehicles?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{ve.count ?? 0} vehicles</Link>
          <span className="ml-auto text-xs text-muted">Approve, reject, feature or delete from the Companies list.</span>
        </div>
      </Panel>
      <CompanyForm c={{ ...c, lat: coords?.[0]?.lat ?? null, lng: coords?.[0]?.lng ?? null }} categories={categories} locations={locations} userId={user!.id} defaultEmail="" admin={{ companyId: c.id }} />
    </>
  );
}
