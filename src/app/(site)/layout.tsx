import { Suspense } from "react";
import { ListingPrefetch } from "@/components/site/listing-prefetch";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { BottomNav } from "@/components/site/bottom-nav";
import { JsonLd, organizationLd, websiteLd } from "@/lib/schema";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={[organizationLd(), websiteLd()]} />
      <ListingPrefetch />
      <Header />
      <main id="main">{children}</main>
      <Suspense fallback={null}><Footer /></Suspense>
      {/* Room for the phone bottom menu so it never covers the end of the page */}
      <div className="h-[calc(96px+env(safe-area-inset-bottom))] bg-[#06493f] lg:hidden" aria-hidden />
      <BottomNav />
    </>
  );
}
