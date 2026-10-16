import type { NextConfig } from "next";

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
