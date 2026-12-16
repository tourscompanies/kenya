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
    // Reuse pages visited in the last 30 s (dynamic) / 5 min (static) when moving around the dashboards.
    // Saving anything calls revalidatePath, which clears this cache, so edits still show at once.
    staleTimes: { dynamic: 30, static: 300 },
    // Keep encoder memory bounded on the shared application server.
    optimizePackageImports: ["@untitledui/icons"],
    imgOptConcurrency: 1,
    imgOptTimeoutInSeconds: 15,
  },
  images: {
    // Faster cold-cache encoding. Prebuilt AVIF hero files are still served directly.
    formats: ["image/webp"],
    qualities: [75],
    // Each size is encoded once, then served from cache for a month.
    minimumCacheTTL: 2678400,
    deviceSizes: [320, 480, 640, 750, 828, 1080, 1200, 1600, 1920, 2560],
    imageSizes: [32, 48, 64, 96, 128, 192, 256],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      // Viator partner tour photos (shown unoptimized, straight from Viator)
      { protocol: "https", hostname: "dynamic-media.tacdn.com" },
      { protocol: "https", hostname: "media.tacdn.com" },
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
      { source: "/company-assets/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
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
