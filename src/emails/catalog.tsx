import type { ReactElement } from "react";
import { siteBase } from "./layout";
import {
  AuthEmail, authSubject, BidConfirmedEmail, CompanyStatusEmail, EnquiryReceipt, EnquiryToCompany, NewsletterWelcome,
  ContactReceipt, ContactToStaff, PlanActivatedEmail, SecurityNotice, securityNoticeSubject, VerificationEmail, type EnquiryData,
} from "./templates";

/** Every email the site sends, with sample data, for the admin preview page. */
export type CatalogItem = { id: string; group: string; label: string; when: string; subject: string; render: () => ReactElement };

const sampleEnquiry: EnquiryData = {
  companyName: "Africa Safari Classics Ltd",
  subject: "3-Day Maasai Mara Safari",
  isBooking: false,
  departure: "18 – 20 January 2027",
  travelDate: "18 January 2027",
  travellers: 2,
  name: "Amina Hassan",
  email: "amina@example.com",
  phone: "+254 712 345 678",
  message: "Hello! We are a couple celebrating our anniversary. Could you share the itinerary and whether park fees are included?\n\nThank you.",
};

export function emailCatalog(): CatalogItem[] {
  const base = siteBase();
  const link = `${base}/auth/callback?sample=1`;
  return [
    { id: "auth-signup", group: "Account", label: "Confirm email (sign-up)", when: "Someone creates an account", subject: authSubject("signup"), render: () => <AuthEmail kind="signup" name="Amina Hassan" url={link} /> },
    { id: "auth-recovery", group: "Account", label: "Reset password", when: "Someone asks to reset their password", subject: authSubject("recovery"), render: () => <AuthEmail kind="recovery" name="Amina Hassan" url={link} /> },
    { id: "auth-magiclink", group: "Account", label: "Sign-in link", when: "Someone signs in with an email link", subject: authSubject("magiclink"), render: () => <AuthEmail kind="magiclink" name="Amina Hassan" url={link} /> },
    { id: "auth-invite", group: "Account", label: "Invitation", when: "Staff invite a user from Supabase", subject: authSubject("invite"), render: () => <AuthEmail kind="invite" url={link} /> },
    { id: "auth-email-change", group: "Account", label: "Confirm new email", when: "Someone changes their account email", subject: authSubject("email_change"), render: () => <AuthEmail kind="email_change" name="Amina Hassan" url={link} /> },
    { id: "auth-reauth", group: "Account", label: "Verification code", when: "A security check needs a one-time code", subject: authSubject("reauthentication"), render: () => <AuthEmail kind="reauthentication" name="Amina Hassan" url="" code="482913" /> },
    { id: "auth-password-changed", group: "Account", label: "Password changed notice", when: "A password is changed (if enabled in Supabase)", subject: securityNoticeSubject("password_changed_notification"), render: () => <SecurityNotice type="password_changed_notification" name="Amina Hassan" /> },
    { id: "enquiry-company", group: "Enquiries", label: "New enquiry (to company)", when: "A traveller sends an enquiry", subject: `New enquiry: ${sampleEnquiry.subject} · ${sampleEnquiry.name}`, render: () => <EnquiryToCompany e={sampleEnquiry} /> },
    { id: "booking-company", group: "Enquiries", label: "Booking request (to company)", when: "A traveller sends a booking request", subject: `Booking request: ${sampleEnquiry.subject} · ${sampleEnquiry.name}`, render: () => <EnquiryToCompany e={{ ...sampleEnquiry, isBooking: true, message: "Adults 2 · Youths 0 · Children 1\nExtras: Hot air balloon\nEstimated total: KSh 128,000" }} /> },
    { id: "enquiry-receipt", group: "Enquiries", label: "Enquiry receipt (to traveller)", when: "Right after a traveller sends an enquiry", subject: `We’ve sent your enquiry to ${sampleEnquiry.companyName}`, render: () => <EnquiryReceipt e={sampleEnquiry} companySlug="africa-safari-classics-ltd" signedIn /> },
    { id: "company-approved", group: "Businesses", label: "Listing approved", when: "Admin approves a company", subject: "Africa Safari Classics Ltd is now live on Tour Companies in Kenya", render: () => <CompanyStatusEmail name="Peter Mwangi" companyName="Africa Safari Classics Ltd" slug="africa-safari-classics-ltd" approved /> },
    { id: "company-rejected", group: "Businesses", label: "Listing needs changes", when: "Admin rejects a company", subject: "An update on your listing for Africa Safari Classics Ltd", render: () => <CompanyStatusEmail name="Peter Mwangi" companyName="Africa Safari Classics Ltd" slug="africa-safari-classics-ltd" approved={false} /> },
    { id: "plan-activated", group: "Businesses", label: "Plan activated", when: "Admin activates a Gold/Platinum plan", subject: "Your Platinum plan is active", render: () => <PlanActivatedEmail name="Peter Mwangi" companyName="Africa Safari Classics Ltd" plan="Platinum" until="12 December 2027" /> },
    { id: "verify-approved", group: "Businesses", label: "Verified tick approved", when: "Admin approves a verification", subject: "Africa Safari Classics Ltd is now verified", render: () => <VerificationEmail name="Peter Mwangi" companyName="Africa Safari Classics Ltd" slug="africa-safari-classics-ltd" approved until="12 December 2027" /> },
    { id: "verify-rejected", group: "Businesses", label: "Verification declined", when: "Admin rejects a verification", subject: "An update on your verification request", render: () => <VerificationEmail name="Peter Mwangi" companyName="Africa Safari Classics Ltd" slug="africa-safari-classics-ltd" approved={false} note="The business registration certificate was unreadable. Please upload a clearer copy." /> },
    { id: "bid-confirmed", group: "Businesses", label: "Top 100 rank confirmed", when: "Admin confirms a Top 100 payment", subject: "Your Top 100 rank on the Safari Operators board is confirmed", render: () => <BidConfirmedEmail name="Peter Mwangi" companyName="Africa Safari Classics Ltd" board="Safari Operators board" amount="KSh 5,000" boardUrl={`${base}/top-100-safari-operators`} /> },
    { id: "contact-receipt", group: "Contact", label: "Message received (to sender)", when: "Someone sends the contact form", subject: "We’ve received your message", render: () => <ContactReceipt c={{ name: "Amina Hassan", email: "amina@example.com", topicLabel: "Advertising", subject: "Homepage banner rates", message: "Hello, we would like to know your rates for a homepage banner in January." }} /> },
    { id: "contact-staff", group: "Contact", label: "New message (to your team)", when: "Someone sends the contact form (needs CONTACT_INBOX or EMAIL_REPLY_TO)", subject: "Contact form: Homepage banner rates · Amina Hassan", render: () => <ContactToStaff c={{ name: "Amina Hassan", email: "amina@example.com", phone: "+254 712 345 678", topicLabel: "Advertising", subject: "Homepage banner rates", message: "Hello, we would like to know your rates for a homepage banner in January." }} /> },
    { id: "newsletter-welcome", group: "Newsletter", label: "Newsletter welcome", when: "Someone subscribes to the newsletter", subject: "Karibu! You’re on the Tour Companies in Kenya list", render: () => <NewsletterWelcome unsubscribeUrl={`${base}/newsletter/unsubscribe?sample=1`} /> },
  ];
}
