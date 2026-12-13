import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "@/lib/icons";
import { assignCompanyOwner } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { CompanyForm } from "@/components/dashboard/company-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCategories, getLocations } from "@/lib/queries";
import { requirePerm } from "@/lib/viewer";
import { PromotePanel } from "../promote-panel";

export default async function AdminEditCompany({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; ownership?: string }> }) {
  const v = await requirePerm("companies.manage");
  const [{ id }, { created, ownership }] = await Promise.all([params, searchParams]);
  const { supabase, user } = await getSessionProfile();
  const [{ data: c }, categories, locations] = await Promise.all([
    supabase.from("companies").select("*, owner:profiles!companies_owner_id_fkey(email, full_name)").eq("id", id).maybeSingle(),
    getCategories(),
    getLocations(),
  ]);
  if (!c) notFound();
  const { data: coords } = c.geom ? await supabase.rpc("company_coords", { cid: c.id }) : { data: null };
  const [pk, ho, ve] = await Promise.all(["packages", "hotels", "vehicles"].map((t) => supabase.from(t).select("id", { count: "exact", head: true }).eq("company_id", c.id)));
  const can = { feature: v.permissions.has("listings.feature"), badges: v.permissions.has("badges.manage"), verify: v.permissions.has("companies.verify") };
  const [lvl, allBadges, mine, places, cats, counties] = await Promise.all([
    supabase.rpc("plan_level", { cid: c.id }),
    supabase.from("badges").select("id, name, color").order("sort"),
    supabase.from("company_badges").select("badge_id").eq("company_id", c.id),
    supabase.from("rank_claims").select("id, scope, scope_slug, complimentary, amount, payment_provider").eq("company_id", c.id).eq("status", "active"),
    supabase.from("categories").select("slug, name").order("sort"),
    supabase.from("counties").select("slug, name").order("name"),
  ]);
  const boards: [string, string][] = [["overall", "Overall Top 100"], ...(cats.data ?? []).map((x) => [`category:${x.slug}`, `${x.name} board`] as [string, string]), ...(counties.data ?? []).map((x) => [`county:${x.slug}`, `${x.name} County board`] as [string, string])];
  const boardName = new Map(boards);
  const placeMap = new Map<string, { board: string; label: string; complimentary: boolean }>();
  for (const r of places.data ?? []) {
    const key = r.scope === "overall" ? "overall" : `${r.scope}:${r.scope_slug}`;
    const prev = placeMap.get(key);
    placeMap.set(key, { board: key, label: boardName.get(key) ?? key, complimentary: (prev?.complimentary ?? false) || r.complimentary });
  }
  const have = new Set((mine.data ?? []).map((r) => r.badge_id));
  const owner = c.owner as { email: string | null; full_name: string | null } | null;
  return (
    <>
      <PageTitle title={c.name} text={created ? "Company added. It is live and can be claimed by the business." : owner ? `Owner: ${owner.full_name ?? ""} ${owner.email ?? ""}` : "No owner yet: the business can claim this listing."}>
        <div className="flex items-center gap-2">
          <Badge variant={c.status === "approved" ? "default" : c.status === "pending" ? "warning" : "sample"}>{c.status === "approved" ? "Live" : c.status}</Badge>
          {c.status === "approved" && <Button asChild variant="outline" size="sm"><Link href={`/companies/${c.slug}`} target="_blank">View <ExternalLink /></Link></Button>}
        </div>
      </PageTitle>
      {v.permissions.has("users.manage") && (
        <Panel className="mb-5">
          <h2 className="text-base font-bold">Business ownership</h2>
          {ownership && <p role="status" className="mt-3 rounded-lg bg-brand-mint p-3 text-sm text-brand-deep">{ownership}</p>}
          {c.owner_id ? <p className="mt-2 break-all text-sm text-muted">Assigned to {owner?.email || owner?.full_name || "a registered account"}.</p> : c.is_sample ? <p className="mt-2 text-sm text-muted">Sample listings cannot be assigned.</p> : (
            <form action={assignCompanyOwner} className="mt-3 max-w-xl space-y-3">
              <input type="hidden" name="id" value={c.id} />
              <p className="text-sm text-muted">Link this business to an existing registered account. The user will be able to manage the business and choose a paid plan.</p>
              <label className="block text-sm font-semibold">Registered user&apos;s email
                <input name="email" type="email" required autoComplete="off" maxLength={200} placeholder="user@example.com" className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-white px-3 text-base" />
              </label>
              <label className="flex items-start gap-2 text-xs text-muted"><input name="confirm" type="checkbox" required className="mt-0.5 accent-brand" /> I confirm this account is authorised to manage this business.</label>
              <button className="min-h-11 rounded-xl bg-brand px-5 py-2 text-sm font-bold text-white">Assign business</button>
            </form>
          )}
        </Panel>
      )}
      <Panel className="mb-5">
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={`/admin/packages?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{pk.count ?? 0} packages</Link>
          <Link href={`/admin/hotels?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{ho.count ?? 0} hotels</Link>
          <Link href={`/admin/vehicles?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{ve.count ?? 0} vehicles</Link>
          <span className="ml-auto text-xs text-muted">Approve, reject or delete from the Companies list.</span>
        </div>
      </Panel>
      {(can.feature || can.badges || can.verify) && (
        <PromotePanel id={c.id} can={can} plan={Number(lvl.data ?? 0)} verifiedUntil={c.verified_until ?? null} boards={boards} places={[...placeMap.values()]} credits={(places.data ?? []).filter(r => r.complimentary && r.payment_provider === "complimentary").map(r => ({ id: r.id, amount: Number(r.amount), board: r.scope === "overall" ? "Overall" : boardName.get(`${r.scope}:${r.scope_slug}`) ?? `${r.scope}:${r.scope_slug}` }))}
          badges={(allBadges.data ?? []).map((b) => ({ ...b, has: have.has(b.id) }))} />
      )}
      <CompanyForm c={{ ...c, lat: coords?.[0]?.lat ?? null, lng: coords?.[0]?.lng ?? null }} categories={categories} locations={locations} userId={user!.id} defaultEmail="" admin={{ companyId: c.id }} />
    </>
  );
}
