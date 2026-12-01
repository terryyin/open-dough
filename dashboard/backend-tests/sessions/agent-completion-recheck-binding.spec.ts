// An early quiet or attention report from an accepted queued Claude Code
// execution is retained while Claude's initial list fails and the launch
// settles uncertain; production Recheck then confirms the same native session,
// binds the same receipt, and the receipt survives later native writers and
// Mark as done.
import { expect, test } from "vitest";
import { verifyLaunch } from "../../server/launchVerification.ts";
import {
  heldClaudeCompletion,
  source,
  type HeldLaunch,
} from "../support/heldClaudeCompletion.ts";

const {
  claude,
  marks,
  heldLaunch,
  settle,
  reportEarly,
  expectBoundReceiptSurvives,
} = heldClaudeCompletion();

// Claude's initial list fails, so the launch settles uncertain; once listing
// recovers, production Recheck confirms the same native session.
async function recheckAfterUncertainSettlement(launch: HeldLaunch) {
  claude().claudeListingFails(true);
  const uncertain = await settle(launch);
  expect(uncertain?.outcome?.kind).toBe("uncertain");
  if (uncertain?.request.workflow !== "execution")
    throw new Error("No kept execution attempt");
  claude().claudeListingFails(false);
  const rechecked = { ...uncertain, request: uncertain.request };
  expect(
    await verifyLaunch(source, rechecked, AbortSignal.timeout(10_000), marks()),
  ).toMatchObject({ kind: "launched" });
}

test("an early quiet completion binds through a Recheck after an uncertain settlement and survives later native writers and Mark as done", async () => {
  const launch = await heldLaunch();
  const receipt = await reportEarly(launch);
  await recheckAfterUncertainSettlement(launch);
  await expectBoundReceiptSurvives(launch, receipt);
});

test("an early attention report binds through a Recheck after an uncertain settlement and survives later native writers and Mark as done", async () => {
  const launch = await heldLaunch();
  const receipt = await reportEarly(launch, "A decision needs the maintainer.");
  await recheckAfterUncertainSettlement(launch);
  await expectBoundReceiptSurvives(launch, receipt);
});
