import { PageTitle, Panel } from "@/components/dashboard/shell";
import { requirePerm } from "@/lib/viewer";
import { ContactImporter, PhotoCopier } from "./importer";

export default async function ImportCompanies() {
  await requirePerm("companies.manage");
  return (
    <>
      <PageTitle title="Import contact details" text="Fill in missing phone numbers, emails, websites, addresses, map points, cover photos and social links from a CSV. Only empty fields are filled; nothing already on a listing is changed." />
      <Panel><ContactImporter /></Panel>
      <Panel title="Keep imported photos safe" className="mt-5">
        <p className="mb-3 text-sm text-muted">Photos imported from Google Maps and websites are links to other servers and can stop working. This downloads each one into our own storage so it keeps showing on the site.</p>
        <PhotoCopier />
      </Panel>
      <p className="mt-3 text-xs text-muted">Every change is backed up and written to the audit log. Owners can replace imported photos from their dashboard.</p>
    </>
  );
}
