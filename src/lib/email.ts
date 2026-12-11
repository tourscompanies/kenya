import "server-only";
import { Resend } from "resend";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type EnquiryMail = {
  to: string;
  companyName: string;
  packageTitle?: string | null;
  departure?: string | null;
  name: string;
  email: string;
  phone?: string;
  travellers: number;
  travelDate?: string;
  message?: string;
  dashboardUrl: string;
};

/** Sends the enquiry to the company. Returns false (and never throws) when email is not configured or fails. */
export async function sendEnquiryEmail(m: EnquiryMail) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return false;
  const rows: [string, string | undefined | null][] = [
    ["Package", m.packageTitle],
    ["Departure", m.departure],
    ["Preferred date", m.travelDate],
    ["Travellers", String(m.travellers)],
    ["Name", m.name],
    ["Email", m.email],
    ["Phone", m.phone],
  ];
  const html = `<div style="font-family:Arial,sans-serif;color:#1a3027;max-width:560px">
  <h2 style="color:#0d9482;margin:0 0 12px">New enquiry for ${esc(m.companyName)}</h2>
  <table style="border-collapse:collapse;width:100%;font-size:14px">${rows
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:6px 0;color:#65716b;width:140px">${k}</td><td style="padding:6px 0"><strong>${esc(v!)}</strong></td></tr>`)
    .join("")}</table>
  ${m.message ? `<p style="white-space:pre-wrap;background:#f6f6ee;padding:12px;border-radius:8px;font-size:14px">${esc(m.message)}</p>` : ""}
  <p style="font-size:14px">Reply directly to this email to answer ${esc(m.name)}, or <a href="${m.dashboardUrl}" style="color:#0d9482">open your dashboard</a>.</p>
  <p style="font-size:12px;color:#65716b">Sent by Tour Companies Kenya.</p></div>`;
  try {
    const resend = new Resend(key);
    const { error } = await resend.emails.send({
      from,
      to: m.to,
      replyTo: m.email,
      subject: `New enquiry${m.packageTitle ? `: ${m.packageTitle}` : ""} — ${m.name}`,
      html,
    });
    return !error;
  } catch {
    return false;
  }
}
