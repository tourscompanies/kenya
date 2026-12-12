import { Board, type SP } from "./board";
export { generateMetadata } from "./board";

export default async function TopCompaniesPage({ searchParams }: { searchParams: SP }) {
  return <Board sp={await searchParams} />;
}
