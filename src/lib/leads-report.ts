import { siteUrl } from "@/lib/utils";
import type { LeadsReportData } from "@/emails/templates";

export type ReportRow = {
  company_id: string; name: string; slug: string; email: string | null; phone: string | null; whatsapp: string | null;
  owner_email: string | null; owner_name: string | null; county: string | null; plan_level: number;
  views: number; whatsapp_clicks: number; phone_clicks: number; enquiries: number; no_reports: boolean;
};

/** First day of the month before `now` (Nairobi time), as YYYY-MM-01. */
export function lastMonthStart(now = new Date()) {
  const n = new Date(now.getTime() + 3 * 3600_000);
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() - 1, 1)).toISOString().slice(0, 10);
}

export function monthLabel(start: string) {
  return new Date(`${start}T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Average views of Gold-and-above members in each county: only used when real members exist there. */
export function countyMemberAverages(rows: ReportRow[]) {
  const by = new Map<string, { sum: number; n: number }>();
  for (const r of rows) if (r.county && r.plan_level >= 2) {
    const a = by.get(r.county) ?? { sum: 0, n: 0 };
    a.sum += Number(r.views); a.n += 1; by.set(r.county, a);
  }
  return new Map([...by].map(([k, a]) => [k, Math.round(a.sum / a.n)]));
}

export function reportData(r: ReportRow, month: string, token: string | null, avg: Map<string, number>): LeadsReportData {
  const base = siteUrl();
  const claimed = !!r.owner_email;
  const member = r.plan_level >= 2;
  const countyAvg = r.county ? avg.get(r.county) : undefined;
  return {
    companyName: r.name, month: monthLabel(month), views: Number(r.views), whatsappClicks: Number(r.whatsapp_clicks), phoneClicks: Number(r.phone_clicks), enquiries: Number(r.enquiries),
    pageUrl: `${base}/companies/${r.slug}`,
    claimed, member,
    ctaUrl: !claimed ? `${base}/claim/${r.slug}${token ? `?t=${token}` : ""}` : member ? `${base}/dashboard/company` : `${base}/pricing#founding`,
    ctaLabel: !claimed ? "Claim my listing free" : member ? "Open my dashboard" : "See the Founding Member offer",
    countyLine: countyAvg != null && !member && countyAvg > Number(r.views) ? `Gold members in ${r.county} averaged ${countyAvg} views last month.` : null,
  };
}

export function reportWhatsApp(d: LeadsReportData) {
  return [
    `Hello ${d.companyName}, here's your Tour Companies in Kenya report for ${d.month}:`,
    `• ${d.views} profile and trip views`,
    `• ${d.whatsappClicks} WhatsApp clicks`,
    `• ${d.phoneClicks} phone clicks`,
    `• ${d.enquiries} enquiries`,
    d.countyLine ?? "",
    "",
    d.claimed ? (d.member ? "Keep your departures up to date so travellers can book you." : "Gold members show first in your county. Founding Members get Gold for a year at KSh 18,000.") : "Your page is unclaimed, so you can't add prices or dates yet. Claim it free:",
    d.ctaUrl,
  ].filter((x, i, a) => x !== "" || (i > 0 && a[i - 1] !== "")).join("\n");
}
