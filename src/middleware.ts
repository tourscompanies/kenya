import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { COUNTY_SLUGS, LIST_BASES, type ListBase } from "@/lib/county-slugs";
import { boardFromPath, boardPath } from "@/lib/board-url";

/** Listing pages that have a cached copy (see app/(site)/isr-cache). */
const CACHED = new Set(["/companies", "/hotels", "/packages", "/car-hire", "/blog", "/experts"]);

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  // The cached copies are only reachable through the rewrites below
  if (pathname.startsWith("/isr-cache")) {
    const url = request.nextUrl.clone();
    url.pathname = "/not-found";
    url.search = "";
    return NextResponse.rewrite(url, { status: 404 });
  }
  // A plain visit with no filters gets the cached copy
  if (CACHED.has(pathname) && !request.nextUrl.search) {
    const url = request.nextUrl.clone();
    url.pathname = `/isr-cache${pathname}`;
    return NextResponse.rewrite(url);
  }
  // Top 100 boards: /top-100-safari-operators is served by the board page
  const board = boardFromPath(pathname);
  if (board !== null) {
    const url = request.nextUrl.clone();
    // Only anonymous, unfiltered reads can share a rendered ranking.
    const session = request.cookies.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));
    if ((request.method === "GET" || request.method === "HEAD") && !session &&
        !board.startsWith("county:") && [...searchParams.keys()].every((key) => key === "_rsc")) {
      url.pathname = `/isr-cache/boards/${board ? board.slice(9) : "companies"}`;
      return NextResponse.rewrite(url);
    }
    url.pathname = "/top-companies";
    url.searchParams.delete("board");
    if (board) url.searchParams.set("board", board);
    url.searchParams.set("_clean", "1");
    return NextResponse.rewrite(url);
  }
  // The old /top-companies?board=… address moves to the clean one
  if (pathname === "/top-companies" && !searchParams.has("_clean")) {
    const rest = Object.fromEntries([...searchParams].filter(([k]) => k !== "board"));
    const url = new URL(boardPath(searchParams.get("board"), rest), request.url);
    return NextResponse.redirect(url, 308);
  }
  const base = LIST_BASES.find((b) => pathname === b || pathname.startsWith(`${b}/`)) as ListBase | undefined;
  if (base) {
    const rest = pathname.slice(base.length + 1);
    // Old style /hotels?county=… addresses no longer exist: the county lives in the path (/hotels/kisumu)
    if (!rest) {
      if (searchParams.has("county")) {
        const url = request.nextUrl.clone();
        url.pathname = "/not-found";
        url.search = "";
        return NextResponse.rewrite(url, { status: 404 });
      }
      return NextResponse.next();
    }
    // /hotels/kenya → the all-Kenya list; /hotels/kisumu → the county list (served by the listing page)
    if (rest === "kenya" || COUNTY_SLUGS.has(rest)) {
      const url = request.nextUrl.clone();
      if (!request.nextUrl.search) {
        url.pathname = rest === "kenya" ? `/isr-cache${base}` : `/isr-cache${base}/${rest}`;
        return NextResponse.rewrite(url);
      }
      url.pathname = base;
      if (rest !== "kenya") url.searchParams.set("county", rest);
      return NextResponse.rewrite(url);
    }
    return NextResponse.next(); // a hotel, vehicle or package page
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    "/dashboard/:path*", "/admin/:path*", "/login", "/signup", "/auth/:path*",
    "/top-companies", "/:slug(top-100-[a-z0-9-]+)",
    "/hotels", "/hotels/:slug", "/car-hire", "/car-hire/:slug", "/packages", "/packages/:slug",
    "/companies", "/blog", "/experts", "/isr-cache/:path*",
  ],
};
