import { defineConfig, devices } from "@playwright/test";
import { CONSENT_COOKIE, COOKIE_POLICY_VERSION } from "./lib/analytics/consent";

const PORT = Number(process.env.PORT ?? 3100);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;

/** Las pruebas arrancan con las cookies ya decididas ("solo necesarias") para que el banner no tape
 * botones; la prueba del banner (analitica.spec.ts) empieza sin esta cookie. */
const DECIDED_CONSENT = {
  cookies: [
    {
      name: CONSENT_COOKIE,
      value: encodeURIComponent(
        JSON.stringify({
          v: COOKIE_POLICY_VERSION,
          analytics: false,
          marketing: false,
          at: "2026-10-16T00:00:00.000Z",
        }),
      ),
      domain: new URL(BASE_URL).hostname,
      path: "/",
      expires: -1,
      httpOnly: false,
      secure: false,
      sameSite: "Lax" as const,
    },
  ],
  origins: [],
};

/**
 * E2E y capturas visuales. Mobile first: el proyecto "movil" (390 px) es el de referencia.
 * Por defecto prueba el build de producción (next build + next start) para medir lo que se despliega.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results",
  fullyParallel: true,
  // Un solo servidor con Postgres embebido: más de 4 navegadores a la vez lo saturan.
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    locale: "es-CO",
    timezoneId: "America/Bogota",
    trace: "retain-on-failure",
    storageState: DECIDED_CONSENT,
  },
  projects: [
    {
      name: "movil",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "tablet",
      use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } },
    },
    {
      name: "escritorio",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "escritorio-xl",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run start -- --port ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
        // Pruebas reproducibles: Postgres embebido (no toca Supabase) y sesión de prueba activa.
        env: {
          DATABASE_URL: "",
          DEMO_AUTH: "true",
          PAYMENTS_SIMULATOR: "true",
          // Todas las pruebas salen del mismo IP: límites de intentos x100.
          RATE_LIMIT_FACTOR: "100",
          PAYMENT_PROVIDER: "wompi",
        },
      },
});
