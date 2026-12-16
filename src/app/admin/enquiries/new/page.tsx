import Link from "next/link";
import { ArrowLeft } from "@/lib/icons";
import { PageTitle } from "@/components/dashboard/shell";
import { EnquiryForm } from "@/components/dashboard/enquiry-form";
import { requirePerm } from "@/lib/viewer";
import { companyOptions } from "../companies";

export default async function NewEnquiry() {
  await requirePerm("enquiries.manage");
  const companies = await companyOptions();
  return (
    <>
      <PageTitle title="Add enquiry" text="Record an enquiry that came in by phone, WhatsApp or email. The company sees it in its dashboard.">
        <Link prefetch={false} href="/admin/enquiries" className="inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft className="size-4" /> All enquiries</Link>
      </PageTitle>
      <EnquiryForm e={null} companies={companies} />
    </>
  );
}
