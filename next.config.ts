import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [75],
    formats: ["image/avif", "image/webp"],
    localPatterns: [{ pathname: "/assets/**" }],
    // couples' photos, uploaded to Supabase Storage (public bucket, random paths)
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [
          new URL(
            `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/invitation-media/**`,
          ),
        ]
      : [],
  },
  turbopack: {
    rules: {
      // Only stylesheets that import Tailwind (the dashboards) go through its
      // loader. Guest and marketing CSS is plain CSS: it skips the extra Node
      // worker entirely, which also keeps the invitation fast to compile.
      "*.css": {
        condition: { content: /@import\s+["']tailwindcss["']/ },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // the WhatsApp request form became self-serve onboarding (?package= is kept)
    return [{ source: "/start", destination: "/new", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/assets/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
      { source: "/:path*", headers: securityHeaders },
    ];
  },
};

export default nextConfig;
