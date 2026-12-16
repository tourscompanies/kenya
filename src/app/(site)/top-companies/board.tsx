import Form from "next/form";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { Crown, MapPin, Trophy } from "@/lib/icons";
import { ClaimBar } from "@/components/site/claim-bar";
import { CategoryIcon } from "@/components/site/icons";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { getCategories, getCounties } from "@/lib/queries";
import type { BoardRow } from "@/lib/types";
import { cn, formatKes, canonicalAlt } from "@/lib/utils";
import { ScrollRow } from "@/components/site/scroll-row";
import { VerifiedTick } from "@/components/site/verified-tick";
import { getBadges } from "@/lib/badges";
import { notFound } from "next/navigation";
import { boardPath } from "@/lib/board-url";
import { nextRankClaim, nairobiDayStart } from "@/lib/rank-claim";

export type SP = Promise<{ board?: string; claim?: string; page?: string; period?: string }>;
const PER_PAGE = 50;

function parseBoard(board?: string): { scope: "overall" | "category" | "county"; slug?: string } {
  if (board?.startsWith("category:")) return { scope: "category", slug: board.slice(9) };
  if (board?.startsWith("county:")) return { scope: "county", slug: board.slice(7) };
  return { scope: "overall" };
}

type Named = { slug: string; name: string };
/** Unique page title and description per board; null when the board doesn't exist. */
function boardHeading(b: ReturnType<typeof parseBoard>, cats: Named[], counties: Named[]) {
  if (b.scope === "category") {
    const c = cats.find((x) => x.slug === b.slug);
    // Keyword-targeted titles for the boards people search for (from the keyword strategy file).
    if (c && b.slug === "hotels-lodges") return { title: "Best Safari Lodges & Hotels in Kenya: Top 100", description: "The best Kenya safari lodges, tented camps and hotels, ranked live: see who holds #1 in the Maasai Mara, Amboseli, Nairobi and the coast, then contact them directly." };
    if (c && b.slug === "safari-operators") return { title: "Best Safari Companies in Kenya: Top 100 Safari Operators", description: "The best safari companies in Kenya, ranked live. Compare top-rated safari operators from Nairobi, check their trips and Verified status, and enquire directly." };
    return c ? { title: `Top 100 ${c.name} in Kenya`, description: `See the Top 100 ${c.name.toLowerCase()} in Kenya, ranked live. Find out who holds #1 and claim a top spot for your business.` } : null;
  }
  if (b.scope === "county") {
    const c = counties.find((x) => x.slug === b.slug);
    return c ? { title: `Top 100 Tour Companies in ${c.name} County`, description: `See the Top 100 tour companies, hotels and travel businesses in ${c.name} County, ranked live. Claim #1 for your business.` } : null;
  }
  return { title: "Top 100 Tour Companies in Kenya", description: "The Top 100 board: tour companies in Kenya claim their rank. See who holds #1 overall, in each category and in each county." };
}

function ago(iso: string | null) {
  if (!iso) return "";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const units: [number, string][] = [[86400 * 30, "month"], [86400, "day"], [3600, "hour"], [60, "minute"]];
  for (const [n, u] of units) if (s >= n) { const v = Math.floor(s / n); return `${v} ${u}${v > 1 ? "s" : ""} ago`; }
  return "just now";
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { board } = await searchParams;
  const b = parseBoard(board);
  const [cats, counties] = await Promise.all([getCategories(), getCounties()]);
  const h = boardHeading(b, cats, counties);
  if (!h) notFound();
  return {
    title: h.title,
    description: h.description,
    alternates: canonicalAlt(boardPath(board)),
    openGraph: { title: h.title, description: h.description, url: boardPath(board) },
  };
}

async function viewer() {
  const user = await getAuthUser();
  if (!user) return null;
  const db = await createClient();
  const { data } = await db.from("companies").select("id, name, slug, status").eq("owner_id", user.id).maybeSingle();
  return { company: data };
}

