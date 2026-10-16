// Busca en el código que llega al navegador (.next/static) los VALORES de las variables secretas.
// Uso: npm run build && npm run check:secrets   (lee .env.local o el entorno; nunca imprime valores)
import fs from "node:fs";
import path from "node:path";

const fromFile = fs.existsSync(".env.local")
  ? Object.fromEntries(
      fs
        .readFileSync(".env.local", "utf8")
        .split(/\r?\n/)
        .filter((l) => /^[A-Z_][A-Z0-9_]*=/.test(l))
        .map((l) => [
          l.slice(0, l.indexOf("=")),
          l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, ""),
        ]),
    )
  : {};
const env = { ...fromFile, ...process.env };
const SECRET = /(SECRET|KEY|TOKEN|PASSWORD|DATABASE_URL|SALT)/;
const secrets = Object.entries(env).filter(
  ([k, v]) =>
    SECRET.test(k) && !k.startsWith("NEXT_PUBLIC_") && typeof v === "string" && v.length >= 8,
);

if (!fs.existsSync(".next/static")) {
  console.error("Primero compila: npm run build");
  process.exit(2);
}
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else files.push(p);
  }
})(".next/static");

let leaks = 0;
for (const f of files) {
  const content = fs.readFileSync(f, "utf8");
  for (const [k, v] of secrets) {
    if (content.includes(v)) {
      console.error(`✗ ${k} aparece en ${f}`);
      leaks++;
    }
  }
}
console.log(
  `Secretos revisados: ${secrets.map(([k]) => k).join(", ") || "(ninguno)"} · archivos: ${files.length}`,
);
if (leaks) process.exit(1);
console.log("✓ Ningún secreto en el código del navegador.");
