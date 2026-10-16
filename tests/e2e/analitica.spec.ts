import { expect, test, type Page } from "@playwright/test";

/**
 * Banner de cookies y eventos de ecommerce. Sin permiso no se registra nada; con permiso se
 * registran view_item → add_to_cart → begin_checkout → purchase (este último solo cuando el
 * servidor confirma el pago). Los eventos quedan en window.outspaceEvents.
 */
test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const events = (page: Page) =>
  page.evaluate(() =>
    ((window as { outspaceEvents?: { name: string; value: number }[] }).outspaceEvents ?? []).map(
      (e) => e.name,
    ),
  );

test("sin permiso no se mide nada; con permiso se miden los eventos de compra", async ({
  page,
}) => {
  await page.goto("/producto/lattafa-khamrah-edp-100");
  const banner = page.getByTestId("banner-cookies");
  await expect(banner).toBeVisible();
  // "Solo necesarias" tiene el mismo peso que "Aceptar todas".
  await banner.getByRole("button", { name: "Solo necesarias" }).click();
  await expect(banner).toBeHidden();
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  expect(await events(page)).toEqual([]);
  await page.keyboard.press("Escape");

  // Se cambia la elección desde el footer y se acepta todo.
  await page.reload();
  await expect(banner).toBeHidden();
  await page.getByRole("button", { name: "Preferencias de cookies" }).click();
  await expect(banner).toBeVisible();
  await banner.getByLabel(/Analítica/).check();
  await banner.getByLabel(/Publicidad/).check();
  await banner.getByRole("button", { name: "Guardar mi elección" }).click();
  await expect.poll(() => events(page)).toContain("view_item");

  await page.goto("/checkout");
  await expect.poll(() => events(page)).toContain("begin_checkout");
  const s1 = page.getByTestId("paso-1");
  await s1.getByLabel("Correo").fill("analitica@outspace.test");
  await s1.getByLabel("Nombre y apellido").fill("Sara Ríos");
  await s1.getByLabel("Celular").fill("3001234567");
  await s1.getByRole("button", { name: /Continuar al envío/ }).click();
  const s2 = page.getByTestId("paso-2");
  await s2.getByLabel("Departamento").selectOption({ label: "Antioquia" });
  await s2.getByLabel("Municipio").selectOption({ label: "Medellín" });
  await s2.getByLabel("Dirección", { exact: true }).fill("Calle 10 # 40-20");
  await s2.getByLabel("Barrio").fill("Laureles");
  await s2.getByRole("button", { name: /Continuar al pago/ }).click();
  await page
    .getByTestId("paso-3")
    .getByLabel(/Acepto los términos/)
    .check();
  await page
    .getByTestId("paso-3")
    .getByRole("button", { name: /^Pagar \$/ })
    .click();
  await page.waitForURL(/simulador/);
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado");
  await expect.poll(() => events(page)).toContain("purchase");
  const purchase = await page.evaluate(() =>
    (
      window as { outspaceEvents?: { name: string; value: number; transaction_id?: string }[] }
    ).outspaceEvents!.find((e) => e.name === "purchase"),
  );
  expect(purchase?.transaction_id).toMatch(/^OUT-\d{6}$/);
  expect(purchase?.value).toBeGreaterThan(0);

  // Recargar el resultado no duplica la compra.
  await page.reload();
  await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado");
  await page.waitForTimeout(500);
  expect(await events(page)).not.toContain("purchase");
});

test("la política de cookies y las páginas legales avisan que son plantillas", async ({ page }) => {
  for (const url of [
    "/politica-de-cookies",
    "/terminos-y-condiciones",
    "/tratamiento-de-datos",
    "/cambios-y-devoluciones",
    "/envios",
  ]) {
    await page.goto(url);
    await expect(page.getByTestId("aviso-legal")).toContainText("Plantilla para revisar");
  }
  await page.goto("/cambios-y-devoluciones");
  await expect(page.locator("main")).toContainText("Reversión del pago");
});

test.describe("capturas fase 7", () => {
  test("banner, preferencias, legal y WhatsApp", async ({ page }, info) => {
    test.skip(
      !["movil", "escritorio-xl"].includes(info.project.name),
      "Capturas en móvil y escritorio",
    );
    const shot = async (name: string, fullPage = false) => {
      const overflow =
        (await page.evaluate(() => document.documentElement.scrollWidth)) -
        page.viewportSize()!.width;
      expect(overflow, `desborde horizontal en ${name}`).toBeLessThanOrEqual(0);
      await page.waitForLoadState("networkidle");
      await page.screenshot({
        path: `tests/screenshots/f7-${info.project.name}-${name}.png`,
        fullPage,
      });
    };
    await page.goto("/");
    await expect(page.getByTestId("banner-cookies")).toBeVisible();
    await page.waitForTimeout(1500);
    await shot("banner-cookies");
    await page.getByRole("button", { name: "Elegir cuáles" }).click();
    await shot("preferencias-cookies");
    await page.getByRole("button", { name: "Guardar mi elección" }).click();

    await page.goto("/producto/nike-dunk-low-panda");
    await expect(page.getByTestId("whatsapp-flotante")).toBeVisible();
    await page.waitForTimeout(1500);
    await shot("producto-whatsapp");

    await page.goto("/cambios-y-devoluciones");
    await page.waitForTimeout(1000);
    await page.getByTestId("aviso-legal").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await shot("legal");
    await page.goto("/politica-de-cookies");
    await page.waitForTimeout(1000);
    await shot("politica-cookies", true);
  });
});
