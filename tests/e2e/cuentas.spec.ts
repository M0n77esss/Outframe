import { expect, test, type Page, type TestInfo } from "@playwright/test";

/**
 * Cuentas (Fase 3). Usa clientes de PRUEBA (DEMO_AUTH=true): cada prueba entra con un cliente
 * distinto, así pueden correr en paralelo. El acceso real (correo y Google) usa Supabase Auth.
 */

// Flujos largos (registro + varios pasos): más margen que el límite general de 30 s.
test.describe.configure({ timeout: 90_000 });

function uniqueUser(info: TestInfo, name: string) {
  return `${name}-${info.project.name}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`;
}

/** Entra como cliente de prueba y termina el registro desde la interfaz. */
async function signUp(page: Page, usuario: string, fullName = "Laura Gómez") {
  const login = await page.request.post(`/api/sesion?usuario=${usuario}`);
  test.skip(login.status() === 404, "DEMO_AUTH desactivado en este servidor");
  await page.goto("/entrar/listo?siguiente=%2Fcuenta");
  await page.waitForURL(/\/cuenta\/bienvenida/);
  await page.getByLabel("Nombre y apellido").fill(fullName);
  await page.getByLabel(/Acepto el tratamiento de mis datos/).check();
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await page.waitForURL(/\/cuenta$/);
}

