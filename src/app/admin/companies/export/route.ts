import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { audit, getViewer } from "@/lib/viewer";
import { companyQuery } from "../query";

const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: NextRequest) {
  const v = await getViewer();
  if (!v || !v.permissions.has("companies.view")) return new NextResponse("Not allowed", { status: 403 });
  const supabase = await createClient();
  const f = Object.fromEntries(req.nextUrl.searchParams);
  const { query } = await companyQuery(supabase, f);
  const [{ data, error }, { data: cats, error: catError }] = await Promise.all([query.limit(5000), supabase.from("categories").select("id, name")]);
  if (error || catError) return new NextResponse("Export failed", { status: 500 });
  const head = ["Name", "Status", "Category", "Location", "Email", "Phone", "Website", "Licence", "Licence checked", "Featured", "Packages", "Owner", "Sample", "Joined", "Profile URL"];
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const lines = (data ?? []).map((c) => [
    c.name, c.status, (c.category_ids ?? []).map((id) => cats?.find((cat) => cat.id === id)?.name).filter(Boolean).join("; ") || c.category?.name, (c.location)?.name,
    c.email, c.phone, c.website, c.licence_number, c.licence_verified ? "yes" : "no", c.featured ? "yes" : "no",
    (c.packages)[0]?.count ?? 0, (c.owner)?.email,
    c.is_sample ? "yes" : "no", c.created_at.slice(0, 10), `${site}/companies/${c.slug}`,
  ].map(cell).join(","));
  await audit("company.export", "companies", null, { filters: f, rows: lines.length });
  return new NextResponse("﻿" + [head.join(","), ...lines].join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="companies-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
