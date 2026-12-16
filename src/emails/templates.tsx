import { Link } from "react-email";
import { brand, Code, CTA, Details, EmailLayout, Greeting, Muted, Note, P, Quote, siteBase, Steps } from "./layout";

/* =========================================================
   Account emails (sent through the Supabase auth email hook)
   ========================================================= */

export type AuthKind = "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email_change_current" | "email" | "reauthentication";

const AUTH_COPY: Record<AuthKind, { subject: string; eyebrow: string; heading: string; preview: string; body: string; button: string; tone?: "teal" | "orange" }> = {
  signup: { subject: "Confirm your email to get started", eyebrow: "Welcome aboard", heading: "Confirm your email address", preview: "One tap to activate your Tour Companies in Kenya account.", body: "Thanks for joining Tour Companies in Kenya. Confirm your email address and your account is ready: save companies, send enquiries and keep all your trip plans in one place.", button: "Confirm my email" },
  invite: { subject: "You’ve been invited to Tour Companies in Kenya", eyebrow: "You’re invited", heading: "Join Tour Companies in Kenya", preview: "Accept your invitation and set up your account.", body: "You’ve been invited to create an account on Tour Companies in Kenya. Accept the invitation to set your password and get started.", button: "Accept invitation" },
  magiclink: { subject: "Your sign-in link", eyebrow: "Sign in", heading: "Here’s your sign-in link", preview: "Tap to sign in. The link works once and expires soon.", body: "Tap the button below to sign in to your account. The link works once and expires shortly for your security.", button: "Sign me in" },
  recovery: { subject: "Reset your password", eyebrow: "Password reset", heading: "Reset your password", preview: "Choose a new password for your account.", body: "We received a request to reset the password for your account. Tap the button below to choose a new one.", button: "Choose a new password", tone: "orange" },
  email_change: { subject: "Confirm your new email address", eyebrow: "Email change", heading: "Confirm your new email", preview: "Confirm this address to finish changing your account email.", body: "You asked to use this address for your Tour Companies in Kenya account. Confirm it to finish the change.", button: "Confirm new email" },
  email_change_current: { subject: "Confirm your email change", eyebrow: "Email change", heading: "Approve your email change", preview: "Someone asked to change the email on your account.", body: "We received a request to change the email address on your account. If this was you, approve the change below.", button: "Approve the change", tone: "orange" },
  email: { subject: "Confirm your email address", eyebrow: "Confirm", heading: "Confirm your email address", preview: "Confirm your email address to continue.", body: "Tap the button below to confirm your email address.", button: "Confirm my email" },
  reauthentication: { subject: "Your verification code", eyebrow: "Security check", heading: "Your verification code", preview: "Use this code to confirm it’s you.", body: "Enter this code to confirm it’s you. It expires in a few minutes.", button: "" },
};

export function authSubject(kind: AuthKind) {
  return AUTH_COPY[kind].subject;
}

export function AuthEmail({ kind, name, url, code }: { kind: AuthKind; name?: string | null; url: string; code?: string }) {
  const c = AUTH_COPY[kind];
  const secure = kind === "recovery" || kind === "email_change_current" || kind === "reauthentication";
  return (
    <EmailLayout preview={c.preview} eyebrow={c.eyebrow} heading={c.heading} tone={c.tone}
      footerNote="You received this because of activity on your Tour Companies in Kenya account.">
      <Greeting name={name} />
      <P>{c.body}</P>
      {kind === "reauthentication" && code ? <Code code={code} /> : <CTA href={url} color={c.tone === "orange" ? "orange" : "teal"}>{c.button}</CTA>}
      {kind === "signup" && (
        <Steps title="What you can do next" items={[
          "Compare safari operators, travel agencies, hotels and car hire across Kenya.",
          "Send free enquiries straight to the companies, with no booking fees.",
          "Save favourites and follow every reply from your dashboard.",
        ]} />
      )}
      {secure ? (
        <Note tone="gold">Didn’t ask for this? You can safely ignore this email: nothing changes on your account unless you use the link{kind === "reauthentication" ? " or code" : ""}.</Note>
      ) : (
        <Muted>If you didn’t request this, you can ignore this email.</Muted>
      )}
    </EmailLayout>
  );
}

