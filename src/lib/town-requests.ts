import "server-only";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";

const { townRequests } = schema;

export interface NewTownRequest {
  orgId: number | null;
  userId: number | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  trade: string | null;
  towns: string[];
  otherTowns: string;
  source: "onboarding" | "add-towns";
}

export async function createTownRequest(input: NewTownRequest) {
  const db = await getDb();
  const [row] = await db.insert(townRequests).values(input).returning();
  return row;
}

export async function listTownRequests(limit = 200) {
  const db = await getDb();
  return db.select().from(townRequests).orderBy(desc(townRequests.createdAt)).limit(limit);
}

/** Normalize a free-text town name so "Village of Lemont", "lemont" and "Lemont " group together. */
export function normalizeTownName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").replace(/^(village|city|town) of /i, "").replace(/,?\s*(il|illinois|in|indiana)$/i, "").trim().toLowerCase();
}

export function splitTownList(text: string): string[] {
  return [...new Set(text.split(/[,;\n/]+/).map(normalizeTownName).filter((t) => t.length >= 2))];
}

/**
 * Uncovered towns ranked by how many distinct customers asked for them. A customer
 * (organization, or email when there is no org) counts once per town however many
 * times they ask.
 */
export async function townRequestTally() {
  const rows = await listTownRequests(10_000);
  const askers = new Map<string, Set<string>>();
  for (const r of rows) {
    const who = r.orgId ? `org:${r.orgId}` : r.email ? `email:${r.email.toLowerCase()}` : `row:${r.id}`;
    for (const t of splitTownList(r.otherTowns)) {
      if (!askers.has(t)) askers.set(t, new Set());
      askers.get(t)!.add(who);
    }
  }
  const title = (t: string) => t.replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    requests: rows.length,
    customers: new Set(rows.map((r) => (r.orgId ? `org:${r.orgId}` : r.email ?? `row:${r.id}`))).size,
    towns: [...askers].map(([t, who]) => ({ name: title(t), customers: who.size })).sort((a, b) => b.customers - a.customers || a.name.localeCompare(b.name)),
  };
}
