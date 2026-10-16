import { expect, test, type Page, type TestInfo } from "@playwright/test";

/**
 * Outspace Club (Fase 5) de punta a punta: compra → puntos pendientes → entrega + 5 días hábiles
 * (simulados) → disponibles → canje en otra compra sin pasar del 30 %. Usa el cliente de prueba
 * (DEMO_AUTH) y el simulador de la pasarela (PAYMENTS_SIMULATOR).
 */
test.describe.configure({ timeout: 150_000 });

const KHAMRAH = "/producto/lattafa-khamrah-edp-100"; // $ 239.900

function uniqueUser(info: TestInfo, name: string) {
  return `${name}-${info.project.name}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`;
}

async function signUp(page: Page, usuario: string) {
  await page.goto("/envios");
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.evaluate(() => localStorage.clear());
  const login = await page.request.post(`/api/sesion?usuario=${usuario}`);
  test.skip(login.status() === 404, "DEMO_AUTH desactivado");
  await page.goto("/entrar/listo?siguiente=%2Fcuenta%2Fclub");
  await page.waitForURL(/\/cuenta\/bienvenida/);
  await page.getByLabel("Nombre y apellido").fill("Laura Gómez");
  await page.getByLabel(/Acepto el tratamiento de mis datos/).check();
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await page.waitForURL(/\/cuenta\/club/);
}

async function buyKhamrah(page: Page, usePoints: "no" | "max") {
  await page.goto(KHAMRAH);
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("dialog", { name: /Tu carrito/ })).toBeVisible();
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.goto("/checkout");
  const step1 = page.getByTestId("paso-1");
  await step1.getByLabel("Celular").fill("3001234567");
  await step1.getByRole("button", { name: /Continuar al envío/ }).click();
  const step2 = page.getByTestId("paso-2");
  if (await step2.getByTestId("direccion-nueva").count()) {
    await step2.getByLabel("Departamento").selectOption({ label: "Antioquia" });
    await step2.getByLabel("Municipio").selectOption({ label: "Medellín" });
    await step2.getByLabel("Dirección", { exact: true }).fill("Carrera 43A # 1-50");
    await step2.getByLabel("Barrio").fill("El Poblado");
    await step2.getByLabel(/Guardar esta dirección/).check();
  }
  await expect(page.getByTestId("envio-checkout")).not.toHaveText("Con tu dirección");
  await step2.getByRole("button", { name: /Continuar al pago/ }).click();
  const step3 = page.getByTestId("paso-3");
  if (usePoints === "max") {
    await step3.getByRole("button", { name: "Usar el máximo" }).click();
    await expect(page.getByTestId("descuento-puntos")).toBeVisible();
  }
  await step3.getByLabel(/Acepto los términos y condiciones/).check();
  await step3.getByRole("button", { name: /^Pagar \$/ }).click();
  await page.waitForURL(/\/checkout\/simulador/);
  const reference = new URL(page.url()).searchParams.get("reference")!;
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado");
  return reference;
}

test("Club: pendientes → entrega + 5 días hábiles → disponibles → canje sin pasar del 30 %", async ({
  page,
}, info) => {
  await signUp(page, uniqueUser(info, "club"));
  // Bono de bienvenida y número de socio.
  await expect(page.getByTestId("puntos-disponibles")).toHaveText("100");
  await expect(page.getByTestId("numero-socio")).toHaveText(/^OUT-\d{4}-\d{4}$/);

  // 1 · Compra: 239 puntos quedan PENDIENTES.
  const first = await buyKhamrah(page, "no");
  await page.goto("/cuenta/club");
  await expect(page.getByTestId("puntos-pendientes")).toHaveText("239");
  await expect(page.getByTestId("puntos-disponibles")).toHaveText("100");

  // 2 · Se envía y se entrega; al pasar 5 días hábiles (simulados) quedan DISPONIBLES.
  await page.goto(`/cuenta/pedidos/${first}`);
  await page.getByRole("button", { name: /Marcar como enviado/ }).click();
  await expect(page.getByText("[ Guía de envío ]")).toBeVisible();
  await page.getByRole("button", { name: /Marcar como entregado/ }).click();
  await expect(page.getByTestId("seguimiento").locator('[aria-current="step"]')).toContainText(
    "Entregado",
  );
  await page.goto("/cuenta/club");
  await page.getByRole("button", { name: /Simular entrega \+ 5 días hábiles/ }).click();
  await expect(page.getByTestId("puntos-disponibles")).toHaveText("339");
  await expect(page.getByTestId("puntos-pendientes")).toHaveText("0");

  // 3 · Con 10.339 puntos, el canje en otra compra se limita al 30 %: 7.197 puntos = −$ 71.970.
  await page.getByRole("button", { name: /Sumar 10.000 puntos de prueba/ }).click();
  await expect(page.getByTestId("puntos-disponibles")).toHaveText("10.339");
  await buyKhamrah(page, "max");
  await page.goto("/cuenta/club");
  await expect(page.getByTestId("puntos-disponibles")).toHaveText("3.142");
  await expect(page.getByTestId("movimientos-club")).toContainText("Canje en un pedido");
});

