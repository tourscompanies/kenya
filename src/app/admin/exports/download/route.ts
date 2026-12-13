import { getViewer } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";
import { loadSitemapGroups } from "@/lib/sitemap-entries";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Quote every field and neutralise spreadsheet formulas, including leading whitespace.
function cell(value: unknown) {
  let text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/^\s*[=+\-@]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
function csv(headers: string[], rows: unknown[][], filename: string) {
  return new Response("\uFEFF" + [headers, ...rows].map(row => row.map(cell).join(",")).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}.csv"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export async function GET(request: Request) {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "admin" || !viewer.permissions.has("content.manage")) {
    return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const kind = new URL(request.url).searchParams.get("kind");
  const date = new Date().toISOString().slice(0, 10);
  try {
    if (kind === "urls") {
      const groups = await loadSitemapGroups();
      const rows = Object.entries(groups).flatMap(([group, entries]) => entries.map(entry => [
        entry.url, group, entry.lastModified instanceof Date ? entry.lastModified.toISOString() : entry.lastModified, entry.changeFrequency, entry.priority, entry.images?.join(" | "),
      ]));
      return csv(["url", "type", "last_modified", "change_frequency", "priority", "images"], rows, "website-urls-" + date);
    }
    if (kind !== "pages" && kind !== "posts") return new Response("Unknown export", { status: 400 });
    const supabase = await createClient();
    const isBlog = kind === "posts";
    const common = ["id", "slug", "title", "excerpt", "content", "cover_url", "meta_title", "meta_description", "status", "created_at", "updated_at"];
    const extra = isBlog ? ["category", "tags", "featured", "published_at"] : ["show_in_footer", "sort"];
    const headers = ["url", ...common, ...extra];
    const rows: unknown[][] = [];
    // Use stable primary-key ordering and fetch every batch, not the default API limit.
    for (let from = 0; ; from += 100) {
      const { data, error } = await supabase.from(kind).select([...common, ...extra].join(",")).order("id").range(from, from + 99);
      if (error) throw error;
      const batch = (data ?? []) as unknown as Record<string, unknown>[];
      for (const row of batch) {
        const url = siteUrl() + (isBlog ? "/blog/" : "/") + encodeURIComponent(String(row.slug));
        rows.push([url, ...common.map(key => row[key]), ...extra.map(key => row[key])]);
      }
      if (batch.length < 100) break;
    }
    return csv(headers, rows, (isBlog ? "blog-posts-" : "website-pages-") + date);
  } catch (error) {
    console.error("[admin export] failed", error instanceof Error ? error.message : "query failed");
    return new Response("Export failed. Please try again.", { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
