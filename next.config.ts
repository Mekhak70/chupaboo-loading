import type { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";

const withAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const storageHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : null;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizeCss: true,
  },
  images: {
    qualities: [75, 90],
    remotePatterns: [
      ...(storageHost ? [{
        protocol: "https" as const,
        hostname: storageHost,
        port: "",
        pathname: "/storage/v1/object/public/homepage-images/**",
      }] : []),
      {
        protocol: "https",
        hostname: "chupaboo.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "drive.google.com",
        port: "",
        pathname: "/uc/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/**",
      },
      
    ],
  },
  // Ավելացնել սա
  compiler: {
    // Remove `console.*` in production
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  // Կամ սա
  turbopack: { root: __dirname },
  outputFileTracingIncludes: {
    "/api/catalog-cake-view": ["./public/holiday-box.png", "./public/holiday-box-*.jpg", "./public/gift-cards/purple-puppy-print.png"],
  },
  outputFileTracingRoot: __dirname,
};
export default withAnalyzer(nextConfig);