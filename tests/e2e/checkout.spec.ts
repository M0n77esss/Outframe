import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/**
 * Checkout y pagos (Fase 4) con el SIMULADOR de la pasarela (PAYMENTS_SIMULATOR=true): firma los
 * eventos igual que Wompi y los manda al webhook real /api/webhooks/wompi. El pedido solo cambia
 * de estado si el webhook verifica la firma.
 */
test.describe.configure({ timeout: 90_000 });

const KHAMRAH = "/producto/lattafa-khamrah-edp-100"; // $ 239.900
const HOODIE = "/producto/nike-tech-fleece-hoodie-negro"; // $ 459.900
/** Secreto de eventos del simulador (lib/payments/config.ts) cuando no hay llaves de Wompi. */
const SIM_EVENTS_SECRET = "test_events_simulador_local";

async function freshGuest(page: Page) {
  await page.goto("/envios");
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.evaluate(() => localStorage.clear());
  await page.request.delete("/api/sesion");
}

async function add(page: Page, path: string, size?: string) {
  await page.goto(path);
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  if (size)
    await page.getByRole("radio", { name: new RegExp(`^${size}\\b`) }).check({ force: true });
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("dialog", { name: /Tu carrito/ })).toBeVisible();
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
}

async function fillContactAndShipping(
  page: Page,
  municipality = { dep: "Antioquia", mun: "Medellín" },
) {
  await page.goto("/checkout");
  const step1 = page.getByTestId("paso-1");
  await step1.getByLabel("Correo").fill("laura.prueba@outspace.test");
  await step1.getByLabel("Nombre y apellido").fill("Laura Gómez");
  await step1.getByLabel("Celular").fill("3001234567");
  await step1.getByRole("button", { name: /Continuar al envío/ }).click();
  const step2 = page.getByTestId("paso-2");
  await step2.getByLabel("Departamento").selectOption({ label: municipality.dep });
  await step2.getByLabel("Municipio").selectOption({ label: municipality.mun });
  await step2.getByLabel("Dirección", { exact: true }).fill("Carrera 43A # 1-50, apto 802");
  await step2.getByLabel("Barrio").fill("El Poblado");
  await expect(page.getByTestId("envio-cotizado")).toContainText(/Medellín|Ciudades|Resto/);
  await step2.getByRole("button", { name: /Continuar al pago/ }).click();
}

/** Acepta términos, paga y llega a la página de la pasarela (simulador). */
async function goToGateway(page: Page) {
  const step3 = page.getByTestId("paso-3");
  await step3.getByLabel(/Acepto los términos y condiciones/).check();
  await step3.getByRole("button", { name: /^Pagar \$/ }).click();
  await page.waitForURL(/\/checkout\/simulador\?/);
  const url = new URL(page.url());
  return {
    reference: url.searchParams.get("reference")!,
    cents: Number(url.searchParams.get("amount-in-cents")),
    redirect: url.searchParams.get("redirect-url")!,
  };
}

function signedEvent(reference: string, cents: number, status: string, txId = `tx-${Date.now()}`) {
  const timestamp = Math.floor(Date.now() / 1000);
  const checksum = createHash("sha256")
    .update(`${txId}${status}${cents}${timestamp}${SIM_EVENTS_SECRET}`)
    .digest("hex")
    .toUpperCase();
  return {
    event: "transaction.updated",
    data: { transaction: { id: txId, amount_in_cents: cents, reference, currency: "COP", status } },
    environment: "test",
    signature: {
      properties: ["transaction.id", "transaction.status", "transaction.amount_in_cents"],
      checksum,
    },
    timestamp,
  };
}

