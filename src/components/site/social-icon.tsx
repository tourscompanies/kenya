/**
 * Colour social logos (from github.com/gauravghongde/social-icons; X and TikTok badges drawn to match from
 * Simple Icons, CC0). Files live in /public/social.
 */
export const SOCIAL_NETWORKS: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  x: "X",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  pinterest: "Pinterest",
  telegram: "Telegram",
  tripadvisor: "Tripadvisor",
};

export function SocialIcon({ network, size = 20, className }: { network: string; size?: number; className?: string }) {
  if (!SOCIAL_NETWORKS[network]) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small static SVG logo
    <img src={`/social/${network}.svg`} alt="" width={size} height={size} loading="lazy" className={className} style={{ width: size, height: size }} />
  );
}
