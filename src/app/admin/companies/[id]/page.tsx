import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Plus, BedDouble, Package } from "@/lib/icons";
import { assignCompanyOwner } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { CompanyForm } from "@/components/dashboard/company-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCategories, getLocations } from "@/lib/queries";
import { requirePerm } from "@/lib/viewer";
import { PromotePanel } from "../promote-panel";
import { OwnerPicker } from "../owner-picker";
import { BadgeFeatureForm } from "@/components/dashboard/badge-feature-form";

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
  const badgeFeature = can.feature ? await supabase.from("company_badge_features").select("backlink_url, expires_at").eq("company_id", c.id).maybeSingle() : { data: null };
  const boards: [string, string][] = [["overall", "Overall Top 100"], ...(cats.data ?? []).map((x) => [`category:${x.slug}`, `${x.name} board`] as [string, string]), ...(counties.data ?? []).map((x) => [`county:${x.slug}`, `${x.name} County board`] as [string, string])];
  const boardName = new Map(boards);
  const placeMap = new Map<string, { board: string; label: string; complimentary: boolean }>();
  for (const r of places.data ?? []) {
    const key = r.scope === "overall" ? "overall" : `${r.scope}:${r.scope_slug}`;
    const prev = placeMap.get(key);
    placeMap.set(key, { board: key, label: boardName.get(key) ?? key, complimentary: (prev?.complimentary ?? false) || r.complimentary });
  }
  const categoryIds = new Set<number>([c.category_id, ...(c.category_ids ?? []), ...(c.additional_category_ids ?? [])]);
  const categorySlugs = categories.filter(cat => categoryIds.has(cat.id)).map(cat => cat.slug);
  const canManageListings = v.permissions.has("listings.moderate");
  const packageEligible = (pk.count ?? 0) > 0 || categorySlugs.some(slug => ["safari-operators", "travel-agencies", "tour-guides", "adventure-tours", "holiday-specialists", "corporate-travel"].includes(slug));
  const hotelEligible = (ho.count ?? 0) > 0 || categorySlugs.includes("hotels-lodges");
  const properties = canManageListings && hotelEligible ? await supabase.from("hotels").select("id, name, status, rooms").eq("company_id", c.id).order("name") : { data: [], error: null };
  const have = new Set((mine.data ?? []).map((r) => r.badge_id));
  const owner = c.owner as { email: string | null; full_name: string | null } | null;
  return (
    <>
      <PageTitle title={c.name} text={created ? "Company added. It is live and can be claimed by the business." : owner ? `Owner: ${owner.full_name ?? ""} ${owner.email ?? ""}` : "No owner yet: the business can claim this listing."}>
        <div className="flex items-center gap-2">
          <Badge variant={c.status === "approved" ? "default" : c.status === "pending" ? "warning" : "sample"}>{c.status === "approved" ? "Live" : c.status}</Badge>
          {c.status === "approved" && <Button asChild variant="outline" size="sm"><Link prefetch={false} href={`/companies/${c.slug}`} target="_blank">View <ExternalLink /></Link></Button>}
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
              <OwnerPicker />
              <label className="flex items-start gap-2 text-xs text-muted"><input name="confirm" type="checkbox" required className="mt-0.5 accent-brand" /> I confirm this account is authorised to manage this business.</label>
              <button className="min-h-11 rounded-xl bg-brand px-5 py-2 text-sm font-bold text-white">Assign business</button>
            </form>
          )}
        </Panel>
      )}
      <Panel className="mb-5">
        <div className="flex flex-wrap gap-2 text-sm">
          <Link prefetch={false} href={`/admin/packages?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{pk.count ?? 0} packages</Link>
          <Link prefetch={false} href={`/admin/hotels?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{ho.count ?? 0} hotels</Link>
          <Link prefetch={false} href={`/admin/vehicles?company=${c.id}`} className="rounded-lg bg-[#f2f5f0] px-3 py-1.5 font-semibold hover:text-brand">{ve.count ?? 0} vehicles</Link>
          <span className="ml-auto text-xs text-muted">Approve, reject or delete from the Companies list.</span>
        </div>
      </Panel>
      {canManageListings && (packageEligible || hotelEligible) && (
        <Panel title="Packages and accommodation" className="mb-5">
          <div className="grid gap-4 lg:grid-cols-2">
            {packageEligible && <section className="rounded-xl border border-line p-4">
              <h3 className="flex items-center gap-2 font-bold"><Package className="size-5 text-brand" /> Tour packages</h3>
              <p className="mt-2 text-sm text-muted">Create safari itineraries, prices and departures for this business.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link prefetch={false} href={`/admin/packages/new?company=${c.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white"><Plus className="size-4" /> Add package</Link>
                <Link prefetch={false} href={`/admin/packages?company=${c.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold">Manage {pk.count ?? 0} packages</Link>
              </div>
            </section>}
            {hotelEligible && <section className="rounded-xl border border-line p-4">
              <h3 className="flex items-center gap-2 font-bold"><BedDouble className="size-5 text-brand" /> Hotel rooms</h3>
              <p className="mt-2 text-sm text-muted">Add room types, nightly rates, photos and guest capacity.</p>
              {properties.error ? <p role="alert" className="mt-3 text-sm text-accent-dark">Could not load properties. Use the hotel list to manage rooms.</p> : (properties.data ?? []).map(h => (
                <div key={h.id} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-paper p-3">
                  <div className="min-w-0"><p className="break-words text-sm font-semibold">{h.name}</p><p className="text-xs text-muted">{Array.isArray(h.rooms) ? h.rooms.length : 0} room types · {h.status}</p></div>
                  <Link prefetch={false} href={`/admin/hotels/${h.id}#rooms`} className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-brand px-3 text-xs font-bold text-white"><Plus className="size-4" /> Add / edit rooms</Link>
                </div>
              ))}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link prefetch={false} href={`/admin/hotels/new?company=${c.id}#rooms`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-brand"><Plus className="size-4" /> Add property with rooms</Link>
                <Link prefetch={false} href={`/admin/hotels?company=${c.id}`} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand">Manage properties</Link>
              </div>
            </section>}
          </div>
        </Panel>
      )}
      {(can.feature || can.badges || can.verify) && (
        <PromotePanel id={c.id} can={can} plan={Number(lvl.data ?? 0)} verifiedUntil={c.verified_until ?? null} boards={boards} places={[...placeMap.values()]} credits={(places.data ?? []).filter(r => r.complimentary && r.payment_provider === "complimentary").map(r => ({ id: r.id, amount: Number(r.amount), board: r.scope === "overall" ? "Overall" : boardName.get(`${r.scope}:${r.scope_slug}`) ?? `${r.scope}:${r.scope_slug}` }))}
          badges={(allBadges.data ?? []).map((b) => ({ ...b, has: have.has(b.id) }))} />
      )}
      {can.feature && <BadgeFeatureForm id={c.id} feature={badgeFeature.data} />}
      <CompanyForm c={{ ...c, lat: coords?.[0]?.lat ?? null, lng: coords?.[0]?.lng ?? null }} categories={categories} locations={locations} userId={user!.id} defaultEmail="" admin={{ companyId: c.id }} />
    </>
  );
}
