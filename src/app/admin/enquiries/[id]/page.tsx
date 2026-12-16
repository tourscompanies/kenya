import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "@/lib/icons";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { EnquiryForm, type EnquiryRow } from "@/components/dashboard/enquiry-form";
import { ConfirmSubmit } from "@/components/dashboard/confirm-submit";
import { deleteEnquiry } from "@/app/actions/enquiries-admin";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { formatDate, formatKes } from "@/lib/utils";
import { companyOptions } from "../companies";

type Full = EnquiryRow & {
  created_at: string; adults: number | null; youths: number | null; children: number | null; extras: { name: string; price?: number }[];
  company: { name: string; slug: string } | null; package: { title: string; slug: string } | null; hotel: { name: string; slug: string } | null;
  vehicle: { name: string; slug: string } | null; departure: { start_date: string } | null;
};

export default async function EditEnquiry({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requirePerm("enquiries.manage");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const [{ data }, companies] = await Promise.all([
    supabase.from("enquiries").select("*, company:companies(name, slug), package:packages(title, slug), hotel:hotels(name, slug), vehicle:vehicles(name, slug), departure:departures(start_date)").eq("id", id).maybeSingle(),
    companyOptions(),
  ]);
  if (!data) notFound();
  const e = data as unknown as Full;
  const about = e.package ? { label: e.package.title, href: `/packages/${e.package.slug}` } : e.hotel ? { label: e.hotel.name, href: `/hotels/${e.hotel.slug}` } : e.vehicle ? { label: e.vehicle.name, href: `/car-hire/${e.vehicle.slug}` } : null;
  const party = [e.adults && `${e.adults} adults`, e.youths && `${e.youths} youths`, e.children && `${e.children} children`].filter(Boolean).join(", ");
  return (
    <>
      <PageTitle title={`Enquiry from ${e.name}`} text={`Received ${formatDate(e.created_at.slice(0, 10))}${e.company ? ` · to ${e.company.name}` : ""}`}>
        <div className="flex items-center gap-3">
          <Link prefetch={false} href="/admin/enquiries" className="inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft className="size-4" /> All enquiries</Link>
          <form action={deleteEnquiry}>
            <input type="hidden" name="id" value={e.id} />
            <input type="hidden" name="back" value="1" />
            <ConfirmSubmit variant="destructive" size="sm" message="Delete this enquiry? The company will no longer see it.">
              <Trash2 /> Delete
            </ConfirmSubmit>
          </form>
        </div>
      </PageTitle>
      {sp.saved && <p className="mb-4 rounded-lg bg-brand-mint px-4 py-2.5 text-sm font-semibold text-brand">Enquiry added.</p>}
      {(about || party || e.departure || e.extras?.length > 0) && (
        <Panel className="mb-6">
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {about && <div><dt className="text-xs text-muted">About</dt><dd><Link prefetch={false} href={about.href} target="_blank" className="font-semibold hover:text-brand">{about.label}</Link></dd></div>}
            {e.departure && <div><dt className="text-xs text-muted">Departure</dt><dd className="font-semibold">{formatDate(e.departure.start_date)}</dd></div>}
            {party && <div><dt className="text-xs text-muted">Party</dt><dd className="font-semibold">{party}</dd></div>}
            {e.extras?.length > 0 && <div><dt className="text-xs text-muted">Extras</dt><dd className="font-semibold">{e.extras.map((x) => x.name).join(", ")}</dd></div>}
            {e.total != null && <div><dt className="text-xs text-muted">Estimated total</dt><dd className="font-semibold">{formatKes(e.total)}</dd></div>}
          </dl>
        </Panel>
      )}
      <EnquiryForm e={e} companies={companies} />
    </>
  );
}
