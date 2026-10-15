// Lighthouse móvil usando el Chromium de Playwright (no requiere Chrome instalado).
// Uso: node scripts/lighthouse.mjs http://localhost:3100/design-system [nombre]
// Requiere: npx playwright install chromium · y el servidor de producción corriendo.
import fs from "node:fs";
import { chromium } from "@playwright/test";

const [url = "http://localhost:3100/", name = "reporte"] = process.argv.slice(2);
const PORT = 9333;

const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
try {
  const { default: lighthouse } = await import("lighthouse");
  const result = await lighthouse(url, {
    port: PORT,
    output: ["html", "json"],
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
    formFactor: "mobile",
    logLevel: "error",
  });
  fs.mkdirSync("lighthouse", { recursive: true });
  const [html, json] = result.report;
  fs.writeFileSync(`lighthouse/${name}.html`, html);
  fs.writeFileSync(`lighthouse/${name}.json`, json);

  const { categories, audits } = result.lhr;
  for (const [key, cat] of Object.entries(categories))
    console.log(`${key}: ${Math.round(cat.score * 100)}`);
  for (const key of [
    "first-contentful-paint",
    "largest-contentful-paint",
    "total-blocking-time",
    "cumulative-layout-shift",
    "speed-index",
  ]) {
    console.log(`  ${key}: ${audits[key].displayValue}`);
  }
  for (const [key, audit] of Object.entries(audits)) {
    if (
      audit.score !== null &&
      audit.score < 0.9 &&
      ["binary", "numeric", "metricSavings"].includes(audit.scoreDisplayMode)
    ) {
      console.log(`  ⚠ ${key} (${audit.score}) ${audit.displayValue ?? ""}`);
    }
  }
} finally {
  await browser.close();
}
