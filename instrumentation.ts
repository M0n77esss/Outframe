/**
 * Se ejecuta una vez al arrancar el servidor. Sin DATABASE_URL (desarrollo / pruebas locales)
 * precalienta el Postgres embebido: aplica migraciones y seed antes de la primera petición,
 * así la primera búsqueda o filtro no espera ese arranque.
 */
export async function register() {
  // Producción con el modo de prueba encendido o sin secretos: el servidor no arranca.
  const { checkRuntimeConfig } = await import("./lib/security/env-check");
  checkRuntimeConfig();
  if (process.env.NEXT_RUNTIME === "nodejs" && !process.env.DATABASE_URL) {
    const { getDb } = await import("./db");
    await getDb();
  }
}