export async function Board({ sp, publicOnly = false }: { sp: Awaited<SP>; publicOnly?: boolean }) {
  const b = parseBoard(sp.board);
  const page = Math.max(1, Number(sp.page) || 1);
  const today = sp.period === "today";
  const nairobiMidnight = nairobiDayStart();
  const pub = createPublicClient();
  const [owner, categories, counties, ranking, activityRes, editorialRes] = await Promise.all([
    publicOnly ? null : viewer(),
    getCategories(),
    getCounties(),
    pub.rpc("rank_board", { p_scope: b.scope, p_slug: b.slug ?? null, lim: PER_PAGE, off: (page - 1) * PER_PAGE, p_since: today ? nairobiMidnight : null })
      .then(async ({ data, error }) => {
        if (error) throw error;
        const rows = (data ?? []) as BoardRow[];
        return { rows, badges: await getBadges(rows.map((r) => r.company_id)) };
      }),
    pub.rpc("rank_activity", { lim: 10 }),
    !today && page === 1 && !sp.claim ? pub.rpc("editorial_top100", { p_board: b.scope === "overall" ? "overall" : b.scope + ":" + b.slug }) : Promise.resolve({ data: [] }),
  ]);
  const heading = boardHeading(b, categories, counties);
  if (!heading) notFound();
  const { rows, badges } = ranking;
  const total = rows[0]?.total ?? 0;
  const editorial = (editorialRes.data ?? []) as { id: string; name: string; slug: string; logo_url: string | null; place: number }[];
  const activity = (activityRes.data ?? []) as { company_name: string; company_slug: string; scope: string; scope_slug: string | null; amount: number; confirmed_at: string }[];
  const boardLabel =
    b.scope === "category" ? `${categories.find((c) => c.slug === b.slug)?.name ?? "Category"} board` :
    b.scope === "county" ? `${counties.find((c) => c.slug === b.slug)?.name ?? "County"} County board` : "Overall board";

  const myCompany = owner?.company ?? null;
  let myTotal = 0;
  if (myCompany) {
    let q = pub.from("rank_claims").select("amount").eq("company_id", myCompany.id).eq("status", "active").eq("scope", b.scope);
    if (b.scope !== "overall") q = q.eq("scope_slug", b.slug!);
    if (today) q = q.gte("confirmed_at", nairobiMidnight);
    const { data, error } = await q;
    if (error) throw error;
    myTotal = (data ?? []).reduce((sum, r) => sum + Number(r.amount), 0);
  }
  const target = Math.max(1, Math.min(Math.floor(Number(sp.claim) || 1), Math.min(total + 1, 100)));
  let holder = rows.find((r) => r.place === target);
  if (!holder && target <= total) {
    const { data, error } = await pub.rpc("rank_board", { p_scope: b.scope, p_slug: b.slug ?? null, lim: 1, off: target - 1, p_since: today ? nairobiMidnight : null });
    if (error) throw error;
    holder = (data ?? [])[0] as BoardRow | undefined;
  }
  const suggested = nextRankClaim(holder?.amount, myTotal);
  const boardHref = (board?: string, extra: { claim?: number; page?: number } = {}, hash?: string) => boardPath(board, { period: today ? "today" : undefined, ...extra }, hash);
  const boardParam = b.scope === "overall" ? "" : `${b.scope}:${b.slug}`;
  const scopeName = (scope: string, slug: string | null) =>
    scope === "overall" ? "overall" : scope === "category" ? categories.find((c) => c.slug === slug)?.name ?? slug : `${counties.find((c) => c.slug === slug)?.name ?? slug} County`;

  return (
    <div className="bg-[#f6f6ee]">
      <div className="sticky top-[var(--site-header-height)] z-30 w-full border-b border-line bg-cream shadow-sm">
        <nav className="wrap flex flex-col items-stretch gap-3 py-3 lg:flex-row lg:items-center lg:gap-4" aria-label="Boards">
          <ScrollRow separateControls label="Ranking categories" className="w-full min-w-0 lg:w-auto lg:flex-1">
          <Link prefetch={false} href={boardHref()} aria-current={b.scope === "overall" ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition", b.scope === "overall" ? "bg-accent text-white" : "text-[#3d4a40] hover:bg-white")}><Trophy className="size-4" /> All</Link>
          {categories.map((c) => (
            <Link prefetch={false} key={c.slug} href={boardHref(`category:${c.slug}`)} aria-current={b.scope === "category" && b.slug === c.slug ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition", b.scope === "category" && b.slug === c.slug ? "bg-accent text-white" : "text-[#3d4a40] hover:bg-white")}>
              <CategoryIcon name={c.icon} className="size-4" /> {c.name}
            </Link>
          ))}
          </ScrollRow>
          <Form action="/top-companies" className="flex w-full min-w-0 items-center gap-2.5 border-t border-line pt-3 lg:w-auto lg:shrink-0 lg:border-t-0 lg:pt-0">
            {today && <input type="hidden" name="period" value="today" />}
            <MapPin className="size-4 shrink-0 text-accent" />
            <select name="board" defaultValue={b.scope === "county" ? boardParam : ""} className={cn("h-11 min-w-0 flex-1 rounded-xl border px-3 text-sm font-bold lg:w-48", b.scope === "county" ? "border-accent bg-accent text-white" : "border-line bg-white")} aria-label="County board">
              <option value="">County boards…</option>
              {counties.map((c) => <option key={c.slug} value={`county:${c.slug}`}>{c.name}</option>)}
            </select>
            <button className="h-11 shrink-0 rounded-xl bg-[#14231a] px-5 text-sm font-bold text-white">Go</button>
          </Form>
        </nav>
      </div>

      <section className="section-space">
        <div className="wrap">
          <h1 className="mb-4 text-center text-[14px] font-extrabold uppercase tracking-[0.14em] text-accent">{heading.title}</h1>
          <div className="mb-7 flex justify-center">
            <div className="inline-flex rounded-2xl border border-line bg-white p-1.5">
              <Link href={boardPath(boardParam)} className={cn("flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition", !today ? "bg-accent text-white" : "text-accent hover:bg-accent-soft")}><Trophy className="size-4" /> All-time</Link>
              <Link href={boardPath(boardParam, { period: "today" })} className={cn("flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition", today ? "bg-accent text-white" : "text-accent hover:bg-accent-soft")}><span className={cn("size-2.5 rounded-full", today ? "bg-white" : "bg-accent")} /> Today</Link>
            </div>
          </div>
          {editorial.length > 0 && (
            <section className="mb-8 rounded-2xl border border-line bg-white p-5 sm:p-6" aria-label="Editorial Top 100">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="text-xl font-extrabold">Top 100 · Editorial selection</h2><p className="mt-1 text-sm text-muted">Manually arranged by the directory team. This is not the paid ranking or a quality endorsement.</p></div>
                <a href="#claim" className="rounded-lg border border-line px-3 py-2 text-xs font-bold text-brand">View sponsored rankings ↓</a>
              </div>
              <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {editorial.map((r) => <li key={r.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-line p-3">
                  <span className="w-9 shrink-0 text-center text-lg font-extrabold text-brand">#{r.place}</span>
                  <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand-mint font-bold text-brand">{r.logo_url ? <Image src={r.logo_url} unoptimized={isPrebuiltImage(r.logo_url)} alt="" fill sizes="40px" className="object-contain" /> : r.name.slice(0,1)}</span>
                  <Link href={`/companies/${r.slug}`} className="min-w-0 break-words text-sm font-bold hover:underline">{r.name}</Link>
                </li>)}
              </ol>
            </section>
          )}
          {editorial.length > 0 && <h2 className="mb-3 text-center text-lg font-extrabold">Sponsored rankings · bids and ranking credits</h2>}
          <ClaimBar
            key={`${boardParam}-${target}-${today}-${suggested}`}
            board={boardParam} boardLabel={boardLabel} targetPlace={target} suggested={suggested} myTotal={myTotal} today={today}
            signedIn={!!owner} myCompany={myCompany}
            categoryOptions={categories.map((c) => ({ value: `category:${c.slug}`, label: c.name }))}
            countyOptions={counties.map((c) => ({ value: `county:${c.slug}`, label: `${c.name} County page` }))}
          />
          <p className="mx-auto mt-5 max-w-[760px] text-center text-xs text-muted">
            Winners appear as <strong>Sponsored</strong> at the top of the {b.scope === "county" ? "county page" : b.scope === "category" ? "category listings" : "homepage"}. {today ? "Showing today’s ranking. Amounts may include complimentary credits, not customer payments." : "Ranking amounts may include complimentary credits, not customer payments."} {boardLabel} · {total} {total === 1 ? "company" : "companies"}.
          </p>
        </div>
      </section>

      <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_320px]">
        <div>
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
              <Crown className="mx-auto mb-3 size-10 text-[#f4b400]" />
              <h2 className="text-xl font-extrabold">#1 on this board is free to take</h2>
              <p className="mt-1 text-sm text-muted">No company has claimed a rank here yet. The minimum bid is KSh 100.</p>
            </div>
          ) : (
            <>
              {page === 1 && (
                <div className="mb-6 grid gap-4 md:grid-cols-3">
                  {rows.slice(0, 3).map((r) => (
                    <article key={r.company_id} className={cn("relative rounded-2xl border bg-white p-5", r.place === 1 ? "border-[#f4b400] shadow-[0_12px_40px_#f4b40033] md:-translate-y-2" : "border-line")}>
                      <span className={cn("absolute -top-3 left-5 grid size-9 place-items-center rounded-full text-sm font-extrabold text-white", r.place === 1 ? "bg-[#f4b400]" : r.place === 2 ? "bg-[#9aa5ad]" : "bg-[#c47a3d]")}>#{r.place}</span>
                      <Logo r={r} big />
                      <h3 className="mt-3 text-lg font-extrabold"><Link href={`/companies/${r.slug}`} className="hover:underline">{r.name}</Link>{badges.get(r.company_id)?.verified && <VerifiedTick size={18} className="ml-1 -mt-0.5" />}</h3>
                      <p className="line-clamp-2 text-sm text-muted">{r.tagline}</p>
                      <p className="mt-3 text-2xl font-extrabold text-brand">{formatKes(r.amount)}</p>
                      {r.is_sample && <span className="mt-2 inline-block rounded bg-accent-soft px-2 py-0.5 text-xs font-bold text-[#b83300]">Sample</span>}
                      <Link href={boardHref(boardParam, { claim: r.place, page: page > 1 ? page : undefined }, "claim")} className="mt-4 flex min-h-10 items-center justify-center rounded-[9px] border border-brand px-2 text-center text-xs font-bold text-brand hover:bg-brand-mint">
                        Claim #{r.place} for {formatKes(nextRankClaim(r.amount, myTotal))}
                      </Link>
                    </article>
                  ))}
                </div>
              )}
              <ol className="overflow-hidden rounded-2xl border border-line bg-white">
                {rows.slice(page === 1 ? 3 : 0).map((r) => (
                  <li key={r.company_id} className="flex flex-wrap items-center gap-4 border-b border-line p-4 last:border-0 md:flex-nowrap">
                    <span className="w-10 text-center text-lg font-extrabold text-muted">#{r.place}</span>
                    <Logo r={r} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/companies/${r.slug}`} className="font-extrabold hover:underline">{r.name}</Link>
                      {badges.get(r.company_id)?.verified && <VerifiedTick size={16} className="ml-1 -mt-0.5" />}
                      {r.is_sample && <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-xs font-bold text-[#b83300]">Sample</span>}
                      <p className="truncate text-xs text-muted">{r.tagline}</p>
                    </div>
                    <strong className="text-lg text-brand">{formatKes(r.amount)}</strong>
                    <Link href={boardHref(boardParam, { claim: r.place, page: page > 1 ? page : undefined }, "claim")} className="rounded-[9px] border border-line px-3 py-2 text-xs font-bold hover:border-brand hover:text-brand">
                      Claim #{r.place} for {formatKes(nextRankClaim(r.amount, myTotal))}
                    </Link>
                  </li>
                ))}
              </ol>
              {total > PER_PAGE && (
                <nav className="mt-6 flex justify-center gap-1.5" aria-label="Pagination">
                  {Array.from({ length: Math.ceil(total / PER_PAGE) }, (_, i) => i + 1).map((n) => (
                    <Link key={n} href={boardHref(boardParam, n > 1 ? { page: n } : {})} className={cn("grid size-9 place-items-center rounded-lg text-sm font-bold", n === page ? "bg-brand text-white" : "border border-line bg-white")}>{n}</Link>
                  ))}
                </nav>
              )}
            </>
          )}
        </div>
        <aside className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3 font-extrabold">Latest paid activity</h2>
            {activity.length ? (
              <ul className="space-y-3 text-sm">
                {activity.map((a, i) => (
                  <li key={i} className="border-b border-line pb-3 last:border-0 last:pb-0">
                    <Link href={`/companies/${a.company_slug}`} className="font-bold hover:underline">{a.company_name}</Link>
                    <p className="text-xs text-muted">{formatKes(a.amount)} on the {scopeName(a.scope, a.scope_slug)} board · {ago(a.confirmed_at)}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No activity yet.</p>}
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 text-sm">
            <h2 className="mb-2 font-extrabold">The rules</h2>
            <ul className="list-disc space-y-1.5 pl-4 text-muted">
              <li>Only approved companies can bid.</li>
              <li>Your rank is the combined value of confirmed paid bids and any complimentary staff ranking credits. Credits are not customer payments.</li>
              <li>Claim an occupied position by exceeding its current total by KSh 500.</li>
              <li>Equal totals: the company that got there first ranks higher.</li>
              <li>Bids are not refunded when another company outbids you.</li>
              <li>A rank is promotional placement, not a recommendation. Always check a company’s tourism licence before booking.</li>
            </ul>
          </section>
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3 font-extrabold">Popular boards</h2>
            <div className="flex flex-wrap gap-2">
              {categories.slice(0, 4).map((c) => (
                <Link key={c.slug} href={boardHref(`category:${c.slug}`)} className="flex items-center gap-1.5 rounded-full bg-[#f0f2eb] px-3 py-1.5 text-xs font-bold hover:bg-brand-mint"><CategoryIcon name={c.icon} className="size-3.5" /> {c.name}</Link>
              ))}
              {["nairobi", "narok", "mombasa", "kwale"].map((s) => (
                <Link key={s} href={boardHref(`county:${s}`)} className="flex items-center gap-1.5 rounded-full bg-[#f0f2eb] px-3 py-1.5 text-xs font-bold hover:bg-brand-mint"><MapPin className="size-3.5" /> {counties.find((c) => c.slug === s)?.name}</Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Logo({ r, big = false }: { r: BoardRow; big?: boolean }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-mint font-extrabold text-brand", big ? "size-14 text-xl" : "size-11")}>
      {r.logo_url ? <Image src={r.logo_url} unoptimized={isPrebuiltImage(r.logo_url)} alt={`${r.name} logo`} fill sizes="56px" className="object-cover" /> : r.name.slice(0, 1)}
    </span>
  );
}
