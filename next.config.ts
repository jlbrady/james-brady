import type { NextConfig } from "next";

// cacheComponents is left off on purpose: one signed-in owner, every page reads
// the session, so a prerendered shell buys nothing and adds Suspense rules.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
