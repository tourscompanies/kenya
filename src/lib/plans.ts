/**
 * Membership plans and prices (KES). Edit here to change what the pricing page shows and what a request records.
 * Prices start from the reference site's launch pricing; confirm them before taking payments.
 */
export type PlanId = "free" | "standard" | "gold" | "platinum" | "lifetime";
export type Period = "monthly" | "six_months" | "yearly";

export const PERIODS: { id: Period; label: string; months: number; discount: number }[] = [
  { id: "monthly", label: "Monthly", months: 1, discount: 0 },
  { id: "six_months", label: "6 months", months: 6, discount: 0.1 },
  { id: "yearly", label: "Yearly", months: 12, discount: 0.2 },
];

export const PLANS: { id: PlanId; name: string; tagline: string; monthly: number | null; once?: number; badge?: string; highlight?: boolean; features: string[]; missing?: string[] }[] = [
  {
    id: "free", name: "Free", tagline: "Get listed", monthly: 0,
    features: ["Basic profile", "1 listing", "Logo, phone & email", "Enquiries by email"],
    missing: ["No featured badge", "No priority ranking", "No website link"],
  },
  {
    id: "standard", name: "Standard", tagline: "For guides, small operators and guest houses", monthly: 450,
    features: ["Everything in Free", "Featured badge on your profile", "Priority ranking in search", "Call & WhatsApp buttons", "Enquiries dashboard", "Up to 5 gallery photos", "Opening hours & social links", "Business analytics"],
  },
  {
    id: "gold", name: "Gold", tagline: "For tour companies, hotels and car hire", monthly: 950, badge: "Most popular", highlight: true,
    features: ["Everything in Standard", "Featured on travellers’ dashboards", "Featured on your county page", "Higher ranking than Standard", "Gold member badge", "Website link on your profile", "Unlimited packages, rooms & vehicles", "Priority support"],
  },
  {
    id: "platinum", name: "Platinum", tagline: "For established brands that want maximum reach", monthly: 1800, badge: "Premium",
    features: ["Everything in Gold", "Featured listing on the homepage", "Shown first on travellers’ dashboards", "Top-of-page placement", "Highest search ranking", "Platinum member badge", "Featured on every county you serve", "Dedicated onboarding"],
  },
  {
    id: "lifetime", name: "Lifetime", tagline: "One payment, featured for good", monthly: null, once: 30500, badge: "Best value",
    features: ["Everything in Platinum", "Lifetime homepage featured listing", "Lifetime top spot on travellers’ dashboards", "Lifetime Platinum badge", "Never pay a monthly fee", "Dedicated account manager"],
  },
];

export function priceFor(plan: PlanId, period: Period | "lifetime"): number {
  const p = PLANS.find((x) => x.id === plan);
  if (!p) return 0;
  if (plan === "lifetime") return p.once ?? 0;
  const per = PERIODS.find((x) => x.id === period) ?? PERIODS[0];
  return Math.round(((p.monthly ?? 0) * per.months * (1 - per.discount)) / 10) * 10;
}

export const PLAN_LEVEL_NAMES = ["Free", "Standard", "Gold", "Platinum"];

/** Yearly fee for the blue "Verified business" tick (documents checked by staff). Confirm the amount before launch. */
export const VERIFICATION_PRICE = 3500;
export const VERIFICATION_DOCS = [
  "Certificate of incorporation or business registration",
  "Tourism Regulatory Authority (TRA) licence, if your business needs one",
  "KRA PIN certificate of the business",
  "A photo of your office, vehicle or property with your signage",
];
