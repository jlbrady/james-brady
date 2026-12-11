import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

export function createDb(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set");
  // prepare: false keeps it working behind Neon's pooled (pgbouncer) endpoint.
  const client = postgres(url, { max: 5, prepare: false });
  return { db: drizzle(client, { schema }), client };
}

export type Db = ReturnType<typeof createDb>["db"];

// Reuse one pool across hot reloads in dev and across invocations of a warm function.
const g = globalThis as unknown as { __prepDb?: Db };

export function getDb(): Db {
  g.__prepDb ??= createDb().db;
  return g.__prepDb;
}
