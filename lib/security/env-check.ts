/**
 * Revisión de la configuración al arrancar. En PRODUCCIÓN (VERCEL_ENV=production) un problema
 * detiene el servidor: es mejor un despliegue fallido que una tienda abierta con el modo de
 * prueba encendido o sin secretos. En staging/preview solo avisa.
 */
type Env = Record<string, string | undefined>;

export function productionConfigProblems(env: Env): string[] {
  const problems: string[] = [];
  const need = (key: string, why: string) => {
    if (!env[key]?.trim()) problems.push(`Falta ${key}: ${why}.`);
  };

  // Interruptores de prueba: jamás en producción.
  if (env.DEMO_AUTH === "true")
    problems.push("DEMO_AUTH=true: permite entrar sin contraseña (y como admin).");
  if (env.PAYMENTS_SIMULATOR === "true")
    problems.push("PAYMENTS_SIMULATOR=true: el simulador de pagos no va en producción.");
  if (env.RATE_LIMIT_FACTOR && env.RATE_LIMIT_FACTOR !== "1")
    problems.push("RATE_LIMIT_FACTOR distinto de 1: los límites de intentos quedan relajados.");

  need("DATABASE_URL", "sin ella se usaría la base temporal en memoria");
  need("NEXT_PUBLIC_SUPABASE_URL", "cuentas y fotos");
  need("NEXT_PUBLIC_SUPABASE_ANON_KEY", "cuentas");
  need("SUPABASE_SERVICE_ROLE_KEY", "subir fotos desde el admin");
  need("CRON_SECRET", "las tareas diarias (club y reservas) no correrían");
  need("RATE_LIMIT_SALT", "protege los hashes de IP y correos");
  need("RESEND_API_KEY", "sin ella los correos de pedidos no salen");
  if (env.CRON_SECRET && env.CRON_SECRET.length < 24)
    problems.push("CRON_SECRET muy corto (mínimo 24 caracteres).");

  const site = env.NEXT_PUBLIC_SITE_URL ?? "";
  if (!site.startsWith("https://"))
    problems.push("NEXT_PUBLIC_SITE_URL debe ser la dirección https de la tienda.");

  const provider = env.PAYMENT_PROVIDER === "mercadopago" ? "mercadopago" : "wompi";
  if (provider === "wompi") {
    for (const k of [
      "NEXT_PUBLIC_WOMPI_PUBLIC_KEY",
      "WOMPI_PRIVATE_KEY",
      "WOMPI_INTEGRITY_SECRET",
      "WOMPI_EVENTS_SECRET",
    ])
      need(k, "pagos con Wompi");
  } else {
    for (const k of ["MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_WEBHOOK_SECRET"])
      need(k, "pagos con Mercado Pago");
  }
  return problems;
}

export function checkRuntimeConfig(env: Env = process.env) {
  const stage = env.VERCEL_ENV;
  if (stage !== "production" && stage !== "preview") return;
  const problems = productionConfigProblems(env);
  if (!problems.length) return;
  const text = `Configuración de ${stage === "production" ? "PRODUCCIÓN" : "staging"} con problemas:\n- ${problems.join("\n- ")}`;
  if (stage === "production") throw new Error(text);
  console.warn(`[config] ${text}`);
}
