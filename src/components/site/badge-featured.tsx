import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";

type Partner = { id: string; slug: string; name: string; tagline: string | null; expires_at: string };

export async function BadgeFeatured({ page = 1, directory = false }: { page?: number; directory?: boolean }) {
  const size = directory ? 24 : 4;
  const { data, error } = await createPublicClient().rpc("badge_featured_companies", { lim: size + 1, off: (page - 1) * size });
  const partners = (data ?? []) as Partner[];
  if (error) {
    if (directory) return <p role="alert">Featured partners could not be loaded. Please try again.</p>;
    return null;
  }
  if (!directory && !partners.length) return null;
  return <section aria-label="Featured partners" className="space-y-4">
    {!directory && <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-extrabold">Featured partners</h2>
      <Link href="/featured-partners" className="font-bold text-brand hover:underline">View all partners</Link>
    </div>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {partners.slice(0, size).map(p => <Link key={p.id} href={`/companies/${p.slug}`} className="rounded-2xl bg-white p-5 ring-1 ring-line transition hover:ring-brand">
        <span className="text-xs font-bold uppercase tracking-wide text-brand">Featured partner · Sponsored</span>
        <strong className="mt-2 block text-lg">{p.name}</strong>
        {p.tagline && <span className="mt-1 block text-sm text-muted">{p.tagline}</span>}
      </Link>)}
    </div>
    {directory && <nav aria-label="Partner pages" className="flex gap-4">
      {page > 1 && <Link href={`/featured-partners?page=${page - 1}`} className="font-bold text-brand">Previous</Link>}
      {partners.length > size && <Link href={`/featured-partners?page=${page + 1}`} className="font-bold text-brand">Next</Link>}
    </nav>}
  </section>;
}