test.describe("checkout", () => {
  test.beforeEach(async ({ page }) => {
    await freshGuest(page);
  });

  test("invitado paga con tarjeta: el pedido pasa a pagado por webhook y muestra puntos", async ({
    page,
  }) => {
    await add(page, KHAMRAH);
    await fillContactAndShipping(page);
    // 239.900 + envío Medellín 9.900 (por debajo del umbral de 250.000).
    await expect(page.getByTestId("envio-checkout")).toHaveText("$ 9.900");
    await expect(page.getByTestId("total-checkout")).toHaveText("$ 249.800");
    await expect(page.getByTestId("aviso-retracto")).toContainText("5 días hábiles");

    const gw = await goToGateway(page);
    expect(gw.reference).toMatch(/^OUT-\d{6}$/);
    expect(gw.cents).toBe(24_980_000);
    await page.getByRole("radio", { name: "Tarjeta" }).click();
    await page.getByRole("button", { name: "Aprobar" }).click();

    await page.waitForURL(/\/checkout\/resultado/);
    const result = page.getByTestId("resultado-pedido");
    await expect(result).toHaveAttribute("data-estado", "pagado");
    await expect(page.getByRole("heading", { name: /Pago\s*confirmado/ })).toBeVisible();
    await expect(page.getByTestId("total-resultado")).toHaveText("$ 249.800");
    await expect(page.getByTestId("crear-cuenta-puntos")).toContainText("239");
    // El carrito quedó vacío tras crear el pedido.
    await expect(
      page.getByRole("button", { name: "Carrito vacío", includeHidden: true }),
    ).toBeAttached();
  });

  for (const method of ["PSE", "Nequi"] as const) {
    test(`paga con ${method} y queda pagado`, async ({ page }) => {
      await add(page, KHAMRAH);
      await fillContactAndShipping(page);
      await goToGateway(page);
      await page.getByRole("radio", { name: method }).click();
      await page.getByRole("button", { name: "Aprobar" }).click();
      await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado");
    });
  }

  test("pago rechazado: no se cobra y se puede volver a intentar con el mismo carrito", async ({
    page,
  }) => {
    await add(page, KHAMRAH);
    await fillContactAndShipping(page);
    await goToGateway(page);
    await page.getByRole("button", { name: "Rechazar" }).click();
    await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "rechazado");
    await expect(page.getByRole("heading", { name: /no pasó/ })).toBeVisible();
    await page.getByRole("button", { name: /Volver a intentarlo/ }).click();
    await page.waitForURL(/\/checkout$/);
    await expect(page.getByTestId("resumen-checkout")).toContainText("Lattafa Khamrah");
  });

  test("pendiente (PSE): sigue esperando y la URL de vuelta no puede marcarlo como pagado", async ({
    page,
  }) => {
    await add(page, KHAMRAH);
    await fillContactAndShipping(page);
    const gw = await goToGateway(page);
    await page.getByRole("radio", { name: "PSE" }).click();
    await page.getByRole("button", { name: "Dejar pendiente" }).click();
    await expect(page.getByTestId("resultado-pedido")).toHaveAttribute(
      "data-estado",
      "pendiente_pago",
    );
    await expect(page.getByRole("heading", { name: /Esperando/ })).toBeVisible();

    // Alguien "fabrica" la vuelta de la pasarela: no cambia nada.
    await page.goto(`${gw.redirect}&id=tx-falsa&status=APPROVED`);
    await expect(page.getByTestId("resultado-pedido")).toHaveAttribute(
      "data-estado",
      "pendiente_pago",
    );

    // Cuando por fin llega el webhook verificado, sí cambia (la página se actualiza sola).
    const res = await page.request.post("/api/webhooks/wompi", {
      data: signedEvent(gw.reference, gw.cents, "APPROVED"),
    });
    expect(res.status()).toBe(200);
    await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado", {
      timeout: 15_000,
    });
  });

  test("webhook: firma inválida se rechaza, monto distinto no aplica y el evento repetido no hace nada", async ({
    page,
  }) => {
    await add(page, KHAMRAH);
    await fillContactAndShipping(page);
    const gw = await goToGateway(page);
    const status = async () =>
      (
        (await (
          await page.request.get(gw.redirect.replace("/checkout/resultado", "/api/pedidos/estado"))
        ).json()) as { status: string }
      ).status;

    // 1 · Firma inválida → 401, el pedido sigue pendiente.
    const forged = signedEvent(gw.reference, gw.cents, "APPROVED");
    forged.signature.checksum = "0".repeat(64);
    expect((await page.request.post("/api/webhooks/wompi", { data: forged })).status()).toBe(401);
    expect(await status()).toBe("pendiente_pago");

    // 2 · Firma válida pero otro monto → no se marca como pagado.
    const cheap = await page.request.post("/api/webhooks/wompi", {
      data: signedEvent(gw.reference, 100, "APPROVED"),
    });
    expect(((await cheap.json()) as { outcome: string }).outcome).toBe("monto_no_coincide");
    expect(await status()).toBe("pendiente_pago");

    // 3 · El evento correcto, enviado DOS veces: la primera aplica, la segunda se ignora.
    const event = signedEvent(gw.reference, gw.cents, "APPROVED", `tx-dup-${Date.now()}`);
    const first = await page.request.post("/api/webhooks/wompi", { data: event });
    const second = await page.request.post("/api/webhooks/wompi", { data: event });
    expect(((await first.json()) as { outcome: string }).outcome).toBe("aplicado");
    expect(second.status()).toBe(200);
    expect(((await second.json()) as { outcome: string }).outcome).toBe("repetido");
    expect(await status()).toBe("pagado");
  });

  test("envío gratis desde $ 250.000 y zona del resto del país", async ({ page }) => {
    await add(page, HOODIE, "M");
    await fillContactAndShipping(page, { dep: "Amazonas", mun: "Leticia" });
    await expect(page.getByTestId("paso-2")).toContainText("Resto del país");
    await expect(page.getByTestId("envio-checkout")).toHaveText("Gratis");
    await expect(page.getByTestId("total-checkout")).toHaveText("$ 459.900");
  });

  test("sin aceptar los términos no deja pagar", async ({ page }) => {
    await add(page, KHAMRAH);
    await fillContactAndShipping(page);
    await page
      .getByTestId("paso-3")
      .getByRole("button", { name: /^Pagar \$/ })
      .click();
    await expect(page.getByText("Acepta los términos y condiciones para pagar.")).toBeVisible();
    await expect(page).toHaveURL(/\/checkout$/);
  });
});

