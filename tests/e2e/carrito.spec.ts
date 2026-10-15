import { expect, test, type Page } from "@playwright/test";

/**
 * Carrito (Fase 2). Requiere DEMO_AUTH=true en el servidor para las pruebas con sesión.
 * El criterio clave: el total que muestra el carrito SIEMPRE es el que calcula el servidor.
 */

const HOODIE = "/producto/nike-tech-fleece-hoodie-negro";
const KHAMRAH = "/producto/lattafa-khamrah-edp-100";

type Stored = {
  state: {
    lines: {
      variantId: string;
      quantity: number;
      savedForLater?: boolean;
      seenPriceCop?: number;
    }[];
    couponCode: string | null;
    sampleVariantId: string | null;
  };
};

async function stored(page: Page): Promise<Stored["state"]> {
  const raw = await page.evaluate(() => localStorage.getItem("outspace-carrito"));
  return (
    (JSON.parse(raw ?? "{}") as Stored).state ?? {
      lines: [],
      couponCode: null,
      sampleVariantId: null,
    }
  );
}

/** Total que calcula el servidor para lo que el navegador tiene guardado. */
async function serverTotal(page: Page): Promise<string> {
  const state = await stored(page);
  const res = await page.request.post("/api/carrito", { data: state });
  const priced = (await res.json()) as { totalCop: number };
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(priced.totalCop);
}

async function expectTotalMatchesServer(page: Page) {
  const total = page.getByTestId("total-carrito").first();
  await expect(total).toBeVisible();
  // Espera a que no haya cotizaciones pendientes y compara con lo que calcula el servidor.
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await expect(total).toHaveText(await serverTotal(page));
}

/** Deja el navegador como invitado nuevo: espera a que el carrito cargue, limpia y recarga. */
async function resetGuest(page: Page) {
  const settled = page.locator('[data-cart-ready="true"]');
  await page.goto("/envios");
  await settled.waitFor({ state: "attached" });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await settled.waitFor({ state: "attached" });
}

async function addSize(page: Page, path: string, size?: string) {
  await page.goto(path);
  // Espera a que el carrito cargue (si se hace clic antes de hidratar, el botón no responde).
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  if (size)
    await page.getByRole("radio", { name: new RegExp(`^${size}\\b`) }).check({ force: true });
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("dialog", { name: /Tu carrito/ })).toBeVisible();
}

