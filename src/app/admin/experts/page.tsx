import { requirePerm } from "@/lib/viewer";
import Link from "next/link";
import { Plus } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { createClient } from "@/lib/supabase/server";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";

export default async function AdminList() {
  await requirePerm("content.manage");
  const supabase = await createClient();
  const { data } = await supabase.from("experts").select("*, county:counties(name)").order("sort").order("name");
  return (
    <>
      <PageTitle title="Experts">
        <Button asChild><Link prefetch={false} href="/admin/experts/new"><Plus /> Add expert</Link></Button>
      </PageTitle>
      <Bulk table="experts" ops={[
        { op: "set:active:true", label: "Show on site" },
        { op: "set:active:false", label: "Hide" },
        { op: "delete", label: "Delete", tone: "danger", confirm: "Permanently delete {n} experts?" },
      ]}>
      <Panel>
        {data?.length ? (
          <ul className="divide-y divide-[#eceef1]">
            <li className="flex items-center gap-3 pb-3 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</li>
            {data.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 py-3">
                <RowCheck id={x.id} label={x.name} />
                <span className="flex-1">
                  <strong>{x.name}</strong> {!x.active && <Badge variant="muted">Hidden</Badge>} {"is_sample" in x && x.is_sample && <Badge variant="sample">Sample</Badge>}
                  <span className="block text-xs text-muted">{"county" in x ? (x.county as { name: string } | null)?.name ?? "No county" : x.kind}</span>
                </span>
                <Link prefetch={false} href={`/admin/experts/${x.id}`} className="text-sm font-bold text-brand hover:underline">Edit</Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">None yet.</p>}
      </Panel>
      </Bulk>
    </>
  );
}
