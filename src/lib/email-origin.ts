/** Public branded email origin. Independent of deployment/preview host and build-time site URL. */
export const EMAIL_SITE_URL = "https://www.tourcompaniesinkenya.co.ke";

/** Rebase an internally generated absolute URL or path, keeping its query and fragment. */
export function emailSiteLink(value: string): string {
  const url = new URL(value, EMAIL_SITE_URL);
  return EMAIL_SITE_URL + url.pathname + url.search + url.hash;
}
