import path from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

/**
 * Panel de administración (Fase 6). Admin de prueba = cliente de prueba con clave "admin…"
 * (DEMO_AUTH=true). Criterio: subir un producto nuevo con fotos y tallas y verlo publicado en la
 * tienda sin tocar código.
 */
test.describe.configure({ timeout: 150_000 });

const FOTOS = [
  path.join(process.cwd(), "public/productos/adidas-campus-00s-1.webp"),
  path.join(process.cwd(), "public/productos/adidas-campus-00s-2.webp"),
];

function key(info: TestInfo, name: string) {
  return `${name}-${info.project.name}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`;
}

async function loginAdmin(page: Page, info: TestInfo) {
  await page.goto("/envios");
  const res = await page.request.post(`/api/sesion?usuario=${key(info, "admin")}`);
  test.skip(res.status() === 404, "DEMO_AUTH desactivado");
}

test("sin sesión /admin lleva a entrar; un cliente normal no ve el panel", async ({
  page,
}, info) => {
  await page.goto("/admin/productos");
  await expect(page).toHaveURL(/\/entrar\?siguiente=%2Fadmin%2Fproductos/);
  await page.request.post(`/api/sesion?usuario=${key(info, "cliente")}`);
  const res = await page.goto("/admin");
  await expect(page.getByText(/Te saliste del mapa/)).toBeVisible();
  expect([200, 404]).toContain(res?.status());
  const csv = await page.request.get("/admin/exportar/clientes");
  expect(csv.status()).toBe(403);
});

