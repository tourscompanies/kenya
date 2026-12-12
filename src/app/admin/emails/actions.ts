"use server";
import { redirect } from "next/navigation";
import { requirePerm, audit } from "@/lib/viewer";
import { emailCatalog } from "@/emails/catalog";
import { sendMail } from "@/lib/email";

/** Sends the chosen template, with sample data, to the signed-in admin only. */
export async function sendTestEmail(fd: FormData) {
  const v = await requirePerm("settings.manage");
  const t = String(fd.get("t") ?? "");
  const item = emailCatalog().find((i) => i.id === t);
  if (!item || !v.email) redirect("/admin/emails");
  const ok = await sendMail({ to: v.email, subject: `[Test] ${item.subject}`, react: item.render(), tag: "admin_test" });
  await audit("email.test", "emails", null, { template: t });
  redirect(`/admin/emails?t=${t}&${ok ? "sent=1" : `err=${encodeURIComponent("The test couldn’t be sent. Check the Resend key and sender address.")}`}`);
}
