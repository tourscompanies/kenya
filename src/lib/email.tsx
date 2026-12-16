import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { ReactElement } from "react";
import { Resend } from "resend";
import { render } from "react-email";
import { EMAIL_SITE_URL, emailSiteLink } from "@/lib/email-origin";
import {
  BidConfirmedEmail, CompanyStatusEmail, LeadsReportEmail, type LeadsReportData, RenewalReminderEmail, ShopOrderToStaff, type ShopOrderEmailData, ContactReceipt, ContactToStaff, EnquiryReceipt, EnquiryToCompany, NewsletterWelcome, PlanActivatedEmail, VerificationEmail,
  type EnquiryData,
} from "@/emails/templates";

/**
 * All outgoing email goes through sendMail. Configuration (server environment only, never NEXT_PUBLIC):
 *   RESEND_API_KEY   sending key from Resend
 *   EMAIL_FROM       e.g. "Tour Companies in Kenya <sales@tourcompaniesinkenya.co.ke>"
 *   EMAIL_REPLY_TO   optional inbox for replies to system emails
 * When email isn't configured, nothing is sent and callers carry on.
 */
export const DEFAULT_FROM = "Tour Companies in Kenya <sales@tourcompaniesinkenya.co.ke>";

export function emailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

type Mail = {
  to: string | string[];
  subject: string;
  react: ReactElement;
  replyTo?: string;
  /** Category for Resend analytics, e.g. "enquiry". Letters, numbers, _ and - only. */
  tag: string;
  idempotencyKey?: string;
  headers?: Record<string, string>;
};

let client: Resend | null = null;

/** Sends one email. Never throws: returns false when email is off or sending fails. */
export async function sendMail(m: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    client ??= new Resend(key);
    const [html, text] = await Promise.all([render(m.react), render(m.react, { plainText: true })]);
    const replyTo = m.replyTo ?? process.env.EMAIL_REPLY_TO ?? undefined;
    const { error } = await client.emails.send(
      {
        from: process.env.EMAIL_FROM || DEFAULT_FROM,
        to: m.to,
        subject: m.subject,
        html,
        text,
        ...(replyTo ? { replyTo } : {}),
        tags: [{ name: "category", value: m.tag }],
        ...(m.headers ? { headers: m.headers } : {}),
      },
      m.idempotencyKey ? { idempotencyKey: m.idempotencyKey } : undefined,
    );
    if (error) console.error("[email] send failed", m.tag, error.name, error.message);
    return !error;
  } catch (e) {
    console.error("[email] send threw", m.tag, e instanceof Error ? e.message : e);
    return false;
  }
}

/* ---------- Enquiries ---------- */

export async function sendEnquiryEmails(p: { e: EnquiryData; companyEmail: string | null; companySlug: string; signedIn: boolean; enquiryKey: string }) {
  const { e } = p;
  const [toCompany] = await Promise.all([
    p.companyEmail
      ? sendMail({
          to: p.companyEmail,
          replyTo: e.email,
          subject: `${e.isBooking ? "Booking request" : "New enquiry"}: ${e.subject} · ${e.name}`,
          react: <EnquiryToCompany e={e} />,
          tag: e.isBooking ? "booking_to_company" : "enquiry_to_company",
          idempotencyKey: `enq-co/${p.enquiryKey}`,
        })
      : Promise.resolve(false),
    sendMail({
      to: e.email,
      subject: `We’ve sent your ${e.isBooking ? "booking request" : "enquiry"} to ${e.companyName}`,
      react: <EnquiryReceipt e={e} companySlug={p.companySlug} signedIn={p.signedIn} />,
      tag: "enquiry_receipt",
      idempotencyKey: `enq-rc/${p.enquiryKey}`,
    }),
  ]);
  return toCompany;
}

/* ---------- Business updates ---------- */

type Owner = { email: string | null; full_name: string | null } | null;

export async function sendCompanyStatus(owner: Owner, c: { id: string; name: string; slug: string }, approved: boolean) {
  if (!owner?.email) return false;
  return sendMail({
    to: owner.email,
    subject: approved ? `${c.name} is now live on Tour Companies in Kenya` : `An update on your listing for ${c.name}`,
    react: <CompanyStatusEmail name={owner.full_name} companyName={c.name} slug={c.slug} approved={approved} />,
    tag: approved ? "company_approved" : "company_rejected",
    idempotencyKey: `co-status/${c.id}/${approved ? "approved" : "rejected"}/${new Date().toISOString().slice(0, 13)}`,
  });
}

export async function sendPlanActivated(owner: Owner, p: { id: string; companyName: string; plan: string; until: string | null }) {
  if (!owner?.email) return false;
  return sendMail({
    to: owner.email,
    subject: `Your ${p.plan} plan is active`,
    react: <PlanActivatedEmail name={owner.full_name} companyName={p.companyName} plan={p.plan} until={p.until} />,
    tag: "plan_activated",
    idempotencyKey: `plan/${p.id}`,
  });
}

