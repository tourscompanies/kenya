"use client";
import { useActionState, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Plus, Trash2 } from "@/lib/icons";
import { saveShopProduct } from "@/app/actions/shop";
import { FormNotice, ImageUpload, MultiImageUpload } from "./fields";
import { ShopRichEditor } from "./shop-rich-editor";
import type { AdminShopProduct } from "./shop-forms";
import { cn, slugify } from "@/lib/utils";

/*
 * Two-column product editor copied from the Magies admin (ProductEditorLayout + PricingFields + StatusFields +
 * SpecificationsEditor + SEO fields + ProductSummary), in Tour Companies in Kenya colours:
 * General, Media, Variation, Pricing, Inventory, Additional information and SEO on the left;
 * Thumbnail, Status, Product details and Summary on the right; a save bar that stays on screen.
 */
const SITE = "www.tourcompaniesinkenya.co.ke";
const input = "h-11 w-full rounded-lg border border-[#dfe5df] bg-white px-3 text-[15px] outline-none transition focus:border-[#0d9482] focus:ring-4 focus:ring-[#0d9482]/10";
const help = "text-xs font-normal text-[#6b7a74]";
const ksh = (n: number) => `KSh ${Math.round(n).toLocaleString("en-KE")}`;

function Panel({ title, children, extra, hint }: { title: string; children: ReactNode; extra?: ReactNode; hint?: string }) {
  return (
    <section className="rounded-2xl bg-white ring-1 ring-[#e7ece5] shadow-[0_1px_2px_#0b2a1c0a,0_8px_24px_-18px_#0b2a1c40]">
      <div className="flex items-center justify-between gap-3 border-b border-[#eef1ee] px-5 py-3.5"><h2 className="text-base font-extrabold text-[#10231d]">{title}</h2>{extra}</div>
      <div className="grid gap-4 p-5">{children}</div>
      {hint && <p className="-mt-2 px-5 pb-4 text-xs text-[#6b7a74]">{hint}</p>}
    </section>
  );
}
function Field({ label, req, children, hint }: { label: string; req?: boolean; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-bold text-[#10231d]">
      <span>{label} {req && <span className="text-[#ef4300]">*</span>}</span>
      {children}
      {hint && <small className={help}>{hint}</small>}
    </label>
  );
}
function Counter({ n, min, max }: { n: number; min: number; max: number }) {
  const tone = n === 0 ? "text-[#6b7a74]" : n < min ? "text-[#b7791f]" : n > max ? "text-[#c2410c]" : "text-[#0b7f70]";
  return <span className={cn("text-xs font-bold tabular-nums", tone)}>{n} / {max}</span>;
}

/** Base price + discount type (none, percentage, fixed sale price) → sale price, as in Magies. */
function PricingFields({ price, sale, errors }: { price?: number; sale?: number | null; errors?: Record<string, string[] | undefined> }) {
  const base0 = price ?? 0, sale0 = sale ?? 0;
  const [base, setBase] = useState(base0 ? String(base0) : "");
  const [mode, setMode] = useState<"none" | "percent" | "fixed">(sale0 > 0 && sale0 < base0 ? "fixed" : "none");
  const [pct, setPct] = useState(sale0 > 0 && base0 ? String(Math.round((1 - sale0 / base0) * 100)) : "");
  const [fixed, setFixed] = useState(sale0 ? String(sale0) : "");
  const b = Number(base) || 0;
  const salePrice = mode === "percent" ? (b && Number(pct) > 0 && Number(pct) < 100 ? Math.round(b * (1 - Number(pct) / 100)) : 0) : mode === "fixed" ? (Number(fixed) > 0 ? Math.round(Number(fixed)) : 0) : 0;
  const bad = mode !== "none" && salePrice > 0 && b > 0 && salePrice >= b;
  const opt = (id: typeof mode, label: string) => (
    <label className={cn("flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold transition", mode === id ? "border-[#0d9482] bg-[#e8f6f2] text-[#066659]" : "border-[#dfe5df] text-[#3d4d47] hover:border-[#9fd0c4]")}>
      <input type="radio" name="discount_type_ui" checked={mode === id} onChange={() => setMode(id)} className="size-4 accent-[#0d9482]" />{label}
    </label>
  );
  return (
    <>
      <input type="hidden" name="salePrice" value={salePrice ? String(salePrice) : ""} />
      <Field label="Base price (KSh)" req hint={errors?.price?.[0] ?? "Set the product price in whole shillings."}>
        <input name="price" type="number" min={1} step={1} required value={base} onChange={(e) => setBase(e.target.value)} placeholder="Product price" className={input} />
      </Field>
      <div className="grid gap-2">
        <span className="text-sm font-bold text-[#10231d]">Discount type</span>
        <div className="flex flex-wrap gap-2">{opt("none", "No discount")}{opt("percent", "Percentage %")}{opt("fixed", "Fixed price")}</div>
      </div>
      {mode === "percent" && <Field label="Discount percentage"><input type="number" min={1} max={95} value={pct} onChange={(e) => setPct(e.target.value)} placeholder="e.g. 15" className={input} /></Field>}
      {mode === "fixed" && <Field label="Sale price (KSh)"><input type="number" min={1} value={fixed} onChange={(e) => setFixed(e.target.value)} placeholder="Discounted price" className={input} /></Field>}
      {mode !== "none" && salePrice > 0 && !bad && (
        <p className="rounded-xl bg-[#e8f6f2] px-3.5 py-2.5 text-sm text-[#066659]">Customers pay <strong>{ksh(salePrice)}</strong>, saving {ksh(b - salePrice)} ({Math.round((1 - salePrice / b) * 100)}% off). Only use a real discount.</p>
      )}
      {(bad || errors?.salePrice) && <p role="alert" className="rounded-xl bg-[#fff1e8] px-3.5 py-2.5 text-sm font-semibold text-[#b83300]">The sale price must be lower than the base price.</p>}
    </>
  );
}

/** Name / value rows (Magies SpecificationsEditor), saved as "Name: value" lines. */
function SpecsEditor({ value }: { value: Record<string, string> | null }) {
  const [rows, setRows] = useState<[string, string][]>(() => { const r = Object.entries(value ?? {}); return r.length ? r : [["", ""]]; });
  const common = ["Weight", "Size", "Capacity", "Material", "Colours", "Fit", "Battery", "Charging", "Water protection", "Included", "Use"];
  const set = (i: number, k: 0 | 1, v: string) => setRows(rows.map((r, j) => (j === i ? (k === 0 ? [v, r[1]] : [r[0], v]) : r)));
  return (
    <div className="grid gap-2">
      <input type="hidden" name="specs" value={rows.filter(([k, v]) => k.trim() && v.trim()).map(([k, v]) => `${k.trim().replace(/:/g, "")}: ${v.trim()}`).join("\n")} />
      <datalist id="shop-spec-names">{common.map((c) => <option key={c} value={c} />)}</datalist>
      {rows.map(([k, v], i) => (
        <div key={i} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_40px] gap-2">
          <input list="shop-spec-names" value={k} onChange={(e) => set(i, 0, e.target.value)} placeholder="e.g. Weight" aria-label={`Specification ${i + 1} name`} className={input} />
          <input value={v} onChange={(e) => set(i, 1, e.target.value)} placeholder="e.g. 650 g" aria-label={`Specification ${i + 1} value`} className={input} />
          <button type="button" onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : [["", ""]])} aria-label={`Remove specification ${i + 1}`} className="grid size-11 place-items-center rounded-lg text-[#b83300] hover:bg-[#fff1e8]"><Trash2 className="size-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setRows([...rows, ["", ""]])} className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg border border-dashed border-[#9fd0c4] px-3.5 text-sm font-bold text-[#0d9482] hover:bg-[#e8f6f2]"><Plus className="size-4" />Add specification</button>
    </div>
  );
}

/** One feature per row, saved one per line. */
function FeaturesEditor({ value }: { value: string[] | null }) {
  const [rows, setRows] = useState<string[]>(() => (value?.length ? value : [""]));
  return (
    <div className="grid gap-2">
      <input type="hidden" name="features" value={rows.map((r) => r.trim()).filter(Boolean).join("\n")} />
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_40px] gap-2">
          <input value={r} onChange={(e) => setRows(rows.map((x, j) => (j === i ? e.target.value : x)))} maxLength={200} placeholder="e.g. Folds small for a day pack" aria-label={`Feature ${i + 1}`} className={input} />
          <button type="button" onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : [""])} aria-label={`Remove feature ${i + 1}`} className="grid size-11 place-items-center rounded-lg text-[#b83300] hover:bg-[#fff1e8]"><Trash2 className="size-4" /></button>
        </div>
      ))}
      {rows.length < 20 && <button type="button" onClick={() => setRows([...rows, ""])} className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg border border-dashed border-[#9fd0c4] px-3.5 text-sm font-bold text-[#0d9482] hover:bg-[#e8f6f2]"><Plus className="size-4" />Add feature</button>}
    </div>
  );
}

