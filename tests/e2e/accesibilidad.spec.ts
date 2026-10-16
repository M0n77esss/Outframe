import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

/**
 * Auditoría de accesibilidad con axe (WCAG 2.2 A/AA) en todas las pantallas. Falla con cualquier
 * problema "critical" o "serious"; los "moderate"/"minor" se adjuntan al informe para revisarlos.
 * Solo en móvil y escritorio (las otras anchuras repiten el mismo marcado).
 */
test.describe.configure({ timeout: 120_000 });

const PUBLICAS = [
  "/",
  "/tienda",
  "/hombre",
  "/mujer",
  "/sneakers",
  "/perfumes/arabes",
  "/perfumes/disenador",
  "/buscar?q=nike",
  "/producto/nike-dunk-low-panda",
  "/producto/lattafa-khamrah-edp-100",
  "/autenticidad",
  "/envios",
  "/cambios-y-devoluciones",
  "/contacto",
  "/preguntas-frecuentes",
  "/tratamiento-de-datos",
  "/terminos-y-condiciones",
  "/politica-de-cookies",
  "/club",
  "/carrito",
  "/entrar",
  "/esta-pagina-no-existe",
];

const CUENTA = [
  "/cuenta",
  "/cuenta/pedidos",
  "/cuenta/deseos",
  "/cuenta/direcciones",
  "/cuenta/perfil",
  "/cuenta/privacidad",
  "/cuenta/club",
];
const ADMIN = [
  "/admin",
  "/admin/productos",
  "/admin/productos/nuevo",
  "/admin/pedidos",
  "/admin/clientes",
  "/admin/club",
  "/admin/cupones",
  "/admin/envios",
];

function only(info: TestInfo) {
  test.skip(!["movil", "escritorio"].includes(info.project.name), "axe en móvil y escritorio");
}

async function audit(page: Page, info: TestInfo, label: string, scope?: string) {
  // Las animaciones de entrada pueden dejar texto a medio aparecer: se audita el estado final.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const builder = new AxeBuilder({ page });
  // Con un diálogo abierto, lo de detrás está inerte y oscurecido: se audita solo el diálogo.
  if (scope) builder.include(scope);
  const result = await builder
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    // El globo 3D es un <canvas> decorativo (aria-hidden); la región "lista" de React Three no aplica.
    .exclude("canvas")
    .analyze();
  const grave = result.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  const leve = result.violations.filter((v) => !grave.includes(v));
  const fmt = (vs: typeof result.violations) =>
    vs
      .map(
        (v) =>
          `${v.impact} · ${v.id}: ${v.help}\n${v.nodes
            .slice(0, 4)
            .map(
              (n) => `   ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1]?.trim() ?? ""}`,
            )
            .join("\n")}`,
      )
      .join("\n");
  if (leve.length)
    await info.attach(`axe-leve-${label}`, { body: fmt(leve), contentType: "text/plain" });
  expect.soft(grave, `${label}\n${fmt(grave)}`).toEqual([]);
}

test("páginas públicas", async ({ page }, info) => {
  only(info);
  for (const url of PUBLICAS) {
    await page.goto(url);
    await audit(page, info, url);
  }
});

test("diálogos abiertos: búsqueda, menú y carrito", async ({ page }, info) => {
  only(info);
  await page.goto("/producto/lattafa-khamrah-edp-100");
  await page.locator('[data-cart-ready="true"]').waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Añadir al carrito" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await audit(page, info, "carrito abierto", "[role=dialog]");
  await page.keyboard.press("Escape");
  await page.goto("/carrito");
  await audit(page, info, "/carrito con producto");
  await page.goto("/checkout");
  await audit(page, info, "/checkout");
  await page.goto("/");
  await page
    .getByRole("button", { name: /Buscar/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await audit(page, info, "búsqueda abierta", "[role=dialog]");
  await page.keyboard.press("Escape");
  if (info.project.name === "movil") {
    await page.getByRole("button", { name: /menú/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await audit(page, info, "menú abierto", "[role=dialog]");
  }
});

test("cuenta y admin", async ({ page }, info) => {
  only(info);
  const key = `admin-axe-${info.project.name}-${Date.now()}`;
  await page.goto("/envios");
  const res = await page.request.post(`/api/sesion?usuario=${key}`);
  test.skip(res.status() === 404, "DEMO_AUTH desactivado");
  await page.goto("/entrar/listo?siguiente=%2Fcuenta");
  await page.waitForURL(/\/cuenta\/bienvenida/);
  await audit(page, info, "/cuenta/bienvenida");
  await page.getByLabel("Nombre y apellido").fill("Ana Pérez");
  await page.getByLabel(/Acepto el tratamiento de mis datos/).check();
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await page.waitForURL(/\/cuenta$/);
  for (const url of [...CUENTA, ...ADMIN]) {
    await page.goto(url);
    await audit(page, info, url);
  }
});