const NOTICE_COPY: Record<string, { subject: string; heading: string; body: string }> = {
  password_changed_notification: { subject: "Your password was changed", heading: "Your password was changed", body: "The password for your Tour Companies in Kenya account was just changed." },
  email_changed_notification: { subject: "Your account email was changed", heading: "Your email address was changed", body: "The email address on your Tour Companies in Kenya account was just changed." },
  phone_changed_notification: { subject: "Your phone number was changed", heading: "Your phone number was changed", body: "The phone number on your account was just changed." },
  identity_linked_notification: { subject: "A sign-in method was added", heading: "A new sign-in method was linked", body: "A new sign-in method was linked to your account." },
  identity_unlinked_notification: { subject: "A sign-in method was removed", heading: "A sign-in method was removed", body: "A sign-in method was removed from your account." },
  mfa_factor_enrolled_notification: { subject: "Two-step verification turned on", heading: "Two-step verification added", body: "A two-step verification method was added to your account." },
  mfa_factor_unenrolled_notification: { subject: "Two-step verification removed", heading: "Two-step verification removed", body: "A two-step verification method was removed from your account." },
};

export function securityNoticeSubject(type: string) {
  return NOTICE_COPY[type]?.subject ?? "Security notice for your account";
}

export function SecurityNotice({ type, name }: { type: string; name?: string | null }) {
  const c = NOTICE_COPY[type] ?? { heading: "A change was made to your account", body: "A security setting on your account was just changed." };
  const base = siteBase();
  return (
    <EmailLayout preview={c.body} eyebrow="Security notice" heading={c.heading} tone="orange" footerNote="Security notices are sent for every important change to your account.">
      <Greeting name={name} />
      <P>{c.body}</P>
      <Note tone="gold">If this was you, there’s nothing else to do. If it wasn’t, reset your password straight away and contact us.</Note>
      <CTA href={`${base}/login`} color="orange">Review my account</CTA>
    </EmailLayout>
  );
}

/* =========================================================
   Enquiries
   ========================================================= */

export type EnquiryData = {
  companyName: string;
  subject: string;
  isBooking: boolean;
  departure?: string | null;
  travelDate?: string | null;
  travellers: number;
  name: string;
  email: string;
  phone?: string | null;
  message?: string | null;
};

/** To the company: a new lead. Reply-to is set to the traveller, so a reply goes straight to them. */
export function EnquiryToCompany({ e }: { e: EnquiryData }) {
  const base = siteBase();
  return (
    <EmailLayout preview={`${e.name} sent a ${e.isBooking ? "booking request" : "new enquiry"}: ${e.subject}`}
      eyebrow={e.isBooking ? "Booking request" : "New enquiry"} heading={`${e.name} wants to travel with you`} tone={e.isBooking ? "orange" : "teal"}
      footerNote={<>You’re receiving this because {e.companyName} is listed on Tour Companies in Kenya. Manage enquiries in your <Link href={`${base}/dashboard/company/enquiries`} style={{ color: brand.teal }}>dashboard</Link>.</>}>
      <P>Good news for <strong style={{ color: brand.ink }}>{e.companyName}</strong>: a traveller found you on Tour Companies in Kenya and sent the {e.isBooking ? "booking request" : "enquiry"} below.</P>
      <Details rows={[
        ["About", e.subject],
        ["Departure", e.departure],
        ["Preferred date", e.travelDate],
        ["Travellers", e.travellers],
        ["Name", e.name],
        ["Email", e.email],
        ["Phone", e.phone],
      ]} />
      {e.message && <Quote label="Their message">{e.message}</Quote>}
      <CTA href={`mailto:${encodeURIComponent(e.email)}?subject=${encodeURIComponent(`Re: ${e.subject}`)}`} color="orange">Reply to {e.name.split(" ")[0]}</CTA>
      <Note>Tip: travellers usually book with whoever replies first. Simply reply to this email: it goes straight to {e.name.split(" ")[0]}.</Note>
      <Muted>See all your leads and update their status in your <Link href={`${base}/dashboard/company/enquiries`} style={{ color: brand.teal, fontWeight: 700 }}>company dashboard</Link>.</Muted>
    </EmailLayout>
  );
}

