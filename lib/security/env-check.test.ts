import { describe, expect, it, vi } from "vitest";
import { checkRuntimeConfig, productionConfigProblems } from "./env-check";

const ok = {
  VERCEL_ENV: "production",
  NEXT_PUBLIC_SITE_URL: "https://outspace.co",
  DATABASE_URL: "postgresql://x",
  NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  CRON_SECRET: "c".repeat(32),
  RATE_LIMIT_SALT: "sal",
  RESEND_API_KEY: "re_x",
  NEXT_PUBLIC_WOMPI_PUBLIC_KEY: "pub",
  WOMPI_PRIVATE_KEY: "prv",
  WOMPI_INTEGRITY_SECRET: "int",
  WOMPI_EVENTS_SECRET: "evt",
};

describe("configuración de producción", () => {
  it("una configuración completa pasa", () => {
    expect(productionConfigProblems(ok)).toEqual([]);
    expect(() => checkRuntimeConfig(ok)).not.toThrow();
  });

  it("los interruptores de prueba detienen producción", () => {
    expect(() => checkRuntimeConfig({ ...ok, DEMO_AUTH: "true" })).toThrow(/DEMO_AUTH/);
    expect(() => checkRuntimeConfig({ ...ok, PAYMENTS_SIMULATOR: "true" })).toThrow(
      /PAYMENTS_SIMULATOR/,
    );
  });

  it("faltan secretos o la dirección no es https", () => {
    const p = productionConfigProblems({
      ...ok,
      CRON_SECRET: "",
      NEXT_PUBLIC_SITE_URL: "http://outspace.co",
    });
    expect(p.join(" ")).toMatch(/CRON_SECRET/);
    expect(p.join(" ")).toMatch(/https/);
  });

  it("Mercado Pago pide sus propias llaves", () => {
    expect(productionConfigProblems({ ...ok, PAYMENT_PROVIDER: "mercadopago" }).join(" ")).toMatch(
      /MERCADOPAGO_ACCESS_TOKEN/,
    );
  });

  it("en staging solo avisa; en local no revisa", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() =>
      checkRuntimeConfig({ ...ok, VERCEL_ENV: "preview", DEMO_AUTH: "true" }),
    ).not.toThrow();
    expect(warn).toHaveBeenCalled();
    expect(() => checkRuntimeConfig({ DEMO_AUTH: "true" })).not.toThrow();
    warn.mockRestore();
  });
});