test.describe("acceso", () => {
  test("nada se sale a lo ancho (tienda, producto, carrito y entrar)", async ({ page }) => {
    const width = page.viewportSize()!.width;
    for (const path of [
      "/",
      "/producto/nike-tech-fleece-hoodie-negro",
      "/carrito",
      "/entrar",
      "/tratamiento-de-datos",
    ]) {
      await page.goto(path);
      const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - width;
      expect(overflow, `desborde horizontal en ${path}`).toBeLessThanOrEqual(0);
    }
  });

  test("sin sesión, la cuenta lleva a entrar y vuelve a donde ibas", async ({ page }) => {
    await page.goto("/cuenta/pedidos");
    await expect(page).toHaveURL(/\/entrar\?siguiente=%2Fcuenta%2Fpedidos/);
    await expect(page.getByLabel("Tu correo")).toBeVisible();
    await expect(page.getByRole("button", { name: "Recibir código" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Seguir con Google" })).toBeVisible();
  });

  test("no acepta redirecciones a otros sitios", async ({ page }) => {
    const usuario = uniqueUser(test.info(), "redir");
    await page.request.post(`/api/sesion?usuario=${usuario}`);
    await page.goto("/entrar/listo?siguiente=https%3A%2F%2Fmalo.example");
    await page.waitForURL(/localhost:\d+\/cuenta/);
  });
});

test.describe("cuenta", () => {
  test("crear cuenta exige aceptar el tratamiento de datos y guarda fecha y versión", async ({
    page,
  }, info) => {
    const usuario = uniqueUser(info, "registro");
    const login = await page.request.post(`/api/sesion?usuario=${usuario}`);
    test.skip(login.status() === 404, "DEMO_AUTH desactivado en este servidor");
    await page.goto("/entrar/listo?siguiente=%2Fcuenta");
    await page.waitForURL(/\/cuenta\/bienvenida/);
    await page.getByLabel("Nombre y apellido").fill("Laura Gómez");
    await page.getByLabel(/Celular/).fill("12345");
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await expect(
      page.getByText("Escribe un celular de 10 dígitos que empiece por 3."),
    ).toBeVisible();
    await expect(page.getByText(/necesitamos que aceptes el tratamiento de datos/)).toBeVisible();

    await page.getByLabel(/Celular/).fill("+57 300 123 4567");
    await page.getByLabel(/Acepto el tratamiento de mis datos/).check();
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await expect(page.getByRole("heading", { name: /Hola,\s*Laura\./ })).toBeVisible();

    await page.goto("/cuenta/privacidad");
    await expect(page.getByTestId("consentimiento-datos")).toContainText("versión 2026-10");
    const ads = page.getByRole("switch", { name: "Novedades y descuentos" });
    await expect(ads).toHaveAttribute("aria-checked", "false");
    await ads.click();
    await expect(page.getByText("[ Autorizado ]")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("switch", { name: "Novedades y descuentos" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  test("guardar dirección con departamento y municipio de la lista DANE", async ({
    page,
  }, info) => {
    await signUp(page, uniqueUser(info, "direccion"));
    await page.goto("/cuenta/direcciones");
    const form = page.getByTestId("form-direccion");
    await form.getByRole("button", { name: "Guardar dirección" }).click();
    await expect(form.getByText("Elige el departamento.")).toBeVisible();

    await form.getByLabel("Nombre de la dirección").fill("Casa");
    await form.getByLabel("Celular de quien recibe").fill("3001234567");
    await form.getByLabel("Departamento").selectOption({ label: "Antioquia" });
    await form.getByLabel("Municipio").selectOption({ label: "Medellín" });
    await form.getByLabel("Barrio").fill("El Poblado");
    await form.getByLabel("Dirección", { exact: true }).fill("Carrera 43A # 1-50, apto 802");
    await form.getByRole("button", { name: "Guardar dirección" }).click();

    const list = page.getByTestId("direcciones");
    await expect(list).toContainText("Medellín, Antioquia");
    await expect(list).toContainText("[ Principal ]");

    // Bogotá tiene un único municipio: se elige solo.
    await page.getByRole("button", { name: "+ Agregar dirección" }).click();
    await page
      .getByTestId("form-direccion")
      .getByLabel("Departamento")
      .selectOption({ label: "Bogotá, D. C." });
    await expect(page.getByTestId("form-direccion").getByLabel("Municipio")).toHaveValue("11001");
  });

  test("ver pedidos de prueba con su seguimiento", async ({ page }, info) => {
    await signUp(page, uniqueUser(info, "pedidos"));
    await page.goto("/cuenta/pedidos");
    await expect(page.getByText("Aún no tienes pedidos.")).toBeVisible();
    await page.getByLabel("Estado del pedido").selectOption({ label: "En camino" });
    await page.getByRole("button", { name: "Crear pedido de prueba" }).click();
    const list = page.getByTestId("lista-pedidos");
    await expect(list.getByRole("link")).toHaveCount(1);
    await expect(list).toContainText("En camino");
    await list.getByRole("link").first().click();
    await expect(page.getByRole("heading", { name: /PRUEBA-/ })).toBeVisible();
    const timeline = page.getByTestId("seguimiento");
    await expect(timeline.locator('[aria-current="step"]')).toContainText("En camino");
    await expect(page.getByText("[ Guía de envío ]")).toBeVisible();
  });

  test("un cliente no puede ver el pedido de otro", async ({ page }, info) => {
    await signUp(page, uniqueUser(info, "duena"));
    await page.goto("/cuenta/pedidos");
    await page.getByRole("button", { name: "Crear pedido de prueba" }).click();
    await page.getByTestId("lista-pedidos").getByRole("link").first().click();
    await page.waitForURL(/\/cuenta\/pedidos\/PRUEBA-/);
    const ajeno = page.url();

    await page.request.delete("/api/sesion");
    await signUp(page, uniqueUser(info, "curioso"), "Otro Cliente");
    await page.goto(ajeno);
    await expect(page.getByRole("heading", { name: /PRUEBA-/ })).toHaveCount(0);
    await expect(page.getByText(/Te saliste del mapa/)).toBeVisible();
  });

  test("lista de deseos: guardar desde la tienda y quitar desde la cuenta", async ({
    page,
  }, info) => {
    await signUp(page, uniqueUser(info, "deseos"));
    await page.goto("/sneakers");
    await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
    const heart = page.getByRole("button", { name: /^Guardar .* en tu lista de deseos$/ }).first();
    const name = ((await heart.getAttribute("aria-label")) ?? "").replace(
      /^Guardar | en tu lista de deseos$/g,
      "",
    );
    await heart.click();
    await expect(
      page.getByRole("button", { name: `Quitar ${name} de tu lista de deseos` }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.goto("/cuenta/deseos");
    const grid = page.getByTestId("lista-deseos");
    await expect(grid.getByRole("heading", { name })).toBeVisible();
    await grid.getByRole("button", { name: `Quitar ${name} de tu lista de deseos` }).click();
    await expect(grid.getByRole("heading", { name })).toHaveCount(0);
  });

  test("sin sesión, el corazón lleva a entrar", async ({ page }) => {
    await page.goto("/sneakers");
    await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
    await page
      .getByRole("button", { name: /en tu lista de deseos$/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/entrar\?siguiente=%2Fsneakers/);
  });

  test("borrar la cuenta elimina los datos y cierra la sesión", async ({ page }, info) => {
    const usuario = uniqueUser(info, "borrar");
    await signUp(page, usuario);
    await page.goto("/cuenta/privacidad");
    await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
    await page.getByLabel("Escribe BORRAR para confirmar").fill("borra");
    await page.getByRole("button", { name: "Borrar para siempre" }).click();
    await expect(page.getByText("Escribe BORRAR para confirmar.")).toBeVisible();
    await page.getByLabel("Escribe BORRAR para confirmar").fill("BORRAR");
    await page.getByRole("button", { name: "Borrar para siempre" }).click();
    await page.waitForURL(/\/\?cuenta=borrada/);
    const session = (await (await page.request.get("/api/sesion")).json()) as { user: unknown };
    expect(session.user).toBeNull();

    // Si vuelve a entrar con el mismo acceso, la cuenta empieza de cero (pide el registro otra vez).
    await page.request.post(`/api/sesion?usuario=${usuario}`);
    const again = (await (await page.request.get("/api/sesion")).json()) as { onboarding: boolean };
    expect(again.onboarding).toBe(true);
  });

  test("descargar mis datos (JSON)", async ({ page }, info) => {
    await signUp(page, uniqueUser(info, "datos"));
    const res = await page.request.get("/api/cuenta/datos");
    expect(res.headers()["content-disposition"]).toContain("outspace-mis-datos.json");
    const data = (await res.json()) as { perfil: { fullName: string }; consentimientos: unknown[] };
    expect(data.perfil.fullName).toBe("Laura Gómez");
    expect(data.consentimientos).toHaveLength(2);
  });
});

test.describe("capturas fase 3", () => {
  test("entrar, registro, cuenta, pedido, direcciones y privacidad", async ({ page }, info) => {
    const shot = async (name: string, fullPage = true) => {
      // Nada se sale de la pantalla a lo ancho (en el móvil es lo primero que se rompe).
      const width = page.viewportSize()!.width;
      const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - width;
      expect(overflow, `desborde horizontal en ${name}`).toBeLessThanOrEqual(0);
      await page.screenshot({
        path: `tests/screenshots/f3-${info.project.name}-${name}.png`,
        fullPage,
      });
    };
    await page.goto("/entrar");
    await expect(page.getByRole("button", { name: "Recibir código" })).toBeVisible();
    await page.waitForTimeout(900);
    await shot("entrar", false);

    const usuario = uniqueUser(info, "capturas");
    await page.request.post(`/api/sesion?usuario=${usuario}`);
    await page.goto("/entrar/listo?siguiente=%2Fcuenta");
    await page.waitForURL(/\/cuenta\/bienvenida/);
    await page.getByLabel("Nombre y apellido").fill("Laura Gómez");
    await page.waitForTimeout(900);
    await shot("bienvenida");
    await page.getByLabel(/Acepto el tratamiento de mis datos/).check();
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await page.waitForURL(/\/cuenta$/);

    await page.goto("/cuenta/direcciones");
    const form = page.getByTestId("form-direccion");
    await form.getByLabel("Nombre de la dirección").fill("Casa");
    await form.getByLabel("Celular de quien recibe").fill("3001234567");
    await form.getByLabel("Departamento").selectOption({ label: "Antioquia" });
    await form.getByLabel("Municipio").selectOption({ label: "Medellín" });
    await form.getByLabel("Barrio").fill("El Poblado");
    await form.getByLabel("Dirección", { exact: true }).fill("Carrera 43A # 1-50, apto 802");
    await form.getByRole("button", { name: "Guardar dirección" }).click();
    await expect(page.getByTestId("direcciones")).toBeVisible();
    await page.getByRole("button", { name: "+ Agregar dirección" }).click();
    await page.waitForTimeout(500);
    await shot("direcciones");

    await page.goto("/cuenta/pedidos");
    await page.getByLabel("Estado del pedido").selectOption({ label: "En camino" });
    await page.getByRole("button", { name: "Crear pedido de prueba" }).click();
    await expect(page.getByTestId("lista-pedidos")).toBeVisible();
    await page.getByLabel("Estado del pedido").selectOption({ label: "Entregado" });
    await page.getByRole("button", { name: "Crear pedido de prueba" }).click();
    await expect(page.getByTestId("lista-pedidos").getByRole("link")).toHaveCount(2);
    await shot("pedidos");

    await page.getByTestId("lista-pedidos").getByRole("link").last().click();
    await expect(page.getByTestId("seguimiento")).toBeVisible();
    await page.waitForTimeout(900);
    await shot("pedido");

    await page.goto("/cuenta");
    await page.waitForTimeout(900);
    await shot("resumen");

    await page.goto("/cuenta/privacidad");
    await page.waitForTimeout(500);
    await shot("privacidad");
  });
});
