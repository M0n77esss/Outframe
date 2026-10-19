import type { NextConfig } from "next";
import { securityHeaders } from "./lib/security/headers";

/** Fotos subidas desde el admin a Supabase Storage (bucket público "productos"). */
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (Postgres embebido para desarrollo) carga WASM en tiempo de ejecución: no se empaqueta.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Las migraciones se leen del disco al arrancar PGlite.
  outputFileTracingIncludes: { "/**": ["./db/migrations/**/*"] },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  poweredByHeader: false,
  // La página "Autenticidad" pasó a llamarse "Calidad": los enlaces viejos siguen funcionando.
  async redirects() {
    return [{ source: "/autenticidad", destination: "/calidad", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({
          isDev: process.env.NODE_ENV === "development",
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
          https: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://"),
        }),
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
