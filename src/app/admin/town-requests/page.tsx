import { Card, Empty, PageHeader, Pill, Stat } from "@/components/ui";
import { listTownRequests, townRequestTally } from "@/lib/town-requests";

export default async function AdminTownRequests() {
  const [tally, rows] = await Promise.all([townRequestTally(), listTownRequests()]);
  return (
    <>
      <PageHeader title="Town requests" subtitle="Municipalities customers named at sign-up or on Add towns that we don't cover yet. Each customer counts once per town." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Towns requested" value={tally.towns.length} />
        <Stat label="Customers asking" value={tally.customers} />
        <Stat label="Requests" value={tally.requests} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Add these next">
          {tally.towns.length === 0 ? (
            <Empty>No requests yet. They appear when a customer names a town we don&apos;t list.</Empty>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-1 font-medium">Town</th>
                  <th className="py-1 text-right font-medium">Customers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tally.towns.map((t) => (
                  <tr key={t.name}>
                    <td className="py-2 font-medium">{t.name}</td>
                    <td className="py-2 text-right tabular-nums text-slate-600">{t.customers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card title="Requests, newest first">
          {rows.length === 0 ? (
            <Empty>Nothing yet.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {rows.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-900">{r.company ?? "Unknown company"}</span>
                    {r.trade ? <Pill>{r.trade}</Pill> : null}
                    <Pill tone="amber">{r.source}</Pill>
                    <span className="text-xs text-slate-500">{r.createdAt.toLocaleString("en-US", { timeZone: "America/Chicago" })}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-800">{r.otherTowns}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {r.email ? <a href={`mailto:${r.email}`} className="underline">{r.email}</a> : "no email"}
                    {r.phone ? ` · ${r.phone}` : ""}
                    {r.towns.length ? ` · also tracks: ${r.towns.join(", ")}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
