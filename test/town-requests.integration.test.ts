import { describe, it, expect, beforeAll } from "vitest";
import { getDb, schema } from "@/db";
import { createTownRequest, listTownRequests, normalizeTownName, splitTownList, townRequestTally } from "@/lib/town-requests";

let orgA: number;
let orgB: number;

beforeAll(async () => {
  const db = await getDb();
  const [u] = await db.insert(schema.users).values({ authId: "dev:tr@example.com", email: "tr@example.com", name: "TR" }).returning();
  const [a] = await db.insert(schema.organizations).values({ slug: "a-plumbing", name: "A Plumbing", plan: "trial", planStatus: "trialing", createdByUserId: u.id }).returning();
  const [b] = await db.insert(schema.organizations).values({ slug: "b-electric", name: "B Electric", plan: "trial", planStatus: "trialing", createdByUserId: u.id }).returning();
  orgA = a.id;
  orgB = b.id;
});

describe("town requests (PGlite, in-memory)", () => {
  it("normalizes names", () => {
    expect(normalizeTownName(" Village of Lemont ")).toBe("lemont");
    expect(normalizeTownName("Munster, IN")).toBe("munster");
    expect(splitTownList("Lemont; lemont, City of Joliet / Bourbonnais IL")).toEqual(["lemont", "joliet", "bourbonnais"]);
  });

  it("counts each customer once per town", async () => {
    await createTownRequest({ orgId: orgA, userId: null, company: "A Plumbing", email: "a@example.com", phone: null, trade: "Plumbing", towns: ["steger"], otherTowns: "Lemont, Village of Munster", source: "onboarding" });
    await createTownRequest({ orgId: orgA, userId: null, company: "A Plumbing", email: "a@example.com", phone: null, trade: "Plumbing", towns: [], otherTowns: "lemont", source: "add-towns" }); // same customer again
    await createTownRequest({ orgId: orgB, userId: null, company: "B Electric", email: null, phone: null, trade: null, towns: [], otherTowns: "Lemont; Bourbonnais", source: "add-towns" });

    const rows = await listTownRequests();
    expect(rows.length).toBe(3);
    expect(rows[0].company).toBe("B Electric"); // newest first

    const t = await townRequestTally();
    expect(t.requests).toBe(3);
    expect(t.customers).toBe(2);
    expect(t.towns).toEqual([
      { name: "Lemont", customers: 2 },
      { name: "Bourbonnais", customers: 1 },
      { name: "Munster", customers: 1 },
    ]);
  });
});
