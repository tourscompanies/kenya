import Form from "next/form";
import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { Pencil, Plus, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/dashboard/confirm-submit";
import { StatusSelect } from "@/components/dashboard/enquiry-status";
import { deleteEnquiry } from "@/app/actions/enquiries-admin";
import { requirePerm } from "@/lib/viewer";
import { cn, formatDate } from "@/lib/utils";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";

const PER = 30;
type Row = { id: string; name: string; email: string; phone: string | null; kind: string; status: string; travellers: number | null; travel_date: string | null; message: string | null; created_at: string; company: { name: string; slug: string } | null; package: { title: string } | null; hotel: { name: string } | null; vehicle: { name: string } | null };

export default async function AdminEnquiries({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string; page?: string; q?: string }> }) {
  const v = await requirePerm("enquiries.view");
  const canManage = v.permissions.has("enquiries.manage");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let q = supabase.from("enquiries").select("id, name, email, phone, kind, status, travellers, travel_date, message, created_at, company:companies(name, slug), package:packages(title), hotel:hotels(name), vehicle:vehicles(name)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.kind) q = q.eq("kind", sp.kind);
  const term = sp.q?.trim().replace(/[%,()]/g, " ");
  if (term) q = q.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data, count } = await q;
  const tab = (k: string, val: string | undefined, l: string) => {
    const p = new URLSearchParams();
    const next = { status: sp.status, kind: sp.kind, q: sp.q, [k]: val };
    for (const [a, b] of Object.entries(next)) if (b) p.set(a, b);
    const active = (k === "status" ? sp.status : sp.kind) === val;
    return <Link prefetch={false} key={k + l} href={`?${p}`} className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", active ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>;
  };
  return (
    <>
      <PageTitle title="Enquiries" text="All enquiries and booking requests sent to companies through the site. Companies reply from their own dashboard.">
        {canManage && <Button asChild size="sm"><Link prefetch={false} href="/admin/enquiries/new"><Plus /> Add enquiry</Link></Button>}
      </PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {tab("status", undefined, "All")}{tab("status", "new", "New")}{tab("status", "replied", "Replied")}{tab("status", "closed", "Closed")}
        <span className="mx-2 w-px bg-line" />
        {tab("kind", undefined, "Any type")}{tab("kind", "enquiry", "Enquiries")}{tab("kind", "booking", "Booking requests")}
        <Form className="ml-auto flex gap-2" action="/admin/enquiries">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          {sp.kind && <input type="hidden" name="kind" value={sp.kind} />}
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search name, email or phone" aria-label="Search enquiries" className="h-9 w-60 rounded-lg border border-line bg-white px-3 text-sm" />
          <Button size="sm" variant="outline" className="h-9">Search</Button>
        </Form>
      </div>
      <Bulk table="enquiries" ops={canManage ? [
        { op: "set:status", label: "Set status", options: [["new", "New"], ["replied", "Replied"], ["closed", "Closed"]] },
        { op: "delete", label: "Delete", tone: "danger", confirm: "Delete {n} enquiries? Companies will no longer see them." },
      ] : []}>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]">{canManage && <th className="w-8 pb-3"><SelectAll /></th>}<th className="pb-3">From</th><th className="pb-3">To company</th><th className="pb-3">About</th><th className="pb-3">Trip</th><th className="pb-3">Received</th><th className="pb-3">Status</th>{canManage && <th className="pb-3 text-right">Actions</th>}</tr></thead>
            <tbody>
              {((data ?? []) as unknown as Row[]).map((e) => (
                <tr key={e.id} className="border-t border-[#eceef1] align-top">
                  {canManage && <td className="py-3.5"><RowCheck id={e.id} label={e.name} /></td>}
                  <td className="py-3">{canManage ? <Link prefetch={false} href={`/admin/enquiries/${e.id}`} className="font-bold hover:text-brand">{e.name}</Link> : <strong>{e.name}</strong>}<span className="block text-xs text-muted">{e.email}{e.phone ? ` · ${e.phone}` : ""}</span></td>
                  <td className="py-3">{e.company ? <Link prefetch={false} href={`/companies/${e.company.slug}`} target="_blank" className="hover:text-brand">{e.company.name}</Link> : "—"}</td>
                  <td className="max-w-xs py-3 text-xs">
                    {e.kind === "booking" && <Badge variant="solid" className="mb-1">Booking request</Badge>}
                    <span className="block font-semibold">{e.package?.title ?? e.hotel?.name ?? e.vehicle?.name ?? "General enquiry"}</span>
                    {e.message && <span className="line-clamp-2 text-muted">{e.message}</span>}
                  </td>
                  <td className="py-3 text-xs">{e.travel_date ? formatDate(e.travel_date) : "—"}{e.travellers ? ` · ${e.travellers} pax` : ""}</td>
                  <td className="whitespace-nowrap py-3 text-xs">{formatDate(e.created_at.slice(0, 10))}</td>
                  <td className="py-3">{canManage ? <StatusSelect id={e.id} status={e.status} /> : <Badge variant={e.status === "new" ? "warning" : e.status === "replied" ? "default" : "muted"}>{e.status}</Badge>}</td>
                  {canManage && (
                    <td className="py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button asChild size="sm" variant="outline" className="h-8 px-2.5"><Link prefetch={false} href={`/admin/enquiries/${e.id}`} aria-label={`Edit enquiry from ${e.name}`}><Pencil className="size-4" /></Link></Button>
                        <form action={deleteEnquiry}>
                          <input type="hidden" name="id" value={e.id} />
                          <ConfirmSubmit size="sm" variant="outline" className="h-8 px-2.5 text-accent hover:bg-accent-soft" aria-label={`Delete enquiry from ${e.name}`} message={`Delete the enquiry from ${e.name}? The company will no longer see it.`}><Trash2 className="size-4" /></ConfirmSubmit>
                        </form>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.length && <p className="py-8 text-center text-sm text-muted">{sp.q ? "No enquiries match that search." : "No enquiries yet."}</p>}
        </div>
      </Panel>
      </Bulk>
      <Pagination total={count ?? 0} page={page} perPage={PER} basePath="/admin/enquiries" params={{ status: sp.status, kind: sp.kind, q: sp.q }} />
    </>
  );
}
