import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // Photos are private and streamed through signed-in routes; the Next.js
      // image optimizer cannot fetch them, so plain <img> is intentional.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    ".data/**",
    "drizzle/**",
    "aidlc/**",
    ".claude/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