test("crear un producto con fotos y tallas y verlo publicado en la tienda", async ({
  page,
}, info) => {
  await loginAdmin(page, info);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
  await page.getByRole("link", { name: "Productos" }).first().click();
  await page.getByRole("link", { name: "+ Nuevo producto" }).click();

  const stamp = Date.now().toString(36).toUpperCase();
  const name = `Adidas Campus Prueba ${stamp}`;
  await page.getByLabel("Nombre").fill(name);
  const slug = await page.getByLabel("Enlace (slug)").inputValue();
  expect(slug).toBe(`adidas-campus-prueba-${stamp.toLowerCase()}`);
  await page.getByLabel("Marca").selectOption({ label: "Adidas" });
  await page.getByLabel("Categoría").selectOption({ label: "Sneakers" });
  await page
    .getByLabel("Descripción")
    .fill("Ante suave, suela de goma y el perfil bajo de siempre. Producto de prueba del admin.");
  await page.getByLabel("Precio", { exact: true }).fill("459900");

  // Publicar sin fotos no se deja.
  await page.getByLabel("Publicado").check();
  await page.getByRole("button", { name: "Guardar producto" }).click();
  await expect(page.getByTestId("mensaje-producto")).toContainText("Revisa los campos");

  // Fotos (se optimizan a WebP en el servidor) y tallas en lote.
  await page.getByTestId("subir-fotos").setInputFiles(FOTOS);
  await expect(page.getByTestId("fotos-producto").getByRole("listitem")).toHaveCount(2, {
    timeout: 30_000,
  });
  await page.getByLabel("Tallas (separadas por coma)").fill("40, 41, 42");
  await page.getByLabel("Color", { exact: true }).fill("Verde");
  await page.getByLabel("Stock c/u").fill("4");
  await page.getByRole("button", { name: "Agregar tallas" }).click();
  await expect(page.getByTestId("variantes").locator("tbody tr")).toHaveCount(3);

  await page.getByRole("button", { name: "Guardar producto" }).click();
  await expect(page.getByTestId("mensaje-producto")).toContainText("publicado", {
    timeout: 20_000,
  });
  await page.waitForURL(/\/admin\/productos\/[0-9a-f-]{36}/);

  // En la tienda: ficha con su foto y sus tallas, y se puede añadir al carrito.
  await page.goto(`/producto/${slug}`);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  for (const size of ["40", "41", "42"]) {
    await expect(page.getByRole("radio", { name: new RegExp(`^${size}\\b`) })).toBeAttached();
  }
  await expect(page.locator("main img").first()).toBeVisible();
  // Y aparece en el buscador del catálogo.
  const search = await page.request.get(
    `/api/buscar?q=${encodeURIComponent(`Campus Prueba ${stamp}`)}`,
  );
  expect(await search.text()).toContain(slug);

  // Editar el precio también se ve al instante.
  await page.goBack();
  await page.goto("/admin/productos?q=" + encodeURIComponent(stamp));
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await page.getByLabel("Precio", { exact: true }).fill("399900");
  await page.getByRole("button", { name: "Guardar producto" }).click();
  await expect(page.getByTestId("mensaje-producto")).toContainText("publicado");
  // Con mucha carga, una regeneración que empezó antes de guardar puede servir la versión vieja
  // una vez; la siguiente visita ya trae el precio nuevo.
  await expect(async () => {
    await page.goto(`/producto/${slug}`);
    await expect(page.locator("main")).toContainText("399.900", { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
});

test("pedidos: el equipo prepara y envía con guía; nunca marca pagado a mano", async ({
  page,
}, info) => {
  // Compra de un invitado (simulador de pago).
  await page.goto("/producto/lattafa-khamrah-edp-100");
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.goto("/checkout");
  const s1 = page.getByTestId("paso-1");
  await s1.getByLabel("Correo").fill("cliente.admin@outspace.test");
  await s1.getByLabel("Nombre y apellido").fill("Carlos Pérez");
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
  const number = new URL(page.url()).searchParams.get("reference")!;
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByTestId("resultado-pedido")).toHaveAttribute("data-estado", "pagado");

  await loginAdmin(page, info);
  await page.goto(`/admin/pedidos?q=${number}`);
  await page.getByRole("link", { name: number }).click();
  const estado = page.getByLabel("Nuevo estado");
  // "Pagado" no está entre las opciones manuales.
  await expect(estado.locator("option", { hasText: /^Pagado$/ })).toHaveCount(0);
  await estado.selectOption({ label: "Preparando" });
  await page.getByRole("button", { name: "Actualizar estado" }).click();
  await expect(page.getByText("Estado actualizado")).toBeVisible();
  await page.getByLabel("Nuevo estado").selectOption({ label: "En camino" });
  await page.getByLabel("Número de guía").fill("2034567890");
  await page.getByRole("button", { name: "Actualizar estado" }).click();
  await expect(page.getByTestId("historial-admin")).toContainText("Salió con Servientrega");
  await expect(page.getByText("2034567890")).toBeVisible();

  // Orden de despacho para imprimir.
  await page.goto(`/admin/pedidos/${number}/despacho`);
  await expect(page.getByTestId("orden-despacho")).toContainText("Laureles");

  // Exportar CSV.
  const csv = await page.request.get(`/admin/exportar/pedidos?q=${number}`);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain(number);
});

test("cupones, envíos y reglas del club se editan desde el admin", async ({ page }, info) => {
  await loginAdmin(page, info);
  const code = `PRUEBA${Date.now().toString(36).toUpperCase()}`.slice(0, 20);
  await page.goto("/admin/cupones");
  const form = page.getByTestId("cupon-nuevo");
  await form.getByLabel("Código").fill(code);
  await form.getByLabel("Descuento (%)").fill("15");
  await form.getByRole("button", { name: "Crear cupón" }).click();
  await expect(page.getByTestId("lista-cupones")).toContainText(code);
  // El cupón funciona en el carrito.
  const quote = await page.request.post("/api/carrito", { data: { lines: [], couponCode: code } });
  expect(quote.ok()).toBeTruthy();

  await page.goto("/admin/envios");
  await expect(page.getByLabel(/Gratis desde/)).toHaveValue(/\d+/);
  await page.goto("/admin/club");
  await expect(page.getByLabel("Canje máximo (% de los productos)")).toHaveValue("30");
});

test.describe("capturas fase 6", () => {
  test("resumen, productos, formulario y pedido", async ({ page }, info) => {
    test.skip(
      !["movil", "escritorio-xl"].includes(info.project.name),
      "Capturas en móvil y escritorio",
    );
    const shot = async (name: string, fullPage = true) => {
      await page.waitForLoadState("networkidle"); // fotos cargadas antes de capturar
      const overflow =
        (await page.evaluate(() => document.documentElement.scrollWidth)) -
        page.viewportSize()!.width;
      expect(overflow, `desborde horizontal en ${name}`).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: `tests/screenshots/f6-${info.project.name}-${name}.png`,
        fullPage,
      });
    };
    await loginAdmin(page, info);
    await page.goto("/admin");
    await expect(page.getByTestId("ventas")).toBeVisible();
    await shot("resumen");
    await page.goto("/admin/productos");
    await shot("productos", false);
    await page.goto("/admin/productos");
    await page.getByTestId("tabla-productos").getByRole("link").first().click();
    await page.waitForURL(/\/admin\/productos\/[0-9a-f-]{36}/);
    await expect(page.getByTestId("variantes")).toBeVisible();
    await shot("producto");
    await page.goto("/admin/pedidos");
    await shot("pedidos", false);
  });
});
