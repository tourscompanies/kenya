import { requirePerm } from "@/lib/viewer";
import { FileText, Newspaper, Globe, ArrowRight } from "@/lib/icons";

export const dynamic = "force-dynamic";

const exports = [
  { kind: "urls", title: "All website URLs", description: "Every public, indexable canonical URL from the sitemap inventory, including listings, categories, counties, packages, hotels and blog articles.", icon: Globe },
  { kind: "pages", title: "Website pages", description: "All editable pages, including published and draft content, HTML, excerpts, SEO titles, meta descriptions and featured image URLs.", icon: FileText },
  { kind: "posts", title: "Blog posts", description: "All published and draft articles, including full HTML content, categories, tags, SEO metadata, images and publication dates.", icon: Newspaper },
] as const;

export default async function AdminExportsPage() {
  await requirePerm("content.manage");
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">CSV exports</h1>
        <p className="mt-2 text-sm text-muted">Download your website content and URL inventory for backups, SEO audits and reporting.</p>
      </div>
      <div className="grid min-w-0 gap-4 xl:grid-cols-3">
        {exports.map(({ kind, title, description, icon: Icon }) => (
          <section key={kind} className="flex min-w-0 flex-col rounded-2xl border border-line bg-white p-5 sm:p-6">
            <span className="mb-4 grid size-12 place-items-center rounded-xl bg-brand-mint text-brand"><Icon className="size-6" aria-hidden="true" /></span>
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            <p className="mb-6 mt-2 flex-1 text-sm leading-relaxed text-muted">{description}</p>
            <a href={`/admin/exports/download?kind=${kind}`} download className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-deep focus-visible:outline-offset-4">Export CSV <ArrowRight className="size-4" aria-hidden="true" /></a>
          </section>
        ))}
      </div>
      <p className="rounded-xl border border-line bg-white p-4 text-xs leading-relaxed text-muted">Exports are generated on request using current data. CSV files are UTF-8 encoded for Excel and other spreadsheet applications. Only authorised administrators can download them.</p>
    </div>
  );
}
