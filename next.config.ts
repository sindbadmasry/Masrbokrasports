import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const supabase = new URL(supabaseUrl);
const isLocalSupabase = ["127.0.0.1", "localhost"].includes(supabase.hostname);

// In a GitHub Codespace the browser reaches the app through a forwarded https host;
// trust exactly that host (and nothing else) for Server Actions and dev assets.
const codespaceHost =
  process.env.CODESPACE_NAME && process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
    ? `${process.env.CODESPACE_NAME}-3000.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
    : null;

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Baseline CSP: blocks plugins, <base> hijacking, foreign form targets and framing by other sites.
  // Stored HTML is sanitized server-side, which is the primary XSS defence.
  { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'" },
];

// Static preview build (GitHub Pages): see scripts/build-static.mjs.
const staticPreview = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "") || undefined;

const nextConfig: NextConfig = {
  basePath,
  trailingSlash: staticPreview,
  // The site is CMS-driven: pages use ISR (`revalidate`) and are invalidated on-demand by admin actions.
  cacheComponents: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    qualities: [60, 75, 90],
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: supabase.protocol.replace(":", "") as "http" | "https",
        hostname: supabase.hostname,
        port: supabase.port,
        pathname: "/storage/v1/object/public/**",
      },
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
    unoptimized: staticPreview,
    dangerouslyAllowLocalIP: isLocalSupabase && process.env.NODE_ENV !== "production" ? true : undefined,
  },
  allowedDevOrigins: codespaceHost ? [codespaceHost] : undefined,
  experimental: {
    serverActions: { bodySizeLimit: "12mb", allowedOrigins: codespaceHost ? [codespaceHost] : undefined },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
