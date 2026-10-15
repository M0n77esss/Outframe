import { expect, test, type Page } from "@playwright/test";

/** Recorre la página para disparar los reveals y animaciones con scroll. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
}

test.describe("/design-system", () => {
  test("carga con el titular, el logo accesible y todas las secciones", async ({ page }) => {
    await page.goto("/design-system");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("espacio");
    await expect(
      page.getByRole("img", { name: "Logo completo: figura, nombre y globo" }),
    ).toBeVisible();
    for (const id of [
      "logo",
      "color",
      "tipografia",
      "botones",
      "etiquetas",
      "tarjetas",
      "movimiento",
    ]) {
      await expect(page.locator(`h2#${id}`)).toBeAttached();
    }
  });

  test("no hay scroll horizontal", async ({ page }) => {
    await page.goto("/design-system");
    await scrollThrough(page);
    // Contra el ancho REAL de la pantalla: en el móvil, si algo se sale, el navegador aleja el zoom
    // y clientWidth crece con la página (así el desborde no se notaría).
    const width = page.viewportSize()!.width;
    const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - width;
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("los precios usan el formato colombiano", async ({ page }) => {
    await page.goto("/design-system");
    await expect(page.getByText("$ 459.900").first()).toBeAttached();
  });

  test("se navega con teclado: el primer tab lleva a 'Saltar al contenido'", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Solo con teclado físico");
    await page.goto("/design-system");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  });
});

test.describe("movimiento reducido", () => {
  test.use({ reducedMotion: "reduce" });

  test("no se oculta nada y la cinta no se mueve", async ({ page }) => {
    await page.goto("/design-system");
    await expect(page.locator("html")).not.toHaveClass(/motion-ok/);

    const hidden = await page.evaluate(
      () =>
        [...document.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-text]")].filter(
          (el) => {
            const cs = getComputedStyle(el);
            return cs.opacity !== "1" || cs.visibility === "hidden";
          },
        ).length,
    );
    expect(hidden).toBe(0);

    const animation = await page
      .locator('[aria-label="Marcas que vendemos"]')
      .locator("..")
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(animation).toBe("none");
  });
});

test.describe("capturas", () => {
  test("design-system a página completa", async ({ page }, info) => {
    await page.goto("/design-system");
    await page.evaluate(() => document.fonts.ready);
    await scrollThrough(page);
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `tests/screenshots/${info.project.name}-design-system.png`,
      fullPage: true,
    });
  });

  test("inicio provisional", async ({ page }, info) => {
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `tests/screenshots/${info.project.name}-inicio.png` });
  });
});
