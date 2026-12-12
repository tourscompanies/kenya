"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { audit } from "@/lib/viewer";
import { cleanRich, toPlain } from "@/lib/rich-text";

export type ContentState = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> } | undefined;

/** Routes that already exist on the site, so a page can't take their address. */
const RESERVED = new Set(["admin", "dashboard", "login", "signup", "logout", "auth", "api", "blog", "companies", "packages", "hotels", "car-hire", "counties", "experts", "partners", "pricing", "top-companies", "get-listed", "for-businesses", "claim", "search", "sitemap.xml", "robots.txt"]);

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const base = {
  title: z.string().trim().min(2, "Add a title.").max(160),
  slug: z.string().trim().max(80).optional(),
  excerpt: opt(300),
  content: z.string().max(200000).optional(),
  coverUrl: z.string().trim().optional().refine((v) => !v || /^https:\/\//.test(v), "Use an https:// image link.").transform((v) => v || null),
  metaTitle: opt(70),
  metaDescription: opt(170),
  status: z.enum(["draft", "published"]),
};
const pageSchema = z.object({ ...base, sort: z.coerce.number().int().min(0).max(9999).default(100) });
const postSchema = z.object({ ...base, category: opt(60), tags: z.string().max(400).optional() });

async function requireContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.rpc("my_permissions");
  if (!((data ?? []) as { permission: string }[]).some((r) => r.permission === "content.manage")) throw new Error("You don’t have permission to do that.");
  return supabase;
}

function common(d: z.infer<typeof pageSchema> | z.infer<typeof postSchema>) {
  const content = cleanRich(d.content) ?? "";
  return {
    title: d.title,
    excerpt: d.excerpt ?? (content ? toPlain(content, 220) : null),
    content,
    cover_url: d.coverUrl,
    meta_title: d.metaTitle,
    meta_description: d.metaDescription,
    status: d.status,
  };
}

export async function savePage(_: ContentState, fd: FormData): Promise<ContentState> {
  const supabase = await requireContent();
  const parsed = pageSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!slug) return { errors: { slug: ["Add a web address."] } };
  if (RESERVED.has(slug) || slug.startsWith("top-100-")) return { errors: { slug: ["That address is already used by the site. Choose another."] } };
  const id = String(fd.get("id") || "");
  const row = { ...common(d), slug, sort: d.sort, show_in_footer: fd.get("showInFooter") === "on" };
  const { data, error } = id ? await supabase.from("pages").update(row).eq("id", id).select("id").single() : await supabase.from("pages").insert(row).select("id").single();
  if (error) return error.code === "23505" ? { errors: { slug: ["Another page already uses this address."] } } : { message: "We couldn’t save this page." };
  await audit("page.save", "pages", data.id, { slug, status: d.status });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin/pages");
  revalidatePath(`/${slug}`);
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/pages/${data.id}?saved=1`);
  return { ok: true, message: d.status === "published" ? "Saved and published." : "Draft saved." };
}

export async function savePost(_: ContentState, fd: FormData): Promise<ContentState> {
  const supabase = await requireContent();
  const parsed = postSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!slug) return { errors: { slug: ["Add a web address."] } };
  const id = String(fd.get("id") || "");
  const tags = [...new Set((d.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 12);
  const row = { ...common(d), slug, category: d.category, tags, featured: fd.get("featured") === "on" };
  const { data, error } = id ? await supabase.from("posts").update(row).eq("id", id).select("id").single() : await supabase.from("posts").insert(row).select("id").single();
  if (error) return error.code === "23505" ? { errors: { slug: ["Another post already uses this address."] } } : { message: "We couldn’t save this post." };
  await audit("post.save", "posts", data.id, { slug, status: d.status });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/admin/posts");
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  if (!id) redirect(`/admin/posts/${data.id}?saved=1`);
  return { ok: true, message: d.status === "published" ? "Saved and published." : "Draft saved." };
}

export async function deleteContent(fd: FormData) {
  const supabase = await requireContent();
  const table = String(fd.get("table"));
  if (table !== "pages" && table !== "posts") return;
  const id = String(fd.get("id"));
  await audit(`${table === "pages" ? "page" : "post"}.delete`, table, id);
  await supabase.from(table).delete().eq("id", id);
  revalidateTag(PUBLIC_DATA);
  revalidatePath(`/admin/${table}`);
  revalidatePath(table === "posts" ? "/blog" : "/", "layout");
  redirect(`/admin/${table}`);
}
