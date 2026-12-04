import { expect, onTestFinished } from "vitest";
import { verifyPublishedBacklog } from "../../test-support/support/sharedReads.ts";
import {
  dashboardsOnOneOwner,
  withWorkflow,
} from "../../test-support/support/sharedRequestOwner.ts";
import { publishedAllocationTurns } from "../../test-support/support/turnReads.ts";
import { trackOwnerAdmissions } from "./shared-request-owner-admission-probe.mjs";

export type AllocationDashboards = {
  readonly machine: Awaited<ReturnType<typeof dashboardsOnOneOwner>>;
  readonly publication: Awaited<ReturnType<typeof publishedAllocationTurns>>;
  readonly published: ReturnType<typeof withWorkflow>;
  readonly admissionsFor: ReturnType<typeof trackOwnerAdmissions>["count"];
};

export async function onOneAllocationOwner(
  run: (dashboards: AllocationDashboards) => Promise<void>,
  { controlledOwnerClock = false } = {},
) {
  const publication = await publishedAllocationTurns();
  onTestFinished(publication.cleanup);
  const admission = trackOwnerAdmissions(publication.allocations);
  onTestFinished(admission.close);
  const machine = await dashboardsOnOneOwner(controlledOwnerClock);
  try {
    const published = withWorkflow(publication.published);
    machine.serve(published);
    for (const server of [machine.first, machine.second])
      await verifyPublishedBacklog(server, publication.revision);
    await run({
      machine,
      publication,
      published,
      admissionsFor: admission.count,
    });
  } finally {
    await machine.closeAll();
  }
}

export const ownerRequestsArrived = (
  machine: AllocationDashboards["machine"],
  before: number,
  count: number,
) =>
  expect
    .poll(() => machine.github.calls.length - before, { timeout: 10_000 })
    .toBe(count);