/** To the traveller: a receipt, what happens next and safety tips. */
export function EnquiryReceipt({ e, companySlug, signedIn }: { e: EnquiryData; companySlug: string; signedIn: boolean }) {
  const base = siteBase();
  const first = e.name.split(" ")[0];
  return (
    <EmailLayout preview={`We sent your ${e.isBooking ? "booking request" : "enquiry"} to ${e.companyName}. Here’s what happens next.`}
      eyebrow={e.isBooking ? "Booking request sent" : "Enquiry sent"} heading={`Your request is on its way to ${e.companyName}`}
      footerNote="You’re receiving this because you sent an enquiry on Tour Companies in Kenya.">
      <Greeting name={first} />
      <P>Thanks for using Tour Companies in Kenya. We’ve passed your {e.isBooking ? "booking request" : "enquiry"} to <strong style={{ color: brand.ink }}>{e.companyName}</strong>. They’ll reply to you directly at <strong style={{ color: brand.ink }}>{e.email}</strong>.</P>
      <Details rows={[
        ["Company", e.companyName],
        ["About", e.subject],
        ["Departure", e.departure],
        ["Preferred date", e.travelDate],
        ["Travellers", e.travellers],
      ]} />
      {e.message && <Quote label="Your message">{e.message}</Quote>}
      <Steps title="What happens next" items={[
        `${e.companyName} reviews your request and replies by email or phone, usually within a day or two.`,
        "Ask any questions you have: itinerary, what’s included, accommodation and payment terms.",
        "When you’re happy, you book and pay the company directly. We never charge you a booking fee.",
      ]} />
      <Note tone="gold">Before you pay, ask for the company’s tourism licence and confirm it with the Tourism Regulatory Authority. A listing on our site is not proof of licensing.</Note>
      <CTA href={signedIn ? `${base}/dashboard/customer/enquiries` : `${base}/companies/${companySlug}`}>{signedIn ? "Track my enquiries" : `View ${e.companyName}`}</CTA>
      <Muted>Want more options? <Link href={`${base}/companies`} style={{ color: brand.teal, fontWeight: 700 }}>Compare other companies</Link> and send a few enquiries: it’s free.</Muted>
    </EmailLayout>
  );
}

/* =========================================================
   Business account updates
   ========================================================= */

export function CompanyStatusEmail({ name, companyName, slug, approved }: { name?: string | null; companyName: string; slug: string; approved: boolean }) {
  const base = siteBase();
  return approved ? (
    <EmailLayout preview={`${companyName} is now live on Tour Companies in Kenya.`} eyebrow="You’re live" heading={`${companyName} is now live`} tone="gold"
      footerNote="You’re receiving this because you manage this business on Tour Companies in Kenya.">
      <Greeting name={name} />
      <P>Great news: our team has approved your profile. <strong style={{ color: brand.ink }}>{companyName}</strong> now appears in search results, category pages and county pages, and travellers can send you enquiries for free.</P>
      <CTA href={`${base}/companies/${slug}`}>See my public profile</CTA>
      <Steps title="Get more enquiries" items={[
        "Add a logo, a cover photo and a strong description.",
        "List your tours with dates and prices, plus any hotels or vehicles.",
        "Reply to enquiries quickly: fast replies win more bookings.",
      ]} />
      <Note>Want to stand out? Get the blue Verified tick, a Gold or Platinum plan, or claim a top spot on the Top 100 board from your <Link href={`${base}/dashboard/company`} style={{ color: brand.tealDeep, fontWeight: 700 }}>dashboard</Link>.</Note>
    </EmailLayout>
  ) : (
    <EmailLayout preview={`An update on your listing for ${companyName}.`} eyebrow="Listing update" heading="Your profile needs a few changes"
      footerNote="You’re receiving this because you manage this business on Tour Companies in Kenya.">
      <Greeting name={name} />
      <P>Thanks for listing <strong style={{ color: brand.ink }}>{companyName}</strong>. Our team reviewed your profile and couldn’t approve it yet. This usually happens when contact details, the category or the description are missing or unclear.</P>
      <P>Update your profile and it goes back to our team for another look.</P>
      <CTA href={`${base}/dashboard/company/profile`} color="orange">Update my profile</CTA>
      <Muted>Questions? Just reply to this email and we’ll help.</Muted>
    </EmailLayout>
  );
}

