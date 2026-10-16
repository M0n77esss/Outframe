import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./headers";

const directive = (csp: string, name: string) =>
  csp
    .split("; ")
    .find((d) => d.startsWith(`${name} `))
    ?.slice(name.length + 1)
    .split(" ") ?? [];

describe("cabeceras de seguridad", () => {
  const prod = contentSecurityPolicy({ isDev: false, supabaseUrl: "https://abc.supabase.co" });

  it("cierra lo peligroso", () => {
    expect(directive(prod, "object-src")).toEqual(["'none'"]);
    expect(directive(prod, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(prod, "frame-src")).toEqual(["'none'"]);
    expect(directive(prod, "base-uri")).toEqual(["'self'"]);
    expect(prod).toContain("upgrade-insecure-requests");
  });

  it("en http (local) no sube las peticiones a https", () => {
    expect(contentSecurityPolicy({ isDev: false, https: false })).not.toContain(
      "upgrade-insecure-requests",
    );
  });

  it("en producción no permite eval", () => {
    expect(directive(prod, "script-src")).not.toContain("'unsafe-eval'");
    expect(directive(contentSecurityPolicy({ isDev: true }), "script-src")).toContain(
      "'unsafe-eval'",
    );
  });

  it("deja pasar fotos de Supabase, analítica y formularios de las pasarelas", () => {
    expect(directive(prod, "img-src")).toContain("https://abc.supabase.co");
    expect(directive(prod, "script-src")).toContain("https://www.googletagmanager.com");
    expect(directive(prod, "form-action")).toContain("https://checkout.wompi.co");
  });

  it("incluye HSTS, nosniff y bloqueo de iframes", () => {
    const keys = Object.fromEntries(securityHeaders({ isDev: false }).map((h) => [h.key, h.value]));
    expect(keys["Strict-Transport-Security"]).toMatch(/max-age=\d{8}/);
    expect(keys["X-Content-Type-Options"]).toBe("nosniff");
    expect(keys["X-Frame-Options"]).toBe("DENY");
  });
});
