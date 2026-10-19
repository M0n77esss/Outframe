import { expect, test, type Page } from "@playwright/test";

async function noHorizontalScroll(page: Page) {
  // Contra el ancho REAL de la pantalla: en el móvil, si algo se sale, el navegador aleja el zoom
  // y clientWidth crece con la página (así el desborde no se notaría).
  const width = page.viewportSize()!.width;
  const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - width;
  expect(overflow).toBeLessThanOrEqual(0);
}

async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo(0, 0);
  });
}

test.describe("recorrido de compra", () => {
  test("home → catálogo → filtrar por marca → producto", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sal de tu espacio");
    await noHorizontalScroll(page);

    await page.getByRole("link", { name: "Ver la tienda" }).click();
    await expect(page).toHaveURL(/\/tienda$/);
    await expect(page.getByRole("status").filter({ hasText: "productos" })).toBeVisible();

    // Por debajo de 1024 px los filtros van en la hoja inferior; desde ahí, en el panel lateral.
    if ((page.viewportSize()?.width ?? 0) < 1024) {
      await page.getByRole("button", { name: /Filtrar/ }).click();
      await page.getByRole("dialog").getByText("Jordan", { exact: true }).click();
      await expect(page).toHaveURL(/marca=jordan/);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: /Ver \d+ producto/ })
        .click();
    } else {
      await page
        .getByRole("complementary", { name: "Filtros" })
        .getByText("Jordan", { exact: true })
        .click();
      await expect(page).toHaveURL(/marca=jordan/);
    }
    await expect(page.getByRole("button", { name: "Quitar filtro Jordan" })).toBeVisible();
    const cards = page.getByRole("region", { name: "Productos" }).getByRole("article");
    await expect(cards.first()).toContainText("Jordan");
    await noHorizontalScroll(page);

    await cards.first().getByRole("link").click();
    await expect(page).toHaveURL(/\/producto\//);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Jordan");
    await noHorizontalScroll(page);
  });

  test("los filtros se leen de la URL al entrar directo", async ({ page }) => {
    await page.goto("/perfumes/arabes?concentracion=edt&orden=precio-asc");
    await expect(page.getByRole("status").filter({ hasText: "producto" })).toHaveText("1 producto");
    await expect(page.getByRole("combobox", { name: "Ordenar productos" })).toHaveValue(
      "precio-asc",
    );
  });

  test("producto con tallas: agotadas deshabilitadas y guía de tallas", async ({ page }) => {
    await page.goto("/producto/nike-dunk-low-panda");
    const agotada = page.getByRole("radio", { name: /36.*agotada/ });
    await expect(agotada).toBeDisabled();
    await page.getByRole("radio", { name: /^39/ }).check({ force: true });
    await page.getByRole("button", { name: "Guía de tallas" }).click();
    await expect(page.getByRole("dialog", { name: "Guía de tallas" })).toBeVisible();
  });

  test("perfume: pirámide olfativa y datos estructurados en COP", async ({ page }) => {
    await page.goto("/producto/lattafa-khamrah-edp-100");
    await expect(page.getByRole("heading", { name: "Ámbar especiado" })).toBeVisible();
    await expect(page.getByText("Canela · Nuez moscada · Bergamota")).toBeAttached();
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(ld ?? "{}");
    expect(data["@type"]).toBe("Product");
    expect(data.offers.priceCurrency).toBe("COP");
    expect(data.offers.price).toBe(239900);
  });

  test("búsqueda instantánea con sugerencias", async ({ page }) => {
    await page.goto("/tienda");
    await page.getByRole("button", { name: "Buscar productos" }).click();
    await page.getByRole("textbox", { name: "¿Qué buscas?" }).fill("khamrah");
    await expect(page.getByRole("dialog").getByRole("link", { name: /Khamrah/ })).toBeVisible();
    await page.getByRole("textbox", { name: "¿Qué buscas?" }).press("Enter");
    await expect(page).toHaveURL(/\/buscar\?q=khamrah/);
    await expect(page.getByRole("status").filter({ hasText: "producto" })).toHaveText("1 producto");
  });

  test("los borradores no se ven (página 404 con noindex)", async ({ page }) => {
    // Con streaming, Next 16 mantiene el 200 pero pinta la 404 y añade noindex (ver docs de not-found).
    await page.goto("/producto/nike-air-max-plus-borrador");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Te saliste");
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  });
});

test.describe("páginas y SEO", () => {
  for (const path of [
    "/calidad",
    "/envios",
    "/cambios-y-devoluciones",
    "/contacto",
    "/preguntas-frecuentes",
  ]) {
    test(`${path} responde con su titular`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await noHorizontalScroll(page);
    });
  }

  test("sitemap y robots", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/producto/lattafa-khamrah-edp-100");
    expect(sitemap).not.toContain("borrador");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Sitemap:");
  });
});

test.describe("capturas fase 1", () => {
  for (const [name, path] of [
    ["home", "/"],
    ["catalogo", "/tienda"],
    ["catalogo-filtrado", "/sneakers?marca=nike,jordan&orden=precio-asc"],
    ["producto", "/producto/air-jordan-1-mid-university-blue"],
    ["perfume", "/producto/lattafa-khamrah-edp-100"],
    ["perfumes-arabes", "/perfumes/arabes"],
    ["calidad", "/calidad"],
  ] as const) {
    test(name, async ({ page }, info) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await scrollThrough(page);
      await page.waitForTimeout(1200);
      await page.screenshot({
        path: `tests/screenshots/f1-${info.project.name}-${name}.png`,
        fullPage: true,
      });
    });
  }
});

test("/autenticidad redirige a /calidad", async ({ page }) => {
  const res = await page.goto("/autenticidad");
  expect(new URL(page.url()).pathname).toBe("/calidad");
  expect(res?.status()).toBe(200);
});