test.describe("carrito de invitado", () => {
  test.beforeEach(async ({ page }) => {
    await resetGuest(page);
  });

  test("añadir abre el panel, el contador rebota y el total es el del servidor", async ({
    page,
  }) => {
    await addSize(page, HOODIE, "M");
    const drawer = page.getByRole("dialog", { name: /Tu carrito/ });
    await expect(drawer.getByTestId("linea-carrito")).toHaveCount(1);
    await expect(drawer.getByText("Nike Tech Fleece Hoodie")).toBeVisible();
    // Con el panel abierto, el resto de la página queda oculto a la accesibilidad (diálogo modal).
    await expect(
      page.getByRole("button", { name: /Carrito, 1 producto/, includeHidden: true }),
    ).toBeAttached();
    await expectTotalMatchesServer(page);
  });

  test("sin talla elegida no añade y lo explica", async ({ page }) => {
    await page.goto(HOODIE);
    await page.getByRole("button", { name: "Añadir al carrito" }).click();
    await expect(page.getByText("Elige tu talla primero.")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("cambiar cantidad y talla recalcula en el servidor", async ({ page }) => {
    await addSize(page, HOODIE, "M");
    const drawer = page.getByRole("dialog", { name: /Tu carrito/ });
    await drawer.getByRole("button", { name: "Añadir una unidad" }).click();
    await expect(drawer.getByRole("group", { name: /Cantidad/ })).toContainText("2");
    await expectTotalMatchesServer(page);
    await expect(page.getByTestId("total-carrito").first()).toHaveText(/919\.800/);

    await drawer.getByRole("combobox", { name: /Talla/ }).selectOption({ label: "L" });
    await expect(drawer.getByRole("combobox", { name: /Talla/ })).toHaveValue(/.+/);
    await expect.poll(async () => (await stored(page)).lines.length).toBe(1);
    await expectTotalMatchesServer(page);
  });

  test("quitar con deshacer y guardar para después", async ({ page }) => {
    await addSize(page, HOODIE, "M");
    const drawer = page.getByRole("dialog", { name: /Tu carrito/ });
    await drawer.getByRole("button", { name: "Quitar", exact: true }).first().click();
    await expect(page.getByText(/Quitaste/)).toBeVisible();
    await page.getByRole("button", { name: "Deshacer" }).click();
    await expect(drawer.getByTestId("linea-carrito")).toHaveCount(1);

    await drawer.getByRole("button", { name: "Guardar para después" }).click();
    await expect(drawer.getByText(/Guardado para después \(1\)/)).toBeVisible();
    await expect(drawer.getByTestId("linea-carrito")).toHaveCount(0);
    await drawer.getByRole("button", { name: "Mover al carrito" }).click();
    await expect(drawer.getByTestId("linea-carrito")).toHaveCount(1);
  });

  test("sobrevive a recargar la página", async ({ page }) => {
    await addSize(page, KHAMRAH);
    await page.reload();
    await expect(page.getByRole("button", { name: /Carrito, 1 producto/ })).toBeVisible();
    await page.goto("/carrito");
    await expect(page.getByTestId("linea-carrito")).toHaveCount(1);
    await expectTotalMatchesServer(page);
  });

  test("cupón válido descuenta; inválido explica por qué", async ({ page }) => {
    await addSize(page, KHAMRAH);
    await page.goto("/carrito");
    await page.getByLabel("¿Tienes un cupón?").fill("NOEXISTE");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText(/Ese cupón no existe/).first()).toBeVisible();
    await page.getByLabel("¿Tienes un cupón?").fill("bienvenida10");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText("10 % de descuento")).toBeVisible();
    await expect(page.getByText(/Descuento \(BIENVENIDA10\)/)).toBeVisible();
    await expectTotalMatchesServer(page);
    await expect(page.getByTestId("total-carrito")).toHaveText(/215\.910/);
    const overflow =
      (await page.evaluate(() => document.documentElement.scrollWidth)) -
      page.viewportSize()!.width;
    expect(overflow, "desborde horizontal en /carrito").toBeLessThanOrEqual(0);
  });

  test("barra de envío gratis y puntos Outspace", async ({ page }) => {
    await addSize(page, KHAMRAH);
    await page.goto("/carrito");
    await expect(page.getByText(/Te faltan\s+\$\s10\.100\s+para el envío gratis/)).toBeVisible();
    await expect(page.getByText(/239 puntos Outspace/)).toBeVisible();
  });

  test("el checkout revalida y avisa si el precio cambió", async ({ page }) => {
    await addSize(page, KHAMRAH);
    // Simula que el cliente vio otro precio (p. ej. la pestaña estaba abierta de ayer).
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("outspace-carrito")!);
      data.state.lines[0].seenPriceCop = 199900;
      localStorage.setItem("outspace-carrito", JSON.stringify(data));
    });
    await page.goto("/checkout");
    await expect(page.getByTestId("avisos-checkout")).toContainText("cambió de precio");
    // Como invitado puede pagar igual (al final se le ofrece crear la cuenta: ver checkout.spec.ts).
    await expect(page.getByText(/También puedes comprar como invitado/)).toBeVisible();
    const overflow =
      (await page.evaluate(() => document.documentElement.scrollWidth)) -
      page.viewportSize()!.width;
    expect(overflow, "desborde horizontal en /checkout").toBeLessThanOrEqual(0);
    await expect(page.getByTestId("total-checkout")).toHaveText(await serverTotal(page));
  });

  test("carrito vacío con salida a lo más vendido", async ({ page }) => {
    await page.goto("/carrito");
    await expect(page.getByText("Tu carrito está vacío.")).toBeVisible();
    await expect(page.getByRole("link", { name: /Ver lo más vendido/ })).toHaveAttribute(
      "href",
      "/tienda?orden=mas-pedido",
    );
  });
});