test("el deslizador muestra el máximo del 30 % y el total del servidor", async ({ page }, info) => {
  await signUp(page, uniqueUser(info, "deslizador"));
  await page.getByRole("button", { name: /Sumar 10.000 puntos de prueba/ }).click();
  await expect(page.getByTestId("puntos-disponibles")).toHaveText("10.100");
  await page.goto(KHAMRAH);
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.goto("/checkout");
  await page.getByTestId("paso-1").getByLabel("Celular").fill("3001234567");
  await page
    .getByTestId("paso-1")
    .getByRole("button", { name: /Continuar al envío/ })
    .click();
  const step2 = page.getByTestId("paso-2");
  await step2.getByLabel("Departamento").selectOption({ label: "Antioquia" });
  await step2.getByLabel("Municipio").selectOption({ label: "Medellín" });
  await step2.getByLabel("Dirección", { exact: true }).fill("Carrera 43A # 1-50");
  await step2.getByLabel("Barrio").fill("El Poblado");
  await step2.getByRole("button", { name: /Continuar al pago/ }).click();
  const slider = page.getByTestId("canje-puntos");
  await expect(slider).toContainText("máx. 7.197 (30 %)");
  await slider.getByRole("button", { name: "Usar el máximo" }).click();
  await expect(page.getByTestId("valor-canje")).toContainText("7.197");
  await expect(page.getByTestId("descuento-puntos")).toHaveText("−$ 71.970");
  // 239.900 − 71.970 + envío Medellín 9.900.
  await expect(page.getByTestId("total-checkout")).toHaveText("$ 177.830");
  // Solo gana puntos por lo pagado en dinero: (239.900 − 71.970) / 1.000 = 167.
  await expect(page.getByTestId("puntos-a-ganar")).toContainText("167");
});

test.describe("capturas fase 5", () => {
  test("tarjeta: anverso, reverso y página del club", async ({ page }, info) => {
    test.skip(
      !["movil", "escritorio-xl"].includes(info.project.name),
      "Capturas en móvil y escritorio",
    );
    const shot = async (name: string, fullPage = false) => {
      const overflow =
        (await page.evaluate(() => document.documentElement.scrollWidth)) -
        page.viewportSize()!.width;
      expect(overflow, `desborde horizontal en ${name}`).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: `tests/screenshots/f5-${info.project.name}-${name}.png`,
        fullPage,
      });
    };
    await signUp(page, uniqueUser(info, "capturas"));
    await page.getByRole("button", { name: /Sumar 10.000 puntos de prueba/ }).click();
    await expect(page.getByTestId("puntos-disponibles")).toHaveText("10.100");
    await page.waitForTimeout(1600);
    await page.getByTestId("tarjeta-club").scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await shot("tarjeta-anverso");
    await page.getByRole("button", { name: /Ver beneficios/ }).click();
    await page.waitForTimeout(900);
    await shot("tarjeta-reverso");
    await page.getByRole("button", { name: "Ver anverso" }).click();
    await page.waitForTimeout(800);
    await shot("cuenta-club", true);
    await page.goto("/club");
    await page.waitForTimeout(1200);
    await shot("club");
    // Mitad del recorrido de los niveles.
    await page.evaluate(() =>
      window.scrollTo(
        0,
        document.querySelector('[data-testid="niveles-club"]')!.getBoundingClientRect().top +
          window.scrollY +
          window.innerHeight * 1.2,
      ),
    );
    await page.waitForTimeout(1500);
    await shot("club-niveles");
  });
});
