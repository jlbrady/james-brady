import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // jamesbrady.dev is public and static: it never touches auth or the database.
  {
    files: ["app/site/**", "components/site-*", "components/reading-carousel.tsx", "lib/site/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/lib/auth", "@/lib/db", "@/lib/db/*", "next-auth", "next-auth/*"], message: "The public site never touches auth or the database." },
            { group: ["next/headers"], message: "The public site renders statically." },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
