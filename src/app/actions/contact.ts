"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_TOPICS } from "@/lib/contact-topics";
import { sendContactEmails } from "@/lib/email";

export type ContactState = { ok?: boolean; error?: string; fields?: Record<string, string> } | undefined;

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.email("Enter a valid email address.").max(200),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  topic: z.enum(CONTACT_TOPICS.map(([k]) => k) as [string, ...string[]]),
  subject: z.string().trim().max(200).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Your message is a bit short. Please add a few more details.").max(5000, "Please keep your message under 5,000 characters."),
});

// Simple per-instance rate limit: 4 messages per IP per 10 minutes.
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 4;
}

export async function sendContactMessage(_: ContactState, fd: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(["name", "email", "phone", "topic", "subject", "message"].map((k) => [k, String(fd.get(k) ?? "")]));
  if (fd.get("website")) return { ok: true }; // honeypot: bots fill this hidden field
  const parsed = schema.safeParse({ ...raw, email: raw.email.trim().toLowerCase() });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again.", fields: raw };
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (limited(ip)) return { error: "You’ve sent several messages in a short time. Please wait a few minutes and try again.", fields: raw };

  const d = parsed.data;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("contact_messages").insert({
    name: d.name, email: d.email, phone: d.phone || null, topic: d.topic, subject: d.subject || null, message: d.message, user_id: user?.id ?? null,
  });
  if (error) return { error: "We couldn’t send your message. Please try again.", fields: raw };
  await sendContactEmails({ name: d.name, email: d.email, phone: d.phone || null, topic: d.topic, subject: d.subject || null, message: d.message });
  return { ok: true };
}
