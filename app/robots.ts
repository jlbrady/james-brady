import type { MetadataRoute } from "next";

// No host is crawled: not prep, not jamesbrady.dev. lib/routing.ts serves this file on every host.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
