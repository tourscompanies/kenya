import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "xqwlulocgjgqgvwotsrv.supabase.co";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      // Imported cover photos (Google Maps listings, Wikimedia Commons and a few business websites)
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
