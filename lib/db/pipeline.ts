import { asc, count, eq } from "drizzle-orm";
import { getDb } from "./client.ts";
import { applications, companies, phase2Tasks } from "./schema.ts";

export type CompanyRow = typeof companies.$inferSelect;
export type ApplicationRow = typeof applications.$inferSelect;

export async function loadCompanies() {
  const db = getDb();
  const [rows, counts] = await Promise.all([
    db.select().from(companies).orderBy(asc(companies.tier), asc(companies.name)),
    db.select({ companyId: applications.companyId, n: count() }).from(applications).groupBy(applications.companyId),
  ]);
  const byCompany = new Map(counts.map((c) => [c.companyId, c.n]));
  return rows.map((c) => ({ ...c, applications: byCompany.get(c.id) ?? 0 }));
}

const withCompany = {
  app: applications,
  company: { id: companies.id, name: companies.name, tier: companies.tier, url: companies.url },
};

export async function loadApplications() {
  return getDb()
    .select(withCompany)
    .from(applications)
    .innerJoin(companies, eq(companies.id, applications.companyId))
    .orderBy(asc(applications.nextStepOn), asc(companies.name));
}

export async function loadApplication(id: number) {
  const [row] = await getDb()
    .select(withCompany)
    .from(applications)
    .innerJoin(companies, eq(companies.id, applications.companyId))
    .where(eq(applications.id, id));
  return row ?? null;
}

export async function loadPhase2Tasks() {
  return getDb().select().from(phase2Tasks).orderBy(asc(phase2Tasks.position));
}
