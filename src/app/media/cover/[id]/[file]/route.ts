import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

/** Serves a package cover that is stored in the database as a data: URL, as a cacheable image. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  let { data } = await createPublicClient().from("packages").select("cover_url").eq("id", id).maybeSingle();
  // Drafts are only visible to their owner and staff.
  if (!data) ({ data } = await (await createClient()).from("packages").select("cover_url").eq("id", id).maybeSingle());
  const url = data?.cover_url as string | null | undefined;
  if (!url) return new Response("Not found", { status: 404 });
  if (!url.startsWith("data:image/")) return Response.redirect(new URL(url, _req.url), 302);

  const comma = url.indexOf(",");
  const meta = url.slice(5, comma);
  const type = meta.split(";")[0] || "image/jpeg";
  const body = meta.includes(";base64") ? Buffer.from(url.slice(comma + 1), "base64") : Buffer.from(decodeURIComponent(url.slice(comma + 1)));
  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Content-Length": String(body.length),
      // The address includes a fingerprint of the photo, so it can be cached for a year.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(type === "image/svg+xml" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } : {}),
    },
  });
}
