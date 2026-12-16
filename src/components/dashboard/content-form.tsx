"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { ExternalLink, Globe, Search } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { RichEditor } from "@/components/editor/rich-editor";
import { savePage, savePost, type ContentState } from "@/app/actions/content";
import { CheckField, FormNotice, ImageUpload, TextField, AreaField } from "./fields";
import type { FormState } from "@/app/actions/dashboard";

export type ContentRow = {
  id: string; slug: string; title: string; excerpt: string | null; content: string; cover_url: string | null;
  meta_title: string | null; meta_description: string | null; status: "draft" | "published";
  show_in_footer?: boolean; sort?: number; category?: string | null; tags?: string[]; featured?: boolean;
};

/** One editor screen for website pages and blog posts. */
export function ContentForm({ kind, row, userId, categories = [] }: { kind: "page" | "post"; row: ContentRow | null; userId: string; categories?: string[] }) {
  const [state, action, pending] = useActionState<ContentState, FormData>(kind === "page" ? savePage : savePost, undefined);
  const [title, setTitle] = useState(row?.title ?? "");
  const [slug, setSlug] = useState(row?.slug ?? "");
  const [metaTitle, setMetaTitle] = useState(row?.meta_title ?? "");
  const [metaDesc, setMetaDesc] = useState(row?.meta_description ?? "");
  const [status, setStatus] = useState(row?.status ?? "draft");
  const auto = title.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  const path = kind === "page" ? `/${slug || auto}` : `/blog/${slug || auto}`;
  const fs = state as FormState;
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      {row && <input type="hidden" name="id" value={row.id} />}
      <input type="hidden" name="status" value={status} />
      <div className="min-w-0 space-y-5">
        <div className="space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <FormNotice state={fs} />
          <TextField name="title" label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "page" ? "About us" : "Best time to visit the Maasai Mara"} state={fs} className="[&_input]:h-12 [&_input]:text-lg [&_input]:font-semibold" />
          <div>
            <TextField name="slug" label="Web address" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder={auto || "leave blank to use the title"} state={fs} />
            <p className="mt-1 flex items-center gap-1 text-xs text-muted"><Globe className="size-3.5" /> {path}</p>
          </div>
          <RichEditor name="content" label="Content" defaultValue={row?.content} userId={userId} minHeight={380} placeholder={kind === "page" ? "Write the page…" : "Write your post… Use Heading for sections, and add photos with the image button."} error={fs?.errors?.content?.[0]} />
          <AreaField name="excerpt" label="Summary" rows={2} defaultValue={row?.excerpt ?? ""} hint="Shown on cards and the blog list. Leave blank to use the first lines of the content." state={fs} />
        </div>

        <div className="space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <h2 className="flex items-center gap-2 font-bold"><Search className="size-4 text-brand" /> Search engine listing</h2>
          <TextField name="metaTitle" label={`SEO title (${metaTitle.length}/60)`} value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} maxLength={70} placeholder={title} state={fs} />
          <AreaField name="metaDescription" label={`Meta description (${metaDesc.length}/160)`} rows={2} value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} maxLength={170} state={fs} />
          <div className="rounded-xl border border-line bg-[#fafbf9] p-4">
            <p className="truncate text-xs text-[#3c6e4e]">tourcompaniesinkenya.co.ke{path}</p>
            <p className="truncate text-[17px] text-[#1a0dab]">{metaTitle || title || "Page title"} | Tour Companies Kenya</p>
            <p className="line-clamp-2 text-[14px] text-[#4d5156]">{metaDesc || row?.excerpt || "Add a meta description so Google shows a helpful summary."}</p>
          </div>
        </div>
      </div>

      <div className="space-y-5 xl:sticky xl:top-20 xl:self-start">
        <div className="space-y-3 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <p className="text-sm font-bold">Status</p>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#f2f5f0] p-1 text-sm font-semibold">
            {(["draft", "published"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setStatus(s)} className={status === s ? "rounded-md bg-white py-1.5 text-brand shadow-sm" : "py-1.5 text-muted"}>{s === "draft" ? "Draft" : "Published"}</button>
            ))}
          </div>
          <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : status === "published" ? (row?.status === "published" ? "Update" : "Publish") : "Save draft"}</Button>
          {row?.status === "published" && (
            <Link prefetch={false} href={kind === "page" ? `/${row.slug}` : `/blog/${row.slug}`} target="_blank" className="flex items-center justify-center gap-1.5 text-sm font-bold text-brand hover:underline">View on site <ExternalLink className="size-3.5" /></Link>
          )}
        </div>
        <div className="space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <ImageUpload name="coverUrl" label="Cover image" userId={userId} defaultValue={row?.cover_url} />
          {kind === "post" ? (
            <>
              <TextField name="category" label="Category" defaultValue={row?.category ?? ""} list="post-categories" placeholder="Safari tips" state={fs} />
              <datalist id="post-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              <TextField name="tags" label="Tags" defaultValue={(row?.tags ?? []).join(", ")} placeholder="Maasai Mara, migration" hint="Separate with commas." state={fs} />
              <CheckField name="featured" label="Feature at the top of the blog" defaultChecked={row?.featured ?? false} />
            </>
          ) : (
            <>
              <CheckField name="showInFooter" label="Show a link in the footer" defaultChecked={row?.show_in_footer ?? false} />
              <TextField name="sort" type="number" label="Order in footer" defaultValue={row?.sort ?? 100} className="w-32" />
            </>
          )}
        </div>
      </div>
    </form>
  );
}
