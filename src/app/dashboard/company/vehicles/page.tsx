import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { getSessionProfile } from "@/lib/supabase/server";
import { formatKes } from "@/lib/utils";
import { companyKey } from "@/lib/preview";

export default async function ListPage() {
  const { supabase, user } = await getSessionProfile();
  const { data: company } = await supabase.from("companies").select("id").eq(...(await companyKey(user!.id))).maybeSingle();
  if (!company) return (<><PageTitle title="Car hire" /><Panel><p className="text-sm text-muted">Create your <Link href="/dashboard/company/profile" className="font-bold text-brand underline">company profile</Link> first.</p></Panel></>);
  const { data } = await supabase.from("vehicles").select("id, slug, name, status, featured, cover_url, daily_rate, currency").eq("company_id", company.id).order("created_at", { ascending: false });
  return (
    <>
      <PageTitle title="Car hire" text="Each listing gets its own page with photos, a WhatsApp booking button and an enquiry form.">
        <Button asChild><Link href="/dashboard/company/vehicles/new"><Plus /> Add vehicle</Link></Button>
      </PageTitle>
      {data?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((x) => (
            <Link key={x.id} href={`/dashboard/company/vehicles/${x.id}`} className="overflow-hidden rounded-xl bg-white shadow-[0_2px_6px_#22303e0d] transition hover:-translate-y-0.5">
              <div className="relative aspect-[16/8] bg-[#dfe6dc]">{x.cover_url && <Image src={x.cover_url} alt="" fill sizes="400px" className="object-cover" />}</div>
              <div className="p-4">
                <div className="mb-1.5 flex gap-2"><Badge variant={x.status === "published" ? "default" : "muted"}>{x.status === "published" ? "Published" : "Draft"}</Badge>{x.featured && <Badge variant="solid">Featured</Badge>}</div>
                <h2 className="font-extrabold">{x.name}</h2>
                <p className="text-sm text-muted">From {formatKes(x.daily_rate, x.currency)} per day</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Panel><p className="text-sm text-muted">Nothing listed yet.</p></Panel>
      )}
    </>
  );
}
