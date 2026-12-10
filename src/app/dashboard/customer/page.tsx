import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BedDouble, Building2, CalendarDays, CarFront, ChevronRight, Compass, Heart, MapPin, Search, Users } from "lucide-react";
import { SoftCard } from "@/components/dashboard/traveller-shell";
import { createClient } from "@/lib/supabase/server";
import { getCountyStats } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import { formatDate, plural } from "@/lib/utils";
import { myEnquiries } from "./data";
import { countyImage } from "@/lib/fallback-images";

export default async function CustomerHome() {
  const v = (await getViewer())!;
  const supabase = await createClient();
  const [enquiries, saved, counties] = await Promise.all([
    myEnquiries(v.id, 50),
    supabase.from("favourites").select("id", { count: "exact", head: true }).eq("user_id", v.id),
    getCountyStats(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = enquiries.filter((e) => e.travel_date && e.travel_date >= today).sort((a, b) => a.travel_date!.localeCompare(b.travel_date!))[0] ?? enquiries[0];
  const ranked = [...counties].sort((a, b) => Number(!!b.image_url) - Number(!!a.image_url) || Number(b.featured) - Number(a.featured) || b.tours - a.tours);
  const feature = ranked[0];
  const popular = ranked.slice(1, 5);
  const first = v.fullName.split(" ")[0] || "Explorer";
  const tripTitle = upcoming ? upcoming.package?.title ?? upcoming.hotel?.name ?? upcoming.vehicle?.name ?? upcoming.company?.name ?? "Your enquiry" : null;
  const blob = "rounded-[48px_90px_60px_110px/80px_60px_100px_70px]";

  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[clamp(30px,3.4vw,42px)] font-bold text-[#14233a]">Hello, {first} <span aria-hidden>👋</span></h1>
          <p className="mt-1 text-[#5b6675]">Discover new places across Kenya and keep your trips in one place.</p>
        </div>
        <form action="/packages" className="flex h-14 w-full max-w-sm items-center gap-3 rounded-full bg-[#f7f4ee] px-5 shadow-[inset_4px_4px_10px_#e2dbcf,inset_-4px_-4px_10px_#ffffff]" role="search">
          <Search className="size-5 text-[#5b6675]" />
          <input name="q" placeholder="Search tours and destinations…" aria-label="Search tours" className="w-full bg-transparent text-sm outline-none placeholder:text-[#8b93a0]" />
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.75fr_1fr]">
        {feature && (
          <Link href={`/counties/${feature.slug}`} className={`group relative isolate flex min-h-[420px] overflow-hidden ${blob} p-8 text-white shadow-[10px_10px_30px_#d8d0c2,-10px_-10px_30px_#ffffff] ring-8 ring-[#f7f4ee]`}>
            {feature.image_url ? <Image src={feature.image_url} alt={`${feature.name} County`} fill priority sizes="(max-width:1024px) 100vw, 60vw" className="-z-10 object-cover transition duration-700 group-hover:scale-105" /> : <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand to-brand-deep" />}
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#0b1f3acc_0%,#0b1f3a66_45%,transparent_75%)]" />
            <div className="mt-6 max-w-sm">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-white/85">Featured destination</span>
              <h2 className="mt-2 font-serif text-[clamp(38px,4.6vw,58px)] font-bold leading-none">{feature.name}</h2>
              <p className="font-serif text-2xl text-white/90">{feature.capital ? `${feature.capital}, ` : ""}Kenya</p>
              {feature.description && <p className="mt-3 text-sm text-white/90">{feature.description}</p>}
              <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/10 px-5 py-2.5 text-sm font-semibold backdrop-blur transition group-hover:bg-white group-hover:text-brand">Explore now <ArrowRight className="size-4" /></span>
            </div>
            {feature.flag_url && <Image src={feature.flag_url} alt={`${feature.name} flag`} width={60} height={40} className="absolute bottom-8 left-8 h-10 w-[60px] rounded-lg object-cover ring-4 ring-white/80" />}
          </Link>
        )}

        <div className="flex flex-col gap-6">
          <SoftCard className="relative overflow-hidden">
            <p className="font-serif text-2xl italic text-brand">Let&apos;s explore</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-center">
              <Link href="/dashboard/customer/saved" className="rounded-2xl bg-white/70 p-3 hover:bg-white"><Heart className="mx-auto size-5 text-accent" /><strong className="mt-1 block text-2xl">{saved.count ?? 0}</strong><span className="text-xs text-[#5b6675]">Saved</span></Link>
              <Link href="/dashboard/customer/enquiries" className="rounded-2xl bg-white/70 p-3 hover:bg-white"><CalendarDays className="mx-auto size-5 text-brand" /><strong className="mt-1 block text-2xl">{enquiries.length}</strong><span className="text-xs text-[#5b6675]">Enquiries</span></Link>
            </div>
          </SoftCard>

          <SoftCard className="flex-1">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">{upcoming?.travel_date && upcoming.travel_date >= today ? "Upcoming trip" : "Latest enquiry"}</h2>
              <Link href="/dashboard/customer/enquiries" className="text-xs font-bold text-brand">View all →</Link>
            </div>
            {upcoming ? (
              <Link href="/dashboard/customer/enquiries" className="flex items-center gap-3 rounded-2xl bg-white/70 p-3 hover:bg-white">
                <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-mint text-brand"><Compass className="size-7" /></span>
                <span className="min-w-0 flex-1">
                  <strong className="line-clamp-1">{tripTitle}</strong>
                  <span className="flex items-center gap-1.5 text-xs text-[#5b6675]"><CalendarDays className="size-3.5" /> {upcoming.travel_date ? formatDate(upcoming.travel_date) : `Sent ${formatDate(upcoming.created_at.slice(0, 10))}`}</span>
                  {upcoming.travellers ? <span className="flex items-center gap-1.5 text-xs text-[#5b6675]"><Users className="size-3.5" /> {plural(upcoming.travellers, "person", "people")}</span> : null}
                </span>
                <span className="grid size-9 place-items-center rounded-full bg-[#f7f4ee] shadow-[3px_3px_8px_#e2dbcf,-3px_-3px_8px_#ffffff]"><ChevronRight className="size-4" /></span>
              </Link>
            ) : (
              <p className="rounded-2xl bg-white/60 p-4 text-sm text-[#5b6675]">No trips yet. Send an enquiry from any tour, hotel or car while signed in and it will show here.</p>
            )}
          </SoftCard>
        </div>
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-[28px] font-bold">Popular destinations</h2>
            <p className="text-sm text-[#5b6675]">Counties travellers are exploring right now.</p>
          </div>
          <Link href="/counties" className="rounded-full bg-[#f7f4ee] px-4 py-2 text-xs font-bold text-brand shadow-[4px_4px_10px_#e2dbcf,-4px_-4px_10px_#ffffff]">View all →</Link>
        </div>
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {popular.map((c) => (
            <Link key={c.slug} href={`/counties/${c.slug}`} className="group rounded-[26px] bg-[#f7f4ee] p-3 shadow-[8px_8px_20px_#ddd6c9,-8px_-8px_20px_#ffffff]">
              <div className="relative h-36 overflow-hidden rounded-[20px] bg-brand-mint">
                <Image src={c.image_url ?? countyImage(c.slug, 700)} alt={`${c.name} County`} fill sizes="(max-width:1024px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-3">
                <span className="min-w-0">
                  <strong className="block truncate">{c.name}</strong>
                  <span className="text-xs text-[#5b6675]">{plural(c.tours, "tour")} · {plural(c.companies, "company", "companies")}</span>
                </span>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e7eef8] text-[#2f6fd6] transition group-hover:bg-brand group-hover:text-white"><ChevronRight className="size-4" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <SoftCard className="relative overflow-hidden bg-[linear-gradient(135deg,#fff8ea,#f7f4ee)]">
          <h2 className="font-serif text-xl font-bold">Travel tip</h2>
          <blockquote className="mt-3 font-serif text-2xl leading-snug text-[#14233a]">“Ask every operator for their current tourism licence before you pay a deposit.”</blockquote>
          <a href="https://www.tra.go.ke/" target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand">Tourism Regulatory Authority ↗</a>
        </SoftCard>
        <div className="grid gap-6">
          <div className="grid grid-cols-4 gap-3">
            {[["/hotels", "Hotels", BedDouble, "text-[#2f6fd6]"], ["/car-hire", "Car hire", CarFront, "text-accent"], ["/packages", "Tours", Compass, "text-[#b26b00]"], ["/companies", "Companies", Building2, "text-brand"]].map(([href, l, I, tone]) => {
              const Icon = I as typeof Compass;
              return (
                <Link key={href as string} href={href as string} className="flex flex-col items-center gap-1.5 rounded-[22px] bg-[#f7f4ee] py-4 text-xs font-semibold shadow-[6px_6px_16px_#ddd6c9,-6px_-6px_16px_#ffffff] transition hover:-translate-y-0.5">
                  <Icon className={`size-7 ${tone as string}`} />{l as string}
                </Link>
              );
            })}
          </div>
          <Link href="/counties" className="group relative isolate flex min-h-[170px] overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#dfeee4,#cfe3f2)] p-6 shadow-[8px_8px_22px_#ddd6c9,-8px_-8px_22px_#ffffff]">
            <MapPin className="absolute right-10 top-6 -z-10 size-10 text-accent/70" />
            <svg viewBox="0 0 200 200" aria-hidden className="absolute -right-6 -top-4 -z-10 h-[130%] text-brand/15"><path fill="currentColor" d="M62 18l38 4 26 18 30 2 10 22-6 26 14 26-4 24-22 14-12 26-30 4-14-14-24-6-10-22-22-10 2-26 12-22-6-24 8-22z" /></svg>
            <div className="mt-auto">
              <h2 className="font-serif text-2xl font-bold">Explore by county</h2>
              <p className="text-sm text-[#5b6675]">All 47 counties, from the coast to the lakes.</p>
              <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand">Browse counties <ArrowRight className="size-4" /></span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