export function PlanActivatedEmail({ name, companyName, plan, until }: { name?: string | null; companyName: string; plan: string; until?: string | null }) {
  const base = siteBase();
  return (
    <EmailLayout preview={`Your ${plan} plan for ${companyName} is active.`} eyebrow="Plan activated" heading={`Your ${plan} plan is active`} tone="gold"
      footerNote="You’re receiving this because you manage this business on Tour Companies in Kenya.">
      <Greeting name={name} />
      <P><strong style={{ color: brand.ink }}>{companyName}</strong> now enjoys every {plan} benefit: featured placement, your plan badge and priority in listings.</P>
      <Details rows={[["Business", companyName], ["Plan", plan], ["Active until", until ?? "No end date"]]} />
      <CTA href={`${base}/dashboard/company`}>Open my dashboard</CTA>
    </EmailLayout>
  );
}

export function VerificationEmail({ name, companyName, slug, approved, until, note }: { name?: string | null; companyName: string; slug: string; approved: boolean; until?: string | null; note?: string | null }) {
  const base = siteBase();
  return approved ? (
    <EmailLayout preview={`${companyName} now has the blue Verified tick.`} eyebrow="Verified" heading="You’re verified ✓" tone="gold"
      footerNote="You’re receiving this because you manage this business on Tour Companies in Kenya.">
      <Greeting name={name} />
      <P>Your documents checked out. <strong style={{ color: brand.ink }}>{companyName}</strong> now shows the blue Verified tick next to its name everywhere on the site, so travellers can book with confidence.</P>
      <Details rows={[["Business", companyName], ["Valid until", until]]} />
      <CTA href={`${base}/companies/${slug}`}>See my verified profile</CTA>
    </EmailLayout>
  ) : (
    <EmailLayout preview={`An update on the verification request for ${companyName}.`} eyebrow="Verification" heading="We couldn’t verify you yet"
      footerNote="You’re receiving this because you manage this business on Tour Companies in Kenya.">
      <Greeting name={name} />
      <P>Thanks for applying for the Verified tick for <strong style={{ color: brand.ink }}>{companyName}</strong>. We weren’t able to approve the request this time.</P>
      {note && <Quote label="Note from our team">{note}</Quote>}
      <CTA href={`${base}/dashboard/company/verification`} color="orange">Send a new request</CTA>
    </EmailLayout>
  );
}

export function BidConfirmedEmail({ name, companyName, board, amount, boardUrl }: { name?: string | null; companyName: string; board: string; amount: string; boardUrl: string }) {
  return (
    <EmailLayout preview={`Your ${amount} bid on the ${board} is confirmed.`} eyebrow="Top 100" heading="Your rank is confirmed 🏆" tone="gold"
      footerNote="You’re receiving this because you manage this business on Tour Companies in Kenya.">
      <Greeting name={name} />
      <P>Your payment is confirmed and your bid now counts on the board. <strong style={{ color: brand.ink }}>{companyName}</strong> appears as a Sponsored listing at the top of the matching pages for as long as you hold your place.</P>
      <Details rows={[["Business", companyName], ["Board", board], ["Amount", amount]]} />
      <CTA href={boardUrl}>See the board</CTA>
      <Muted>Other businesses can outbid you at any time. You can add to your total from the board to keep your place.</Muted>
    </EmailLayout>
  );
}

