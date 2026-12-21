import type { NextConfig } from "next";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://*.mzstatic.com https://data.geopf.fr",
  "media-src 'self' https://*.itunes.apple.com https://audio-ssl.itunes.apple.com",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://data.geopf.fr",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/presentation": ["./src/content/presentation/index.html"],
  },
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
  async rewrites() {
    return [
      { source: "/dashboard/vault", destination: "/coffre-fort" },
      { source: "/dashboard/billing", destination: "/abonnement" },
      { source: "/dashboard/settings", destination: "/reglages" },
      { source: "/dashboard/messages", destination: "/messages" },
      { source: "/dashboard/weddings/:id", destination: "/mariage/:id" },
      { source: "/dashboard/weddings/:id/:path*", destination: "/mariage/:id/:path*" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
      },
    ];
  },
};

export default nextConfig;
