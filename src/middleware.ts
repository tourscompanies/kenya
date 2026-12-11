import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { COUNTY_SLUGS, LIST_BASES, type ListBase } from "@/lib/county-slugs";

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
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
    "/hotels", "/hotels/:slug", "/car-hire", "/car-hire/:slug", "/packages", "/packages/:slug",
  ],
};
