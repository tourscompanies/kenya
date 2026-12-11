import { PageTitle, Panel } from "@/components/dashboard/shell";
import { requirePerm } from "@/lib/viewer";
import { ContactImporter } from "./importer";

export default async function ImportCompanies() {
  await requirePerm("companies.manage");
  return (
    <>
      <PageTitle title="Import contact details" text="Fill in missing phone numbers, emails, websites, addresses, map points, cover photos and social links from a CSV. Only empty fields are filled; nothing already on a listing is changed." />
      <Panel><ContactImporter /></Panel>
      <p className="mt-3 text-xs text-muted">Every change is backed up and written to the audit log. Owners can replace imported photos from their dashboard.</p>
    </>
  );
}
