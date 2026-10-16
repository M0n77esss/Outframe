import { expect, test } from "@playwright/test";

/**
 * Seguridad (Fase 8): cabeceras en todas las respuestas, la CSP no bloquea nada propio de la
 * tienda, las rutas validan sus parámetros y la salud responde.
 */
test("cabeceras de seguridad y CSP sin bloqueos en las páginas principales", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "escritorio", "Una vez basta");
  const violations: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && /Content Security Policy|Refused to/i.test(m.text()))
      violations.push(m.text());
  });
  for (const url of [
    "/",
    "/tienda",
    "/producto/nike-dunk-low-panda",
    "/club",
    "/checkout",
    "/entrar",
  ]) {
    const res = await page.goto(url);
    const h = res!.headers();
    expect(h["content-security-policy"], url).toContain("frame-ancestors 'none'");
    expect(h["strict-transport-security"], url).toContain("max-age=");
    expect(h["x-content-type-options"], url).toBe("nosniff");
    expect(h["x-frame-options"], url).toBe("DENY");
    expect(h["x-powered-by"], url).toBeUndefined();
    await page.waitForLoadState("networkidle");
  }
  expect(violations).toEqual([]);
});

test("las rutas rechazan parámetros raros con 400 y la salud responde", async ({
  request,
}, info) => {
  test.skip(info.project.name !== "escritorio", "Una vez basta");
  expect((await request.get("/api/pedidos/estado?pedido=1;drop table orders")).status()).toBe(400);
  expect((await request.get("/api/pedidos/reintentar?pedido=OUT-1")).status()).toBe(400);
  expect((await request.get("/api/carrito/sugerencias?productos=no-es-un-id")).status()).toBe(400);
  expect((await request.get(`/api/buscar?q=${"x".repeat(200)}`)).status()).toBe(400);
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toMatchObject({ ok: true, db: "ok" });
});
