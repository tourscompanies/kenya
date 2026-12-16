import Link from "next/link";
import tours from "@/data/viator-kenya.json";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { importPartnerTours, setPartnerToursPublished } from "@/app/actions/partner-tours";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";

export const dynamic = "force-dynamic";

export default async function PartnerTours({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requirePerm("content.manage");
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("packages").select("slug, title, status, price_from, external_rating, external_reviews, destination, updated_at")
    .eq("external_source", "viator").order("external_reviews", { ascending: false }).limit(500);
  const rows = data ?? [];
  const live = rows.filter((r) => r.status === "published").length;
  return (
    <>
      <PageTitle title="Viator partner tours" text="Kenya tours booked on Viator through your Share-with-client link. You earn commission on bookings made within 90 days of a click." />
      {sp.msg && <p role="status" className="mb-4 rounded-lg bg-brand-mint p-3 text-sm font-semibold text-brand">{sp.msg}</p>}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm"><strong>{rows.length}</strong> imported · <strong>{live}</strong> live · <strong>{tours.length}</strong> in the site’s tour file</p>
          <div className="flex flex-wrap gap-2">
            <form action={importPartnerTours}><button className="h-10 rounded-lg bg-brand px-4 text-sm font-bold text-white">{rows.length ? "Refresh tours" : "Import tours"}</button></form>
            {rows.length > 0 && (
              <form action={setPartnerToursPublished}>
                <input type="hidden" name="status" value={live ? "draft" : "published"} />
                <button className="h-10 rounded-lg bg-white px-4 text-sm font-bold ring-1 ring-[#e7ece5]">{live ? "Hide all" : "Show all"}</button>
              </form>
            )}
          </div>
        </div>
      </Panel>
      {rows.length > 0 && (
        <Panel className="mt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-muted"><th className="py-2">Tour</th><th>Place</th><th>From</th><th>Viator rating</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.slug} className="border-t border-[#eef1ec]">
                    <td className="py-2 pr-3"><Link prefetch={false} href={`/packages/${r.slug}`} target="_blank" className="font-semibold text-brand underline-offset-2 hover:underline">{r.title}</Link></td>
                    <td className="pr-3">{r.destination}</td>
                    <td className="pr-3">US${r.price_from}</td>
                    <td className="pr-3">{r.external_rating ?? "–"} ({r.external_reviews ?? 0})</td>
                    <td>{r.status === "published" ? "Live" : "Hidden"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
