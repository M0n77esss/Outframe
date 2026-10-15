import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (Postgres embebido para desarrollo) carga WASM en tiempo de ejecución: no se empaqueta.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Las migraciones se leen del disco al arrancar PGlite.
  outputFileTracingIncludes: { "/**": ["./db/migrations/**/*"] },
  images: {
    formats: ["image/avif", "image/webp"],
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
