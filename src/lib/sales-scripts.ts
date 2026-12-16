import { FOUNDING_PRICE, priceFor } from "@/lib/plans";
import { formatKes, siteUrl } from "@/lib/utils";

/** The WhatsApp scripts from the 2027 sales plan. Each is sent by hand from the admin sales pipeline. */
export type ScriptKind = "claim" | "follow_up" | "offer";

export const SCRIPT_LABELS: Record<ScriptKind, string> = {
  claim: "Claim message",
  follow_up: "Follow-up",
  offer: "Founding offer",
};

type Lead = { name: string; slug: string; county?: string | null; token?: string | null; placesLeft?: number; viewers?: number | null };

export function claimUrl(l: Pick<Lead, "slug" | "token">) {
  return `${siteUrl()}/claim/${l.slug}${l.token ? `?t=${l.token}` : ""}`;
}

export function salesScript(kind: ScriptKind, l: Lead, sender: string) {
  const page = `${siteUrl()}/companies/${l.slug}`;
  const me = sender || "the team";
  if (kind === "claim") {
    return `Hello, this is ${me} from Tour Companies in Kenya (tourcompaniesinkenya.co.ke). ${l.name} is already listed with us${l.county ? ` in ${l.county}` : ""}: ${page}\n\nTravellers find operators there and contact them straight on WhatsApp. Claiming your page is free and takes 2 minutes, so you can add your packages and group departures:\n${claimUrl(l)}\n\nShould I help you set it up?`;
  }
  if (kind === "follow_up") {
    return `Hi, just following up. ${l.viewers ? `This month ${l.viewers} people viewed tour companies in ${l.county ?? "Kenya"} on our site. ` : ""}Your page for ${l.name} is live but unclaimed, so you can't add your prices or dates yet. Here's the link again:\n${claimUrl(l)}`;
  }
  return `Thanks for setting up ${l.name}! We're taking 100 Founding Members this year: Gold for 12 months at ${formatKes(FOUNDING_PRICE)} (normally ${formatKes(priceFor("gold", "yearly"))}), Verified badge included, and the price stays the same every year you renew.${l.placesLeft != null ? ` ${l.placesLeft} places are left.` : ""} You can pay by M-Pesa here:\n${siteUrl()}/pricing#founding`;
}
