import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { cn, formatDate } from "@/lib/utils";

const PER = 30;
type Row = { id: string; name: string; email: string; phone: string | null; kind: string; status: string; travellers: number | null; travel_date: string | null; message: string | null; created_at: string; company: { name: string; slug: string } | null; package: { title: string } | null; hotel: { name: string } | null; vehicle: { name: string } | null };

export default async function AdminEnquiries({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string; page?: string }> }) {
  await requirePerm("enquiries.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let q = supabase.from("enquiries").select("id, name, email, phone, kind, status, travellers, travel_date, message, created_at, company:companies(name, slug), package:packages(title), hotel:hotels(name), vehicle:vehicles(name)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.kind) q = q.eq("kind", sp.kind);
  const { data, count } = await q;
  const tab = (k: string, val: string | undefined, l: string) => {
    const p = new URLSearchParams();
    const next = { status: sp.status, kind: sp.kind, [k]: val };
    for (const [a, b] of Object.entries(next)) if (b) p.set(a, b);
    const active = (k === "status" ? sp.status : sp.kind) === val;
    return <Link key={k + l} href={`?${p}`} className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", active ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>;
  };
  return (
    <>
      <PageTitle title="Enquiries" text="All enquiries and booking requests sent to companies through the site. Companies reply from their own dashboard." />
      <div className="mb-4 flex flex-wrap gap-2">
        {tab("status", undefined, "All")}{tab("status", "new", "New")}{tab("status", "contacted", "Contacted")}{tab("status", "closed", "Closed")}
        <span className="mx-2 w-px bg-line" />
        {tab("kind", undefined, "Any type")}{tab("kind", "enquiry", "Enquiries")}{tab("kind", "booking", "Booking requests")}
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#8592a3]"><th className="pb-3">From</th><th className="pb-3">To company</th><th className="pb-3">About</th><th className="pb-3">Trip</th><th className="pb-3">Received</th><th className="pb-3">Status</th></tr></thead>
            <tbody>
              {((data ?? []) as unknown as Row[]).map((e) => (
                <tr key={e.id} className="border-t border-[#eceef1] align-top">
                  <td className="py-3"><strong>{e.name}</strong><span className="block text-xs text-muted">{e.email}{e.phone ? ` · ${e.phone}` : ""}</span></td>
                  <td className="py-3">{e.company ? <Link href={`/companies/${e.company.slug}`} target="_blank" className="hover:text-brand">{e.company.name}</Link> : "—"}</td>
                  <td className="max-w-xs py-3 text-xs">
                    {e.kind === "booking" && <Badge variant="solid" className="mb-1">Booking request</Badge>}
                    <span className="block font-semibold">{e.package?.title ?? e.hotel?.name ?? e.vehicle?.name ?? "General enquiry"}</span>
                    {e.message && <span className="line-clamp-2 text-muted">{e.message}</span>}
                  </td>
                  <td className="py-3 text-xs">{e.travel_date ? formatDate(e.travel_date) : "—"}{e.travellers ? ` · ${e.travellers} pax` : ""}</td>
                  <td className="whitespace-nowrap py-3 text-xs">{formatDate(e.created_at.slice(0, 10))}</td>
                  <td className="py-3"><Badge variant={e.status === "new" ? "warning" : e.status === "contacted" ? "default" : "muted"}>{e.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.length && <p className="py-8 text-center text-sm text-muted">No enquiries yet.</p>}
        </div>
      </Panel>
      <Pagination total={count ?? 0} page={page} perPage={PER} basePath="/admin/enquiries" params={{ status: sp.status, kind: sp.kind }} />
    </>
  );
}
