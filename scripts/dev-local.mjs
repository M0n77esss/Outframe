// Tienda en modo PRUEBA LOCAL, sin Supabase: base de datos en memoria con el catálogo de ejemplo,
// entrar como cliente/admin de prueba y simulador de pagos. Nada de lo que hagas se guarda.
// Uso: npm run dev:local   → http://localhost:3000
import { spawn } from "node:child_process";

const env = {
  ...process.env,
  // Vacía (no borrada): así .env.local no la rellena y se usa el Postgres embebido.
  DATABASE_URL: "",
  DEMO_AUTH: "true",
  PAYMENTS_SIMULATOR: "true",
  STORAGE_DRIVER: "local",
};
const port = process.argv[2] ?? "3000";
// Se llama a Next con el mismo Node (sin shell: las rutas con espacios, como "Program Files", fallan).
const next = new URL("../node_modules/next/dist/bin/next", import.meta.url);
const child = spawn(
  process.execPath,
  [next.pathname.replace(/^\/([A-Za-z]:)/, "$1"), "dev", "--port", port],
  {
    env,
    stdio: "inherit",
  },
);
child.on("exit", (code) => process.exit(code ?? 0));
