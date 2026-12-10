import { redirect } from "next/navigation";
import { getViewer, homeFor } from "@/lib/viewer";

export default async function DashboardHome() {
  const v = await getViewer();
  if (!v) redirect("/login?next=/dashboard");
  redirect(homeFor(v));
}
