import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { createClient } from "@/lib/supabase/server";

/**
 * Image uploads from dashboards and the editor. Every photo is shrunk before it is stored:
 * rotated upright, at most 2000 px on its longest side, then saved as a high-quality progressive JPEG
 * (or WebP when it has transparency, e.g. logos). Visitors then receive small AVIF/WebP copies through
 * the image optimizer, while the stored file stays a format every app understands (WhatsApp and
 * Facebook link previews use it directly).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 15 * 1024 * 1024;
const OK_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const prefix = String(form?.get("prefix") ?? "").replace(/[^a-z-]/g, "").slice(0, 20);
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That image is over 15 MB." }, { status: 413 });
  if (!OK_TYPES.has(file.type)) return NextResponse.json({ error: "Use a JPG, PNG, WebP or AVIF image." }, { status: 415 });

  let out: Buffer;
  let type: "image/jpeg" | "image/webp";
  try {
    sharp.concurrency(1);
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000, animated: false })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true });
    const meta = await img.metadata();
    if (meta.hasAlpha) {
      out = await img.webp({ quality: 90, alphaQuality: 100, effort: 5 }).toBuffer();
      type = "image/webp";
    } else {
      out = await img.flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true, progressive: true, chromaSubsampling: "4:2:0" }).toBuffer();
      type = "image/jpeg";
    }
  } catch {
    return NextResponse.json({ error: "We couldn’t read that image. Try a different file." }, { status: 422 });
  }

  const ext = type === "image/webp" ? "webp" : "jpg";
  const path = `${user.id}/${prefix ? `${prefix}-` : ""}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, out, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (error) return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
  return NextResponse.json({ url, bytes: out.length, original: file.size });
}
