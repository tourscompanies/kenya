import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="wrap py-24 text-center">
      <p className="eyebrow">Page not found</p>
      <h1 className="mt-3 text-4xl font-extrabold">We couldn’t find that page</h1>
      <p className="mt-2 text-muted">It may have been moved, or the listing is no longer published.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button asChild><Link href="/companies">Browse companies</Link></Button>
        <Button asChild variant="outline"><Link href="/packages">Browse packages</Link></Button>
      </div>
    </div>
  );
}
