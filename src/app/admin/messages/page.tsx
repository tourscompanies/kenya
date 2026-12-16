import Link from "next/link";
import { PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { formatDate } from "@/lib/utils";
import { topicLabel } from "@/lib/contact-topics";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { Mail } from "@/lib/icons";

const PER = 30;
type Msg = { id: string; name: string; email: string; phone: string | null; topic: string; subject: string | null; message: string; status: string; created_at: string };

/** Messages sent through the Contact Us form. */
export default async function Messages({ searchParams }: { searchParams: Promise<{ page?: string; status?: string }> }) {
  await requirePerm("enquiries.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const status = ["new", "read", "closed"].includes(sp.status ?? "") ? sp.status! : "";
  const supabase = await createClient();
  let q = supabase.from("contact_messages").select("id, name, email, phone, topic, subject, message, status, created_at", { count: "exact" }).order("created_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const [{ data, count }, unread] = await Promise.all([
    q.range((page - 1) * PER, page * PER - 1),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);
  const rows = (data ?? []) as Msg[];
  const tab = (v: string, l: string) => (
    <Link prefetch={false} href={v ? `/admin/messages?status=${v}` : "/admin/messages"} className={`rounded-xl px-4 py-2 text-sm font-bold ${status === v ? "bg-brand text-white" : "bg-white ring-1 ring-line hover:ring-brand"}`}>{l}</Link>
  );
  return (
    <>
      <PageTitle title="Messages" text="Messages sent through the Contact Us page. Reply by email; mark them read or closed to keep track." />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Unread" value={String(unread.count ?? 0)} tone="accent" />
        <StatCard label={status ? `Showing: ${status}` : "All messages"} value={String(count ?? 0)} tone="blue" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">{tab("", "All")}{tab("new", "Unread")}{tab("read", "Read")}{tab("closed", "Closed")}</div>
      <Bulk table="contact_messages" ops={[
        { op: "set:status:read", label: "Mark read" },
        { op: "set:status:closed", label: "Close" },
        { op: "set:status:new", label: "Mark unread" },
        { op: "delete", label: "Delete", tone: "danger", confirm: "Permanently delete {n} messages?" },
      ]}>
        <Panel>
          <div className="mb-2 flex items-center gap-2 border-b border-[#eceef1] pb-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</div>
          <ul className="divide-y divide-[#eceef1]">
            {rows.map((m) => (
              <li key={m.id} className="flex gap-3 py-4">
                <div className="pt-1"><RowCheck id={m.id} label={m.name} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[16px]">{m.name}</strong>
                    <Badge variant={m.status === "new" ? "warning" : m.status === "closed" ? "muted" : "default"}>{m.status === "new" ? "unread" : m.status}</Badge>
                    <span className="rounded-full bg-[#f2f5f0] px-2 py-0.5 text-xs font-bold text-[#4f6554]">{topicLabel(m.topic)}</span>
                    <span className="ml-auto text-xs text-muted">{formatDate(m.created_at.slice(0, 10))}</span>
                  </div>
                  {m.subject && <p className="mt-1 font-semibold">{m.subject}</p>}
                  <p className="mt-1 whitespace-pre-wrap text-sm text-[#3d4a40]">{m.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || topicLabel(m.topic)}`)}`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 font-bold text-white hover:bg-brand-dark"><Mail className="size-3.5" /> Reply to {m.email}</a>
                    {m.phone && <a href={`tel:${m.phone}`} className="font-semibold text-brand hover:underline">{m.phone}</a>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {!rows.length && <p className="py-10 text-center text-sm text-muted">No messages {status ? `marked ${status}` : "yet"}. They arrive here from the Contact Us page.</p>}
        </Panel>
      </Bulk>
      <Pagination total={count ?? 0} page={page} perPage={PER} basePath="/admin/messages" params={status ? { status } : {}} />
    </>
  );
}
