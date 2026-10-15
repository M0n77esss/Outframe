import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    // Ignorados por defecto de eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Propios del proyecto:
    ".tmp/**",
    "public/**",
    "referencias/**",
    "test-results/**",
    "playwright-report/**",
    "components/brand/logo-data.ts",
  ]),
]);

export default eslintConfig;
