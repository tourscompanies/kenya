import "server-only";
import { headers } from "next/headers";
import { siteUrl } from "@/lib/utils";

/** Domains this site answers on. Links in emails and redirects only ever use one of these. */
const OWN_HOSTS = new Set(["www.tourcompaniesinkenya.co.ke", "tourcompaniesinkenya.co.ke", "kenya.hcode.site", "localhost", "127.0.0.1"]);

export function isOwnOrigin(origin: string) {
  try {
    return OWN_HOSTS.has(new URL(origin).hostname);
  } catch {
    return false;
  }
}

/**
 * The address the visitor is using right now (e.g. https://www.tourcompaniesinkenya.co.ke), so sign-in and
 * password links bring them back to the same domain their browser is signed in on. Unknown hosts fall back to
 * the configured site address.
 */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  const proto = (h.get("x-forwarded-proto") ?? "https").split(",")[0].trim();
  const origin = host ? `${host.startsWith("localhost") || host.startsWith("127.") ? "http" : proto}://${host}` : "";
  return origin && isOwnOrigin(origin) ? origin : siteUrl();
}
