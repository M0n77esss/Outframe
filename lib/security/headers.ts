/**
 * Cabeceras de seguridad de todo el sitio (next.config.ts → headers()).
 *
 * CSP SIN nonces, a propósito: los nonces obligan a renderizar cada página en el servidor y son
 * incompatibles con el prerenderizado parcial (PPR) que usa la tienda para cargar rápido (ver
 * node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md). Por eso los scripts
 * en línea de Next se permiten con 'unsafe-inline', y todo lo demás queda cerrado: solo los
 * dominios de la lista, sin <object>, sin <base> ajeno, sin iframes de terceros, sin que otro
 * sitio nos meta en un iframe y formularios solo hacia nosotros y las pasarelas.
 */
type Options = {
  isDev: boolean;
  supabaseUrl?: string;
  /** Solo si el sitio vive en https (en http://localhost subiría todo a https y se rompería). */
  https?: boolean;
};

export function contentSecurityPolicy({ isDev, supabaseUrl, https = true }: Options): string {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : null;
  const analytics = {
    script: [
      "https://www.googletagmanager.com",
      "https://connect.facebook.net",
      "https://analytics.tiktok.com",
    ],
    connect: [
      "https://*.google-analytics.com",
      "https://*.analytics.google.com",
      "https://www.googletagmanager.com",
      "https://www.facebook.com",
      "https://connect.facebook.net",
      "https://analytics.tiktok.com",
      "https://*.tiktok.com",
    ],
    img: [
      "https://*.google-analytics.com",
      "https://www.googletagmanager.com",
      "https://www.facebook.com",
      "https://*.tiktok.com",
    ],
  };
  const payments = [
    "https://checkout.wompi.co",
    "https://*.mercadopago.com",
    "https://*.mercadopago.com.co",
  ];

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'"] : []),
      ...analytics.script,
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...(supabase ? [supabase] : []), ...analytics.img],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      ...(supabase ? [supabase] : []),
      ...analytics.connect,
      ...(isDev ? ["ws:"] : []),
    ],
    "media-src": ["'self'"],
    "worker-src": ["'self'", "blob:"],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'", ...payments],
    "frame-ancestors": ["'none'"],
    "manifest-src": ["'self'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!isDev && https) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(opts: Options) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(opts) },
    // HTTPS siempre (2 años, subdominios). Vercel ya sirve todo por HTTPS.
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // La tarjeta del club usa el giroscopio; lo demás, apagado.
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(self), gyroscope=(self)",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
