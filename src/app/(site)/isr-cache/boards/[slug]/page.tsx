import { getCategories } from "@/lib/queries";
import { Board, generateMetadata as boardMetadata } from "../../../top-companies/board";

export const revalidate = 120;

export async function generateStaticParams() {
  const categories = await getCategories();
  return [{ slug: "companies" }, ...categories.map(({ slug }) => ({ slug }))];
}

type Props = { params: Promise<{ slug: string }> };

async function options(params: Props["params"]) {
  const { slug } = await params;
  return { board: slug === "companies" ? "" : `category:${slug}` };
}

export function generateMetadata({ params }: Props) {
  return boardMetadata({ searchParams: options(params) });
}

export default async function PublicBoard({ params }: Props) {
  return <Board publicOnly sp={await options(params)} />;
}
