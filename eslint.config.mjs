import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Non-app / archive / nested backend / generated artifacts:
    "_archive/**",
    "api/**",
    ".venv/**",
    "playwright-report/**",
    "test-results/**",
    "car-price-export/**",
    "dashboard-ss/**",
  ]),
]);

export default eslintConfig;
