import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page in a social feed depends on who is signed in, so the app uses
  // classic dynamic rendering rather than Cache Components.
  cacheComponents: false,
  experimental: {
    serverActions: {
      // Allow image uploads (4 MB) plus form overhead.
      bodySizeLimit: "5mb",
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
