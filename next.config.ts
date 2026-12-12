import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "xqwlulocgjgqgvwotsrv.supabase.co";

// A new id for every build. When a visitor's open tab belongs to an older build, Next.js does a full page
// load instead of asking the new server for old files (which was causing "Application error" after deploys).
const deploymentId = process.env.DEPLOYMENT_ID || `b${Date.now().toString(36)}`;

const nextConfig: NextConfig = {
  output: "standalone",
  deploymentId,
  poweredByHeader: false,
  experimental: {
    // AVIF conversion is the heaviest work the server does: convert one image at a time so memory stays flat
    // on a small server, and allow up to 15 seconds for a large photo while the server is busy.
    optimizePackageImports: ["@untitledui/icons"],
    imgOptConcurrency: 1,
    imgOptTimeoutInSeconds: 15,
  },
  images: {
    // Browsers that support it get AVIF (about half the size of WebP at the same visual quality), the rest WebP.
    // Quality 75 is Next's scale: for AVIF it becomes 47, which looks the same as the original to the eye.
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    // Each size is encoded once, then served from cache for a month.
    minimumCacheTTL: 2678400,
    deviceSizes: [640, 750, 828, 1080, 1200, 1600, 1920, 2560],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      // External company images are rendered unoptimized because directory sources span many domains.
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "www.cialaresort.com" },
      { protocol: "https", hostname: "demo.enkoroksafaricamp.com" },
      { protocol: "https", hostname: "digital.ihg.com" },
      // Logos from the Kenya Association of Air Operators member directory (until copied into our storage)
      { protocol: "https", hostname: "kaao.co.ke", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" },
    ],
  },
  async headers() {
    return [
      // Hero photos and avatars never change under the same name: let browsers keep them for a year
      { source: "/hero/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/avatars/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      // The icon sprite is requested with a version (?v=…) that changes whenever it changes
      { source: "/icons.svg", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Logos, flags, social badges and the footer artwork rarely change
      { source: "/:dir(brand|flags|social)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      { source: "/kenya-tourism-footer.svg", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
