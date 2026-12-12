/**
 * Clean addresses for the Top 100 boards.
 *   overall             → /top-100-companies
 *   category:safari-…   → /top-100-safari-operators
 *   county:narok        → /top-100-companies-in-narok
 * Extra query (period, page, claim) stays as ?query on the clean path.
 */
export const BOARD_PREFIX = "/top-100-";
export const OVERALL_BOARD_PATH = "/top-100-companies";

export function boardPath(board?: string | null, query?: Record<string, string | number | undefined | null>, hash?: string) {
  let path = OVERALL_BOARD_PATH;
  if (board?.startsWith("category:")) path = `${BOARD_PREFIX}${board.slice(9)}`;
  else if (board?.startsWith("county:")) path = `${OVERALL_BOARD_PATH}-in-${board.slice(7)}`;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return `${path}${s ? `?${s}` : ""}${hash ? `#${hash}` : ""}`;
}

/** "/top-100-safari-operators" → "category:safari-operators"; overall → ""; not a board path → null. */
export function boardFromPath(pathname: string): string | null {
  if (!pathname.startsWith(BOARD_PREFIX)) return null;
  const rest = pathname.slice(BOARD_PREFIX.length).replace(/\/$/, "");
  if (!/^[a-z0-9-]+$/.test(rest)) return null;
  if (rest === "companies") return "";
  if (rest.startsWith("companies-in-")) return `county:${rest.slice(13)}`;
  return `category:${rest}`;
}
