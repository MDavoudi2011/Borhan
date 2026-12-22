import type { NextConfig } from "next";

function getSupabaseConnectSources(): string[] {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!rawUrl) return [];

  try {
    const url = new URL(rawUrl);
    const sources = [url.origin];
    if (url.protocol === "https:") {
      sources.push(`wss://${url.host}`);
    } else if (url.protocol === "http:") {
      sources.push(`ws://${url.host}`);
    }
    return sources;
  } catch {
    return [];
  }
}

function servesOverHttps(): boolean {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!siteUrl) return true;
  return !siteUrl.toLowerCase().startsWith("http://");
}

function buildContentSecurityPolicy(): string {
  const isProduction = process.env.NODE_ENV === "production";
  const enforceHttps = isProduction && servesOverHttps();
  const connectSources = [
    "'self'",
    "https://*.supabase.co",
    "wss://*.supabase.co",
    ...getSupabaseConnectSources(),
  ];
  if (!isProduction) {
    connectSources.push("ws://localhost:*", "wss://localhost:*");
  }

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${[...new Set(connectSources)].join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
  ];
  if (enforceHttps) {
    directives.push("upgrade-insecure-requests");
  }
  return directives.join("; ");
}

function buildSecurityHeaders(): { key: string; value: string }[] {
  const isProduction = process.env.NODE_ENV === "production";
  const headers = [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy() },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
  ];
  if (isProduction && servesOverHttps()) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }
  return headers;
}

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  redirects() {
    return [
      {
        source: "/forgot-password",
        destination: "/login?view=forgot",
        permanent: false,
      },
    ];
  },
  headers() {
    return [
      {
        source: "/(.*)",
        headers: buildSecurityHeaders(),
      },
    ];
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
