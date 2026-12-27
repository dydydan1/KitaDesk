import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

// shortcut: Next.js needs inline scripts here, so injected ones aren't blocked; switch to nonces in proxy.ts
// if the app ever renders HTML that users wrote.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${process.env.NEXT_PUBLIC_SUPABASE_URL}`, // rate card photos
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        // Browsers ignore this over plain http, so it doesn't affect localhost.
        { key: "Strict-Transport-Security", value: "max-age=63072000" },
      ],
    },
  ],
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
