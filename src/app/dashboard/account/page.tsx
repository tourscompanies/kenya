import { redirect } from "next/navigation";
import { getViewer, homeFor } from "@/lib/viewer";

/** Password-reset links land here and go on to the right account page. */
export default async function AccountRedirect() {
  const v = await getViewer();
  if (!v) redirect("/login");
  const home = homeFor(v);
  redirect(home === "/admin" ? "/dashboard/customer/account" : `${home}/account`);
}
