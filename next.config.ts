import type { NextConfig } from "next";

// If a Content-Security-Policy is added later, iTunes artwork and 30s previews
// need img-src https://*.mzstatic.com and media-src https://*.itunes.apple.com
// https://audio-ssl.itunes.apple.com. No CSP is set today.
const nextConfig: NextConfig = {
  // Per-user wedding data is request-specific. Cache Components would force
  // every Supabase read behind a Suspense boundary without making it cacheable.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 85],
    deviceSizes: [640, 828, 1080, 1440, 1920, 2560],
    imageSizes: [256, 384, 640],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "54321",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "54321",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
