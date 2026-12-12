/**
 * Membership plans and prices (KES). Edit here to change what the pricing page shows and what a request records.
 * Prices start from the reference site's launch pricing; confirm them before taking payments.
 */
export type PlanId = "free" | "standard" | "gold" | "platinum" | "lifetime" | "enterprise";
export type Period = "monthly" | "six_months" | "yearly";

export const PERIODS: { id: Period; label: string; months: number; discount: number }[] = [
  { id: "monthly", label: "Monthly", months: 1, discount: 0 },
  { id: "six_months", label: "6 months", months: 6, discount: 0.1 },
  { id: "yearly", label: "Yearly", months: 12, discount: 0.2 },
];

export const PLANS: { id: PlanId; name: string; tagline: string; monthly: number | null; once?: number; badge?: string; highlight?: boolean; features: string[]; missing?: string[] }[] = [
  {
    id: "free", name: "Free", tagline: "Get listed", monthly: 0,
    features: ["Business profile", "Multiple business categories", "Logo, phone, email and website", "Direct enquiries"],
    missing: ["No paid priority placement"],
  },
  {
    id: "standard", name: "Standard", tagline: "For guides, small operators and guest houses", monthly: 1500,
    features: ["Everything in Free", "Enhanced business profile", "Priority directory visibility", "Call & WhatsApp buttons", "Enquiries dashboard", "Opening hours & social links", "Business analytics"],
  },
  {
    id: "gold", name: "Gold", tagline: "For tour companies, hotels and car hire", monthly: 3500, badge: "Most popular", highlight: true,
    features: ["Everything in Standard", "Featured category and county eligibility", "Featured on travellers’ dashboards", "Gold member badge", "Unlimited packages, rooms & vehicles", "Priority support"],
  },
  {
    id: "platinum", name: "Platinum", tagline: "For established brands that want maximum reach", monthly: 6500, badge: "Premium",
    features: ["Everything in Gold", "Homepage featured placement eligibility", "Premium directory visibility", "Platinum member badge", "Enquiry and profile analytics", "Priority onboarding and support"],
  },
  {
    id: "enterprise", name: "Enterprise", tagline: "For major tourism brands and hotel groups", monthly: 15000, badge: "Enterprise",
    features: ["Everything in Platinum", "Enterprise member badge", "Dedicated campaign planning", "Sponsored content and newsletter coordination", "Multi-location promotion planning", "Dedicated account support"],
  },
];

export function priceFor(plan: PlanId, period: Period | "lifetime"): number {
  if (plan === "lifetime") return 30500; // Legacy reference only; new sales are disabled.
  const p = PLANS.find((x) => x.id === plan);
  if (!p) return 0;
  const per = PERIODS.find((x) => x.id === period) ?? PERIODS[0];
  return Math.round(((p.monthly ?? 0) * per.months * (1 - per.discount)) / 10) * 10;
}

export const PLAN_LEVEL_NAMES = ["Free", "Standard", "Gold", "Platinum", "Enterprise"];

/** Yearly fee for the blue "Verified business" tick (documents checked by staff). Confirm the amount before launch. */
export const VERIFICATION_PRICE = 5000;
export const VERIFICATION_DOCS = [
  "Certificate of incorporation or business registration",
  "Tourism Regulatory Authority (TRA) licence, if your business needs one",
  "KRA PIN certificate of the business",
  "A photo of your office, vehicle or property with your signage",
];