/** Slug, short summary, SEO title and description with counters and a Google result preview (Magies SeoField/SlugField). */
function SeoFields({ p, name, errors }: { p: AdminShopProduct | null; name: string; errors?: Record<string, string[] | undefined> }) {
  const [slug, setSlug] = useState(p?.slug ?? "");
  const [title, setTitle] = useState(p?.meta_title ?? "");
  const [desc, setDesc] = useState(p?.meta_description ?? "");
  const [short, setShort] = useState(p?.short_description ?? "");
  const shownSlug = slug || slugify(name) || "product-name";
  const shownTitle = (title || `${name || "Product name"} Price in Kenya`) + " | Tour Companies in Kenya";
  const shownDesc = desc || short || "Add a short summary or SEO description so this result has a clear snippet.";
  return (
    <>
      <Field label="Web address (slug)" hint={errors?.slug?.[0] ?? (p ? "Changing a live product's address breaks old links. Only change it if you must." : "Leave empty to make one from the product name.")}>
        <div className="flex items-center overflow-hidden rounded-lg border border-[#dfe5df] focus-within:border-[#0d9482]">
          <span className="hidden shrink-0 bg-[#f4f6f4] px-3 py-2.5 text-sm font-medium text-[#6b7a74] sm:block">/shop/</span>
          <input name="slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-"))} placeholder={slugify(name) || "product-name"} className="h-11 min-w-0 flex-1 px-3 text-[15px] outline-none" />
        </div>
      </Field>
      <Field label="Short summary" hint={<span className="flex justify-between gap-3"><span>One or two sentences under the product name and in search results.</span><Counter n={short.length} min={60} max={300} /></span>}>
        <textarea name="shortDescription" rows={2} maxLength={300} value={short} onChange={(e) => setShort(e.target.value)} className={cn(input, "h-auto py-2.5")} />
      </Field>
      <Field label="SEO title" hint={<span className="flex justify-between gap-3"><span>Best under 60 characters. Default: “Name Price in Kenya”.</span><Counter n={title.length} min={30} max={60} /></span>}>
        <input name="metaTitle" maxLength={70} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`${name || "Product name"} Price in Kenya`} className={input} />
      </Field>
      <Field label="Meta description" hint={<span className="flex justify-between gap-3"><span>120 to 165 characters, with the price in KSh.</span><Counter n={desc.length} min={120} max={165} /></span>}>
        <textarea name="metaDescription" rows={3} maxLength={170} value={desc} onChange={(e) => setDesc(e.target.value)} className={cn(input, "h-auto py-2.5")} />
      </Field>
      <div className="rounded-xl border border-[#e7ece5] bg-[#fafbf9] p-4" aria-label="Google result preview">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6b7a74]">Google preview</p>
        <p className="mt-2 truncate text-xs text-[#4d5156]">{SITE} › shop › {shownSlug}</p>
        <p className="mt-0.5 line-clamp-1 text-lg leading-snug text-[#1a0dab]">{shownTitle}</p>
        <p className="mt-0.5 line-clamp-2 text-sm text-[#4d5156]">{shownDesc}</p>
      </div>
    </>
  );
}