test.describe("checkout con cuenta", () => {
  // Registro + dirección + compra + envío + entrega: el flujo más largo de la suite.
  test.describe.configure({ timeout: 150_000 });
  test("usa la dirección guardada y el pedido aparece pagado en la cuenta", async ({
    page,
  }, info) => {
    const usuario = `checkout-${info.project.name}-${Date.now()}`;
    await freshGuest(page);
    const login = await page.request.post(`/api/sesion?usuario=${usuario}`);
    test.skip(login.status() === 404, "DEMO_AUTH desactivado");
    await page.goto("/entrar/listo?siguiente=%2Fcuenta%2Fdirecciones");
    await page.getByLabel("Nombre y apellido").fill("Laura Gómez");
    await page.getByLabel(/Acepto el tratamiento de mis datos/).check();
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await page.waitForURL(/\/cuenta\/direcciones/);
    const form = page.getByTestId("form-direccion");
    await form.getByLabel("Nombre de la dirección").fill("Casa");
    await form.getByLabel("Celular de quien recibe").fill("3001234567");
    await form.getByLabel("Departamento").selectOption({ label: "Bogotá, D. C." });
    await form.getByLabel("Barrio").fill("Chapinero");
    await form.getByLabel("Dirección", { exact: true }).fill("Calle 60 # 9-83");
    await form.getByRole("button", { name: "Guardar dirección" }).click();
    await expect(page.getByTestId("direcciones")).toBeVisible();

    await add(page, KHAMRAH);
    await page.goto("/checkout");
    const step1 = page.getByTestId("paso-1");
    await expect(step1.getByLabel("Nombre y apellido")).toHaveValue("Laura Gómez");
    await step1.getByLabel("Celular").fill("3001234567");
    await step1.getByRole("button", { name: /Continuar al envío/ }).click();
    // La dirección principal viene elegida: Bogotá = ciudades principales ($ 14.900).
    await expect(page.getByTestId("envio-checkout")).toHaveText("$ 14.900");
    await page
      .getByTestId("paso-2")
      .getByRole("button", { name: /Continuar al pago/ })
      .click();
    const gw = await goToGateway(page);
    await page.getByRole("button", { name: "Aprobar" }).click();
    await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado");
    await expect(page.getByTestId("crear-cuenta-puntos")).toHaveCount(0);

    await page.goto("/cuenta/pedidos");
    await expect(page.getByTestId("lista-pedidos")).toContainText(gw.reference);
    await expect(page.getByTestId("lista-pedidos")).toContainText("Pagado");

    // El equipo lo envía y lo entrega (herramienta de prueba = lo que hará el admin en la Fase 6).
    await page
      .getByTestId("lista-pedidos")
      .getByRole("link", { name: new RegExp(gw.reference) })
      .click();
    await page.getByRole("button", { name: /Marcar como enviado/ }).click();
    await expect(page.getByText("[ Guía de envío ]")).toBeVisible();
    await expect(page.getByTestId("seguimiento").locator('[aria-current="step"]')).toContainText(
      "En camino",
    );
    await page.getByRole("button", { name: /Marcar como entregado/ }).click();
    await expect(page.getByTestId("seguimiento").locator('[aria-current="step"]')).toContainText(
      "Entregado",
    );
  });
});