export async function sendVerificationResult(owner: Owner, v: { id: string; companyName: string; slug: string; approved: boolean; until: string | null; note: string | null }) {
  if (!owner?.email) return false;
  return sendMail({
    to: owner.email,
    subject: v.approved ? `${v.companyName} is now verified` : "An update on your verification request",
    react: <VerificationEmail name={owner.full_name} companyName={v.companyName} slug={v.slug} approved={v.approved} until={v.until} note={v.note} />,
    tag: v.approved ? "verification_approved" : "verification_rejected",
    idempotencyKey: `verify/${v.id}/${v.approved ? "ok" : "no"}`,
  });
}

export async function sendBidConfirmed(owner: Owner, b: { id: string; companyName: string; board: string; amount: string; boardUrl: string }) {
  if (!owner?.email) return false;
  return sendMail({
    to: owner.email,
    subject: `Your Top 100 rank on the ${b.board} is confirmed`,
    react: <BidConfirmedEmail name={owner.full_name} companyName={b.companyName} board={b.board} amount={b.amount} boardUrl={emailSiteLink(b.boardUrl)} />,
    tag: "bid_confirmed",
    idempotencyKey: `bid/${b.id}`,
  });
}

/* ---------- Newsletter ---------- */

function unsubSecret() {
  return process.env.EMAIL_LINK_SECRET || process.env.RESEND_API_KEY || "";
}

export function unsubscribeToken(email: string) {
  return createHmac("sha256", unsubSecret()).update(`unsub:${email.toLowerCase()}`).digest("base64url").slice(0, 32);
}

export function checkUnsubscribeToken(email: string, token: string) {
  if (!unsubSecret() || !token) return false;
  const a = Buffer.from(unsubscribeToken(email));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubscribeUrl(email: string) {
  return `${EMAIL_SITE_URL}/newsletter/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubscribeToken(email)}`;
}

export async function sendNewsletterWelcome(email: string) {
  const url = unsubscribeUrl(email);
  const oneClick = `${EMAIL_SITE_URL}/api/newsletter/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubscribeToken(email)}`;
  return sendMail({
    to: email,
    subject: "Karibu! You’re on the Tour Companies in Kenya list",
    react: <NewsletterWelcome unsubscribeUrl={url} />,
    tag: "newsletter_welcome",
    idempotencyKey: `nl-welcome/${email.toLowerCase()}`,
    headers: { "List-Unsubscribe": `<${oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
}

/* ---------- Contact form ---------- */

/** Receipt to the sender, and an alert to the team inbox (CONTACT_INBOX, else EMAIL_REPLY_TO) when one is set. */
export async function sendContactEmails(m: { name: string; email: string; phone: string | null; topic: string; subject: string | null; message: string }) {
  const { topicLabel } = await import("@/lib/contact-topics");
  const c = { ...m, topicLabel: topicLabel(m.topic) };
  const inbox = process.env.CONTACT_INBOX || process.env.EMAIL_REPLY_TO;
  await Promise.all([
    sendMail({ to: m.email, subject: "We’ve received your message", react: <ContactReceipt c={c} />, tag: "contact_receipt" }),
    inbox ? sendMail({ to: inbox, replyTo: m.email, subject: `Contact form: ${m.subject || c.topicLabel} · ${m.name}`, react: <ContactToStaff c={c} />, tag: "contact_to_staff" }) : Promise.resolve(false),
  ]);
}

/* ---------- Shop ---------- */
/** Tells staff about a new shop order. Never throws. */
export async function sendShopOrderToStaff(o: ShopOrderEmailData) {
  const inbox = process.env.CONTACT_INBOX || process.env.EMAIL_REPLY_TO;
  if (!inbox) return false;
  return sendMail({ to: inbox, replyTo: o.email ?? undefined, subject: `Shop order ${o.reference} · ${o.name}`, react: <ShopOrderToStaff o={o} />, tag: "shop_order", idempotencyKey: `shop-order-${o.reference}` });
}

/* ---------- Sales ---------- */

export async function sendLeadsReport(to: string, r: LeadsReportData, key: string) {
  return sendMail({
    to,
    subject: `${r.companyName}: your ${r.month} report from Tour Companies in Kenya`,
    react: <LeadsReportEmail r={r} />,
    tag: "leads_report",
    idempotencyKey: `leads-report/${key}`,
  });
}

export async function sendRenewalReminder(owner: Owner, p: { key: string; companyName: string; plan: string; endsOn: string; days: number; payUrl: string; founding: boolean }) {
  if (!owner?.email) return false;
  return sendMail({
    to: owner.email,
    subject: `Your ${p.plan} plan ends on ${p.endsOn}`,
    react: <RenewalReminderEmail name={owner.full_name} companyName={p.companyName} plan={p.plan} endsOn={p.endsOn} days={p.days} payUrl={p.payUrl} founding={p.founding} />,
    tag: "renewal_reminder",
    idempotencyKey: `renewal/${p.key}`,
  });
}