function Switch({ name, label, help: h, defaultChecked }: { name: string; label: string; help: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span aria-hidden="true" className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-[#d5ddd8] transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-[#0d9482] peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-[#0d9482]/20" />
      <span className="grid"><strong className="text-sm text-[#10231d]">{label}</strong><small className={help}>{h}</small></span>
    </label>
  );
}

export function ShopProductEditor({ p, categories, deleteFormId }: { p: AdminShopProduct | null; categories: { id: string; name: string }[]; /** id of a separate delete form (forms cannot nest) */ deleteFormId?: string }) {
  const [state, action, pending] = useActionState(saveShopProduct, undefined);
  const [name, setName] = useState(p?.name ?? "");
  const [published, setPublished] = useState(p?.published ?? false);
  const title = p ? "Edit product" : "Add product";
  const price = p ? (p.sale_price ?? p.price) : 0;
  return (
    <div className="pb-28">
      <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl bg-[linear-gradient(120deg,#e6f6f1,#fff4ec)] px-5 py-5 ring-1 ring-[#e7ece5] sm:px-7">
        <div>
          <h1 className="text-2xl font-extrabold text-[#10231d]">{title}</h1>
          <nav aria-label="Breadcrumb" className="mt-1 flex items-center gap-2 text-sm text-[#6b7a74]">
            <Link prefetch={false} href="/admin/shop" className="font-semibold hover:text-[#0d9482]">Products</Link><span aria-hidden="true">•</span><span>{p ? p.name : title}</span>
          </nav>
        </div>
        <Link prefetch={false} href="/admin/shop" aria-label="Back to product list" className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#10231d] shadow-sm hover:text-[#0d9482]"><ArrowLeft className="size-5" /></Link>
      </div>

      <form action={action} aria-label={title}>
        {p && <input type="hidden" name="id" value={p.id} />}
        <fieldset disabled={pending} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
          <div className="grid min-w-0 gap-5">
            <FormNotice state={state} />
            <Panel title="General">
              <Field label="Product name" req hint={state?.errors?.name?.[0] ?? "A product name is required and recommended to be unique."}>
                <input name="name" required maxLength={140} value={name} onChange={(e) => setName(e.target.value)} placeholder="Product name" className={input} />
              </Field>
              <div className="grid gap-1.5">
                <span className="text-sm font-bold text-[#10231d]">Description</span>
                <ShopRichEditor name="description" value={p?.description} label="Product description" />
                <small className={help}>Facts only: what it is, key features, what is in the box and anything to confirm before buying.</small>
              </div>
            </Panel>
            <Panel title="Media" hint="Extra photos shown under the main photo on the product page. Drag order is the upload order.">
              <MultiImageUpload name="gallery" label="Product photos" defaultValue={p?.gallery ?? []} max={10} />
            </Panel>
            <Panel title="Variation" hint="Add size, weight, capacity, colours and other specifications shown on the product page.">
              <SpecsEditor value={p?.specs ?? null} />
            </Panel>
            <Panel title="Pricing">
              <PricingFields price={p?.price} sale={p?.sale_price} errors={state?.errors} />
            </Panel>
            <Panel title="Inventory" hint="Leave stock empty if you do not track it. At 0 the product shows “Out of stock” and cannot be ordered.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Stock quantity" hint={state?.errors?.stock?.[0]}><input name="stock" type="number" min={0} defaultValue={p?.stock ?? ""} placeholder="Not tracked" className={input} /></Field>
                <Field label="Display order" hint="Lower numbers show first."><input name="sort" type="number" min={0} defaultValue={p?.sort ?? 100} className={input} /></Field>
              </div>
            </Panel>
            <Panel title="Additional information" hint="Short points shown as “Key features” beside the price.">
              <FeaturesEditor value={p?.features ?? null} />
            </Panel>
            <Panel title="SEO" hint="The web address, short description and search result text for this product.">
              <SeoFields p={p} name={name} errors={state?.errors} />
            </Panel>
          </div>

          <aside className="grid gap-5">
            <Panel title="Thumbnail" hint="Main photo on product cards, the product page and Google. JPG, PNG or WebP.">
              <ImageUpload name="imageUrl" label="Main photo" defaultValue={p?.image_url} aspect="aspect-square" />
            </Panel>
            <Panel title="Status" extra={<span className={cn("size-3 rounded-full", published ? "bg-[#12b76a]" : "bg-[#f79009]")} title={published ? "Published" : "Draft"} />} hint="Set the product status.">
              <Field label="Product status" req>
                <select name="published" value={published ? "on" : ""} onChange={(e) => setPublished(e.target.value === "on")} className={input}>
                  <option value="on">Published</option>
                  <option value="">Draft (hidden from shop)</option>
                </select>
              </Field>
              <Switch name="featured" label="Top pick" help="Shown first in the shop with a “Top pick” tag." defaultChecked={p?.featured} />
            </Panel>
            <Panel title="Product details">
              <Field label="Category" hint={<Link prefetch={false} href="/admin/shop/categories" className="font-bold text-[#0d9482] hover:underline">Manage categories</Link>}>
                <select name="categoryId" defaultValue={p?.category_id ?? ""} className={input}>
                  <option value="">No category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Brand" hint="Only the real maker's name. Leave empty if unknown."><input name="brand" maxLength={60} defaultValue={p?.brand ?? ""} className={input} /></Field>
            </Panel>
            {p && (
              <section className="rounded-2xl bg-[#06463f] p-5 text-white">
                <div className="flex items-end gap-2"><strong className="text-2xl font-extrabold">{ksh(price)}</strong>{p.sale_price && <span className="mb-1 rounded-md bg-[#ef4300] px-1.5 py-0.5 text-xs font-extrabold">-{Math.round((1 - p.sale_price / p.price) * 100)}%</span>}</div>
                <p className="text-sm text-white/70">Current selling price</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-white/10 p-2.5"><dt className="text-white/70">In stock</dt><dd className="font-bold">{p.stock === null ? "Not tracked" : p.stock}</dd></div>
                  <div className="rounded-xl bg-white/10 p-2.5"><dt className="text-white/70">Status</dt><dd className="font-bold">{p.published ? "Live" : "Draft"}</dd></div>
                </dl>
                {p.published && <a href={`/shop/${p.slug}`} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#9fe3d2] hover:underline">View on website <ExternalLink className="size-3.5" /></a>}
              </section>
            )}
            {deleteFormId && (
              <section className="rounded-2xl bg-white p-5 ring-1 ring-[#f3d6c9]">
                <h2 className="font-extrabold text-[#10231d]">Delete product</h2>
                <p className="mt-1 text-xs text-[#6b7a74]">Removes it from the shop for good. To hide it for now, set the status to Draft.</p>
                <button type="submit" form={deleteFormId} onClick={(e) => { if (!confirm("Delete this product for good?")) e.preventDefault(); }}
                  className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#fff1e8] px-4 text-sm font-bold text-[#b83300] hover:bg-[#ffe2d1]"><Trash2 className="size-4" />Delete product</button>
              </section>
            )}
          </aside>
        </fieldset>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e7ece5] bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-[1500px] items-center justify-end gap-2">
            <span className="mr-auto hidden text-sm text-[#6b7a74] sm:block">{published ? "Saving publishes the changes to the shop." : "Saved as a draft: not visible in the shop."}</span>
            <Link prefetch={false} href="/admin/shop" className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-bold text-[#3d4d47] ring-1 ring-[#dfe5df] hover:bg-[#f4f6f4]">Cancel</Link>
            <button type="submit" disabled={pending} className="inline-flex h-11 items-center rounded-lg bg-[#0d9482] px-6 text-sm font-bold text-white hover:bg-[#0b7f70] disabled:opacity-60">{pending ? "Saving…" : p ? "Save changes" : "Add product"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
