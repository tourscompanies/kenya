import "server-only";
import { cookies } from "next/headers";
import { getViewer } from "@/lib/viewer";

/**
 * Admin "preview as company": staff with companies.view can open any company's dashboard exactly as the owner
 * sees it. The cookie is scoped to /dashboard/company, so it is only ever sent to those pages, and while it is
 * set every save from those pages is refused (preview is strictly read-only).
 */
export const PREVIEW_COOKIE = "tck_preview_company";
export const PREVIEW_PATH = "/dashboard/company";

export async function previewCookie(): Promise<string | null> {
  const v = (await cookies()).get(PREVIEW_COOKIE)?.value;
  return v && /^[0-9a-f-]{36}$/i.test(v) ? v : null;
}

/** True when this request comes from an admin preview, so writes must be refused. */
export async function inPreview(): Promise<boolean> {
  return (await previewCookie()) !== null;
}

/** Column filter for "the company this dashboard shows": the previewed company for staff, else the user's own. */
export async function companyKey(userId: string): Promise<[string, string]> {
  const v = await getViewer();
  if (v?.previewCompany) return ["id", v.previewCompany.id];
  return ["owner_id", userId];
}

/**
 * The company this dashboard shows (the previewed one for staff, else the user's own), with id, name, slug and
 * status. Comes from the signed-in viewer, which is already loaded, so pages can start their own queries at once
 * instead of looking the company up first.
 */
export async function myCompany() {
  const v = await getViewer();
  return v?.previewCompany ?? v?.company ?? null;
}
