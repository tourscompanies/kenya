import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { COUNTY_SLUGS, LIST_BASES, listHref, type ListBase } from "@/lib/county-slugs";

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const base = LIST_BASES.find((b) => pathname === b || pathname.startsWith(`${b}/`)) as ListBase | undefined;
  if (base) {
    const rest = pathname.slice(base.length + 1);
    // Old style /hotels?county=kisumu → permanent redirect to /hotels/kisumu
    if (!rest) {
      const county = searchParams.get("county");
      if (county && COUNTY_SLUGS.has(county)) {
        const url = request.nextUrl.clone();
        const target = listHref(base, Object.fromEntries(searchParams));
        url.pathname = target.split("?")[0];
        url.search = target.includes("?") ? `?${target.split("?")[1]}` : "";
        return NextResponse.redirect(url, 308);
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
