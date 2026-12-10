import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatKes(amount: number | null | undefined, currency = "KES") {
  if (amount == null) return "Price on request";
  const label = currency === "KES" ? "KSh" : currency;
  return `${label} ${new Intl.NumberFormat("en-KE").format(amount)}`;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function durationLabel(days: number, nights: number) {
  const d = `${days} ${days === 1 ? "day" : "days"}`;
  return nights > 0 ? `${d} · ${nights} ${nights === 1 ? "night" : "nights"}` : d;
}

const dateFmt = new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortFmt = new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "long", timeZone: "UTC" });

export function formatDate(d: string) {
  return dateFmt.format(new Date(d + "T00:00:00Z"));
}

export function formatRange(start: string, end: string) {
  const s = new Date(start + "T00:00:00Z");
  const e = new Date(end + "T00:00:00Z");
  if (start === end) return dateFmt.format(s);
  if (s.getUTCFullYear() === e.getUTCFullYear() && s.getUTCMonth() === e.getUTCMonth()) {
    return `${s.getUTCDate()}–${dateFmt.format(e)}`;
  }
  if (s.getUTCFullYear() === e.getUTCFullYear()) return `${shortFmt.format(s)} – ${dateFmt.format(e)}`;
  return `${dateFmt.format(s)} – ${dateFmt.format(e)}`;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://kenya.hcode.site").replace(/\/$/, "");
}

export function seatsLabel(left: number) {
  if (left <= 0) return "Sold out";
  if (left === 1) return "One place left";
  if (left <= 3) return `${["", "One", "Two", "Three"][left]} places left`;
  return "Available";
}
