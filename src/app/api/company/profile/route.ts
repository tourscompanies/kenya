import { NextRequest, NextResponse } from "next/server";
import { saveCompany } from "@/app/actions/dashboard";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  // Same-origin JSON requests only; the existing save action checks session and permissions.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host || !request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ message: "Invalid request. Reload the page and try again." }, { status: 403 });
  }
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ message: "Invalid profile data." }, { status: 400 });
    const fd = new FormData();
    for (const [key, value] of Object.entries(body)) {
      if (typeof value !== "string") return NextResponse.json({ message: "Invalid profile field." }, { status: 400 });
      fd.set(key, value);
    }
    const result = await saveCompany(undefined, fd);
    return NextResponse.json(result ?? { message: "No save result received." });
  } catch (error) {
    console.error("Company profile request failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ message: "Unable to save right now. Check that you are signed in and try again. Your edits remain in the form." }, { status: 500 });
  }
}
