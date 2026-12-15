/**
 * Colour social logos from Coloured Icons (github.com/dheereshag/coloured-icons, MIT). Pinterest and
 * Tripadvisor come from the earlier set. Files live in /public/social.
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
