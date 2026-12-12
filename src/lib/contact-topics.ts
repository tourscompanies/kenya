export const CONTACT_TOPICS = [
  ["general", "General question"],
  ["support", "Help using the website"],
  ["business", "Business listing or account"],
  ["advertising", "Advertising"],
  ["partnership", "Partnership proposal"],
  ["complaint", "Complaint or report"],
  ["privacy", "Privacy or data request"],
  ["billing", "Billing or refund"],
  ["copyright", "Copyright or content removal"],
] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number][0];
export const topicLabel = (t: string) => CONTACT_TOPICS.find(([k]) => k === t)?.[1] ?? "General question";