test.describe("carrito con sesión", () => {
  // Flujo largo (dos sesiones y varias recargas): más margen con la suite completa en paralelo.
  test.describe.configure({ timeout: 90_000 });
  test("al iniciar sesión fusiona sin duplicar y sobrevive a recargar", async ({ page }, info) => {
    // Un cliente de prueba propio por ejecución (DEMO_AUTH): las pruebas en paralelo no se pisan.
    const usuario = `carrito-${info.project.name}-${Date.now()}`;
    // 1 · La cuenta guarda un perfume.
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    const login = await page.request.post(`/api/sesion?usuario=${usuario}`);
    test.skip(login.status() === 404, "DEMO_AUTH desactivado en este servidor");
    await page.goto(KHAMRAH);
    const saved = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/carrito") &&
        r.request().method() === "POST" &&
        r.request().postData()?.includes("variantId") === true,
    );
    await page.getByRole("button", { name: "Añadir al carrito" }).click();
    await expect(page.getByRole("dialog", { name: /Tu carrito/ })).toBeVisible();
    await saved; // el carrito quedó guardado en la cuenta antes de salir
    await page.request.delete("/api/sesion");

    // 2 · Como invitado (navegador limpio) añade el mismo perfume y una hoodie.
    await resetGuest(page);
    await addSize(page, KHAMRAH);
    await addSize(page, HOODIE, "M");
    await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });

    // 3 · Entra: el perfume no se duplica (suma 2) y la hoodie se conserva.
    await page.request.post(`/api/sesion?usuario=${usuario}`);
    await page.goto("/entrar/listo?siguiente=%2Fcarrito");
    await page.waitForURL(/\/(carrito|cuenta\/bienvenida)/);
    await page.goto("/carrito");
    await expect(page.getByTestId("linea-carrito")).toHaveCount(2);
    await expect(page.getByRole("group", { name: /Cantidad de Lattafa Khamrah/ })).toContainText(
      "2",
    );
    await expectTotalMatchesServer(page);

    // 4 · Recargar no vuelve a sumar (el carrito de la cuenta manda).
    await page.reload();
    await expect(page.getByTestId("linea-carrito")).toHaveCount(2);
    await expect(page.getByRole("group", { name: /Cantidad de Lattafa Khamrah/ })).toContainText(
      "2",
    );

    // 5 · En otro navegador (sin localStorage) con la misma sesión aparece el mismo carrito.
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByTestId("linea-carrito")).toHaveCount(2);
  });
});

test.describe("capturas fase 2", () => {
  test.describe.configure({ timeout: 90_000 });
  test("carrito: panel, página, vacío y checkout", async ({ page }, info) => {
    const shot = (name: string, fullPage = false) =>
      page.screenshot({ path: `tests/screenshots/f2-${info.project.name}-${name}.png`, fullPage });
    await resetGuest(page);
    await page.goto("/carrito");
    await expect(page.getByText("Tu carrito está vacío.")).toBeVisible();
    await page.waitForTimeout(800);
    await shot("vacio");

    await addSize(page, HOODIE, "M");
    await addSize(page, "/producto/air-jordan-1-mid-university-blue", "42");
    await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
    await page.waitForTimeout(900);
    await shot("panel");

    await page.goto("/carrito");
    await page.getByLabel("¿Tienes un cupón?").fill("BIENVENIDA10");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText("10 % de descuento")).toBeVisible();
    await page.getByRole("radio").first().check();
    await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
    await page.waitForTimeout(800);
    await shot("pagina", true);

    await page.goto("/checkout");
    await expect(page.getByTestId("total-checkout")).toBeVisible();
    await page.waitForTimeout(600);
    await shot("checkout", true);
  });
});