/* =========================================================
   Newsletter
   ========================================================= */

export function NewsletterWelcome({ unsubscribeUrl }: { unsubscribeUrl: string }) {
  const base = siteBase();
  return (
    <EmailLayout preview="Thanks for subscribing. Expect new tours, seasonal trips and destination ideas from across Kenya." eyebrow="You’re subscribed" heading="Karibu! Welcome to our travel list"
      footerNote={<>Don’t want these emails? <Link href={unsubscribeUrl} style={{ color: brand.muted, textDecoration: "underline" }}>Unsubscribe</Link> at any time.</>}>
      <P style={{ fontSize: 16, color: brand.ink, fontWeight: 700 }}>Thanks for subscribing!</P>
      <P>Every so often we’ll send you new tours, seasonal trips, destination guides and offers from Kenyan operators. No spam, and you can leave at any time.</P>
      <Steps title="Start exploring" items={[
        "Browse safari operators and travel agencies across all 47 counties.",
        "Compare packages side by side, with prices set by each company.",
        "Send free enquiries straight to the companies you like.",
      ]} />
      <CTA href={`${base}/packages`}>Explore tours</CTA>
      <Muted>Looking for inspiration? Read our <Link href={`${base}/blog`} style={{ color: brand.teal, fontWeight: 700 }}>travel guides</Link>.</Muted>
    </EmailLayout>
  );
}

/* =========================================================
   Contact form
   ========================================================= */

export type ContactData = { name: string; email: string; phone?: string | null; topicLabel: string; subject?: string | null; message: string };

export function ContactReceipt({ c }: { c: ContactData }) {
  const base = siteBase();
  return (
    <EmailLayout preview="We’ve received your message and will get back to you soon." eyebrow="Message received" heading="Thanks for getting in touch"
      footerNote="You’re receiving this because you sent a message through our contact form.">
      <Greeting name={c.name} />
      <P>We’ve received your message and our team will reply to <strong style={{ color: brand.ink }}>{c.email}</strong> as soon as we can.</P>
      <Details rows={[["Topic", c.topicLabel], ["Subject", c.subject]]} />
      <Quote label="Your message">{c.message}</Quote>
      <Note>Looking for prices or availability for a trip? Those come straight from the companies: send them an enquiry from their page.</Note>
      <CTA href={`${base}/companies`}>Find a company</CTA>
    </EmailLayout>
  );
}

export function ContactToStaff({ c }: { c: ContactData }) {
  const base = siteBase();
  return (
    <EmailLayout preview={`${c.name}: ${c.subject || c.topicLabel}`} eyebrow={c.topicLabel} heading={`New message from ${c.name}`} tone="orange"
      footerNote="Sent from the contact form on Tour Companies in Kenya.">
      <Details rows={[["Name", c.name], ["Email", c.email], ["Phone", c.phone], ["Topic", c.topicLabel], ["Subject", c.subject]]} />
      <Quote label="Message">{c.message}</Quote>
      <CTA href={`${base}/admin/messages`}>Open messages in admin</CTA>
      <Muted>Reply to this email to answer {c.name.split(" ")[0]} directly.</Muted>
    </EmailLayout>
  );
}

/* ---------- Shop ---------- */
export type ShopOrderEmailData = {
  reference: string; amount: number; channel: "paystack" | "whatsapp"; name: string; phone: string; email: string | null;
  delivery: string; notes: string | null; lines: { name: string; qty: number; unit: number }[];
};
const kshText = (n: number) => `KSh ${new Intl.NumberFormat("en-KE").format(n)}`;

