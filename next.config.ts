import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rate card photos go through a server action; the default limit is 1 MB and we allow 2 MB files.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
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
