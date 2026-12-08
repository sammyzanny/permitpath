import Link from "next/link";
import { Card, Notice, PageHeader } from "@/components/ui";
import { TownPicker } from "@/components/town-picker";
import { requireOrg } from "@/lib/tenancy";
import { listJurisdictions, listRegistrations } from "@/lib/queries";
import { addRegistrationsBulk } from "@/lib/actions/registrations";

export const dynamic = "force-dynamic";

export default async function AddTowns(props: PageProps<"/app/towns/add">) {
  const sp = await props.searchParams;
  const ctx = await requireOrg("/app/towns/add");
  const [towns, regs] = await Promise.all([listJurisdictions(), listRegistrations(ctx.org.id)]);
  const have = regs.map((r) => r.jurisdiction.id);
  const remaining = ctx.limits.maxTowns === null ? null : Math.max(0, ctx.limits.maxTowns - have.length);
  // At the plan limit or with an inactive plan the picker is locked, but naming a
  // town we don't cover still works, so the button stays live as a request button.
  const pickerLocked = ctx.limits.readOnly || remaining === 0;

  return (
    <>
      <PageHeader title="Add towns" subtitle="Select every municipality you pull permits in. Towns you already track are greyed out." />
      {typeof sp.error === "string" ? <Notice tone="red">{sp.error}</Notice> : null}
      {ctx.limits.readOnly ? (
        <Notice tone="red">
          Your subscription is inactive.{" "}
          <Link href="/app/settings/billing" className="underline">
            Choose a plan
          </Link>{" "}
          to add towns.
        </Notice>
      ) : remaining === 0 ? (
        <Notice tone="amber">
          You&apos;ve reached the {ctx.limits.label} plan limit of {ctx.limits.maxTowns} towns.{" "}
          <Link href="/app/settings/billing" className="underline">
            Upgrade
          </Link>{" "}
          for unlimited towns.
        </Notice>
      ) : null}
      <form action={addRegistrationsBulk}>
        <Card>
          <TownPicker towns={towns.map((t) => ({ id: t.id, name: t.name, county: t.county, feeGc: t.feeGc, expiryLabel: t.expiryLabel, confidence: t.confidence }))} disabledIds={have} max={remaining} />
          <div className="mt-5">
            <label className="label" htmlFor="otherTowns">
              Don&apos;t see a town you work in? Name it and we&apos;ll add it.
            </label>
            <input id="otherTowns" name="otherTowns" className="input mt-1" placeholder="e.g. Lemont, Bourbonnais, Munster IN" maxLength={1000} />
          </div>
        </Card>
        <div className="mt-4 flex items-center justify-end gap-3">
          <Link href="/app/towns" className="btn-secondary">
            Cancel
          </Link>
          <button className="btn-primary" type="submit">
            {pickerLocked ? "Send town request" : "Add selected towns"}
          </button>
        </div>
      </form>
      <p className="mt-6 text-xs text-slate-500">
        <Link href="/app/rules" className="underline">
          Browse all jurisdiction rules
        </Link>
        . Towns you name above are logged as requests; the most-requested ones are added first.
      </p>
    </>
  );
}