test.describe("capturas fase 4", () => {
  test("checkout por pasos, pasarela y confirmación", async ({ page }, info) => {
    const shot = async (name: string, fullPage = true) => {
      const overflow =
        (await page.evaluate(() => document.documentElement.scrollWidth)) -
        page.viewportSize()!.width;
      expect(overflow, `desborde horizontal en ${name}`).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: `tests/screenshots/f4-${info.project.name}-${name}.png`,
        fullPage,
      });
    };
    await freshGuest(page);
    await add(page, KHAMRAH);
    await add(page, HOODIE, "M");
    await page.goto("/checkout");
    await page.getByTestId("paso-1").getByLabel("Correo").fill("laura.prueba@outspace.test");
    await page.waitForTimeout(900);
    await shot("contacto");
    await page.getByTestId("paso-1").getByLabel("Nombre y apellido").fill("Laura Gómez");
    await page.getByTestId("paso-1").getByLabel("Celular").fill("3001234567");
    await page
      .getByTestId("paso-1")
      .getByRole("button", { name: /Continuar al envío/ })
      .click();
    const step2 = page.getByTestId("paso-2");
    await step2.getByLabel("Departamento").selectOption({ label: "Antioquia" });
    await step2.getByLabel("Municipio").selectOption({ label: "Envigado" });
    await step2.getByLabel("Dirección", { exact: true }).fill("Calle 30 Sur # 43A-10");
    await step2.getByLabel("Barrio").fill("Zúñiga");
    await expect(page.getByTestId("envio-cotizado")).toContainText("Medellín");
    await shot("envio");
    await step2.getByRole("button", { name: /Continuar al pago/ }).click();
    await page
      .getByTestId("paso-3")
      .getByLabel(/Acepto los términos/)
      .check();
    await shot("pago");
    await page
      .getByTestId("paso-3")
      .getByRole("button", { name: /^Pagar \$/ })
      .click();
    await page.waitForURL(/simulador/);
    await shot("pasarela", false);
    await page.getByRole("button", { name: "Aprobar" }).click();
    await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado");
    await page.waitForTimeout(1500);
    await shot("confirmacion");
  });
});
