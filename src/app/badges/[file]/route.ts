import { BADGE_DESIGNS, BADGE_THEMES, badgeFile, badgeSvg, type BadgeDesign, type BadgeTheme } from "@/lib/badge-svg";

// Every badge is built once at deploy and served as a static, long-cached SVG.
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return BADGE_DESIGNS.flatMap((d) => BADGE_THEMES.map((t) => ({ file: badgeFile(d.id, t.id) })));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = /^([a-z0-9]+)-([a-z]+)\.svg$/.exec((await params).file);
  const d = BADGE_DESIGNS.find((x) => x.id === m?.[1])?.id as BadgeDesign | undefined;
  const t = BADGE_THEMES.find((x) => x.id === m?.[2])?.id as BadgeTheme | undefined;
  if (!d || !t) return new Response("Not found", { status: 404 });
  return new Response(badgeSvg(d, t), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
