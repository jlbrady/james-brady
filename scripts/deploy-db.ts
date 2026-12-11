/**
 * Runs before `next build` on Vercel (see buildCommand in vercel.json).
 * Production builds apply new migrations from drizzle/ and then the seed, so a
 * merge to main updates Neon with no terminal step. Preview and local builds skip.
 * If either step fails the build fails, and the current deployment stays live.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

if (process.env.VERCEL_ENV !== "production") {
  console.log("deploy-db: not a production build, skipping migrations and seed.");
} else {
  // Migrations go through the direct connection, not Neon's pooler.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("deploy-db: DATABASE_URL is not set for Production.");

  const client = postgres(url, { max: 1, onnotice: () => {} });
  const db = drizzle(client);
  try {
    await migrate(db, { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
    console.log("deploy-db: migrations up to date.");
  } finally {
    await client.end();
  }

  // The seed reads DATABASE_URL and is safe to run on every deploy.
  process.env.DATABASE_URL = url;
  await import("./seed.ts");
}