/** To staff: a new shop order. */
export function ShopOrderToStaff({ o }: { o: ShopOrderEmailData }) {
  const base = siteBase();
  return (
    <EmailLayout preview={`${o.reference}: ${kshText(o.amount)} from ${o.name}`} eyebrow="Shop order" heading={`New order ${o.reference}`} tone="orange"
      footerNote="Sent from the shop on Tour Companies in Kenya.">
      <Details rows={[["Customer", o.name], ["Phone", `+${o.phone}`], ["Email", o.email], ["Delivery", o.delivery], ["Checkout", o.channel === "paystack" ? "Paystack (payment started)" : "WhatsApp"], ["Total", kshText(o.amount)]]} />
      <Quote label="Items">{o.lines.map((l) => `${l.qty} × ${l.name}: ${kshText(l.unit * l.qty)}`).join("\n")}</Quote>
      {o.notes ? <Quote label="Customer note">{o.notes}</Quote> : null}
      <CTA href={`${base}/admin/shop/orders`}>Open shop orders</CTA>
    </EmailLayout>
  );
}

/* =========================================================
   Sales: monthly leads report and renewal reminders
   ========================================================= */

export type LeadsReportData = {
  companyName: string; month: string; views: number; whatsappClicks: number; phoneClicks: number; enquiries: number;
  pageUrl: string; ctaUrl: string; ctaLabel: string; claimed: boolean; countyLine?: string | null; member: boolean;
};

export function LeadsReportEmail({ r }: { r: LeadsReportData }) {
  const leads = r.whatsappClicks + r.phoneClicks + r.enquiries;
  return (
    <EmailLayout preview={`${r.companyName} in ${r.month}: ${r.views} views and ${leads} contacts on Tour Companies in Kenya.`} eyebrow={`Your ${r.month} report`} heading={`${r.companyName} in ${r.month}`}
      footerNote="You’re receiving this because your business is listed on Tour Companies in Kenya. Reply STOP and we won’t send these reports again.">
      <P>Here’s what travellers did on your listing last month.</P>
      <Details rows={[["Profile and trip views", String(r.views)], ["WhatsApp clicks", String(r.whatsappClicks)], ["Phone clicks", String(r.phoneClicks)], ["Enquiries sent", String(r.enquiries)]]} />
      {r.countyLine && <P>{r.countyLine}</P>}
      <P>{r.claimed
        ? r.member ? "Keep your packages and departure dates up to date so travellers can book straight to your WhatsApp." : "Gold members appear first on county and category pages. Our first 100 paying members get Gold for a year at KSh 18,000."
        : "Your listing is live but unclaimed, so you can’t add prices, packages or group departure dates yet. Claiming is free and takes 2 minutes."}</P>
      <CTA href={r.ctaUrl}>{r.ctaLabel}</CTA>
      <Muted>See your public page: <Link href={r.pageUrl}>{r.pageUrl}</Link></Muted>
    </EmailLayout>
  );
}

export function RenewalReminderEmail({ name, companyName, plan, endsOn, days, payUrl, founding }: { name?: string | null; companyName: string; plan: string; endsOn: string; days: number; payUrl: string; founding: boolean }) {
  return (
    <EmailLayout preview={`Your ${plan} plan for ${companyName} ends on ${endsOn}.`} eyebrow="Plan renewal" heading={`Your ${plan} plan ends in ${days} days`} tone="orange"
      footerNote="You’re receiving this because you manage this business on Tour Companies in Kenya.">
      <Greeting name={name} />
      <P><strong style={{ color: brand.ink }}>{companyName}</strong> keeps its {plan} benefits until <strong style={{ color: brand.ink }}>{endsOn}</strong>. Renew before then to keep your badge, featured placement and ranking without a gap.{founding ? " As a Founding Member you renew at the same KSh 18,000 a year." : ""}</P>
      <Details rows={[["Business", companyName], ["Plan", plan], ["Ends on", endsOn]]} />
      <CTA href={payUrl} color="orange">Renew with M-Pesa or card</CTA>
      <Muted>Questions? Just reply to this email.</Muted>
    </EmailLayout>
  );
}
