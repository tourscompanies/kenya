import Link from "next/link";
import { BadgeFeatured } from "@/components/site/badge-featured";



export default async function FeaturedPartnersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const raw = Number((await searchParams).page ?? 1);
  const page = Number.isSafeInteger(raw) && raw > 0 ? Math.min(raw, 10000) : 1;
  return <main className="wrap space-y-6 py-12">
    <h1 className="text-4xl font-extrabold">Featured partners</h1>
    <p className="text-muted">Businesses participating in our reviewed badge partnership programme.</p>
    <BadgeFeatured page={page} directory />
    <Link href="/badge" className="inline-block font-bold text-brand hover:underline">Join the partner programme</Link>
  </main>;
}
