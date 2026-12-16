import type { Metadata } from "next";
import { DeparturesBoard, boardCopy, type BoardFilters } from "@/components/site/departures-board";
import { canonicalAlt } from "@/lib/utils";

export const revalidate = 120;

const c = boardCopy("group_joining");

export async function generateMetadata({ searchParams }: { searchParams: Promise<BoardFilters> }): Promise<Metadata> {
  const sp = await searchParams;
  return {
    title: { absolute: `${c.title}: Upcoming Dates & Seats Left | Tour Companies in Kenya` },
    description: c.text,
    alternates: canonicalAlt(c.path),
    robots: Object.values(sp).some(Boolean) ? { index: false, follow: true } : undefined,
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<BoardFilters> }) {
  const sp = await searchParams;
  return <DeparturesBoard type="group_joining" filters={{ month: sp.month, loc: sp.loc, max_price: sp.max_price, seats: sp.seats }} />;
}
